"""Cash on delivery: the order is placed without a card (and without Stripe keys); the payment is settled when the
order is handed over."""

from decimal import Decimal

import pytest

from apps.orders import placement
from apps.orders.models import Order, OrderItem
from apps.orders.tests.test_orders import api, order, person, status
from apps.orders.tests.test_orders import product as store_product
from apps.orders.tests.test_place_order import _membership, address_of, fake_gateway, fill  # noqa: F401
from apps.payments.models import Payment
from apps.payments.tests.fakes import FakeGateway
from apps.shopping.models import CartItem
from apps.shopping.tests.conftest import call, make_product, make_user, signed_in

pytestmark = pytest.mark.django_db


@pytest.fixture
def no_stripe(settings):
    settings.PAYMENT_GATEWAY = "apps.payments.payment_gateway.StripeGateway"
    settings.STRIPE_SECRET_KEY = ""  # every card call would answer "Payments are not set up yet."


def cod(client, **extra):
    return call(client, "post", "payment/place_order", {"payment_method": "cod", **extra}).json()


def test_a_cash_order_is_placed_without_stripe_and_waits_for_the_cash(world, seller, shop, no_stripe):
    product = make_product(world, seller, shop, price="100", tax_on_product=10, quantity=1, total_quantity=50)
    me = make_user("me@example.com", stripe_customer_id="cus_old")  # a saved Stripe id is not touched either
    client = fill(me, product, 2)
    home = address_of(me)
    body = cod(client, address_id=home.pk, total_amount="1.00")  # the browser's total is ignored
    assert body["status"] is True and body["message"] == "Order placed. Please pay when you receive it."
    assert body["payment_method"] == "cod" and body["cart_items_count"] == 0
    order_row = Order.objects.get(pk=body["order_id"])
    assert (order_row.total_amount, order_row.address_id, order_row.user_id) == (220, home.pk, me.pk)
    payment = Payment.objects.get(pk=order_row.payment_id)
    assert (payment.payment_type, payment.status, payment.transaction_id, payment.amount) == (
        "cod",
        "pending",
        None,
        220,
    )
    assert OrderItem.objects.get(order=order_row).status == "ordered"
    product.refresh_from_db()
    assert product.total_quantity == 48
    assert not CartItem.objects.filter(cart__user=me).exists()


def test_a_cash_order_has_the_same_checks_as_a_card_order(world, seller, shop, no_stripe):
    product = make_product(world, seller, shop, price="10", total_quantity=1)
    me, stranger = make_user("me@example.com"), make_user("s@example.com")
    client = signed_in(me)
    assert cod(client)["message"] == "Cart is empty, No cart item found."
    fill(me, product, 1)
    assert cod(client)["message"] == "The address id field is required."
    assert cod(client, address_id=address_of(stranger).pk)["message"] == "The selected address id is invalid."
    product.total_quantity = 0
    product.save(update_fields=["total_quantity"])
    assert cod(client, address_id=address_of(me).pk)["message"] == "Product is out of stock"
    assert not Order.objects.exists() and not Payment.objects.exists()


def test_a_small_cash_order_has_no_card_minimum_and_self_pickup_works(world, seller, shop, no_stripe):
    product = make_product(world, seller, shop, price="0.10")
    me = make_user("me@example.com")
    body = cod(fill(me, product, 1), is_self_pickup=1)
    assert body["status"] is True and body["is_self_pickup"] is True and len(body["pickup_otp"]) == 6


def test_cash_on_delivery_can_be_switched_off(world, seller, shop, no_stripe, settings):
    settings.CASH_ON_DELIVERY = False
    product = make_product(world, seller, shop)
    me = make_user("me@example.com")
    body = cod(fill(me, product, 1), address_id=address_of(me).pk)
    assert body == {"status": False, "message": placement.COD_OFF, "code": 200}
    assert not Order.objects.exists()


def test_a_membership_cannot_be_paid_in_cash(world, seller, shop):
    product = make_product(world, seller, shop, price="100")
    me = make_user("me@example.com")
    promo = _membership(product)
    client = fill(me, product, 1)
    detail = {"product_id": product.pk, "is_recurrence": True, "recurring_promo_id": promo.pk, "recurrence_days": 30}
    body = cod(client, address_id=address_of(me).pk, is_recurring=True, recurring_details=[detail])
    assert body["message"] == placement.COD_MEMBERSHIP
    assert not Order.objects.exists() and FakeGateway.started == [] and FakeGateway.memberships == []


def test_the_payment_preview_offers_cash_even_when_stripe_is_down(world, seller, shop, no_stripe, settings):
    product = make_product(world, seller, shop, price="50")
    me = make_user("me@example.com", stripe_customer_id="cus_me")
    client = fill(me, product, 1)
    body = call(client, "post", "payment_preview", {"address_id": address_of(me).pk}).json()
    assert body["status"] is True and body["payment_method"] == [] and body["cash_on_delivery"] is True
    settings.CASH_ON_DELIVERY = False
    body = call(client, "post", "payment_preview", {"address_id": address_of(me).pk}).json()
    assert body["status"] is False and "not set up" in body["message"]


def cash_order(world, buyer, items, **kwargs):
    made, rows = order(world, buyer, items, **kwargs)
    Payment.objects.filter(pk=made.payment_id).update(payment_type="cod", status="pending")
    return made, rows


def paid(made):
    return Payment.objects.get(pk=made.payment_id).status


def test_the_cash_is_marked_paid_once_every_item_is_delivered(world):
    admin, buyer, vera = person("admin", "a@example.com"), person("user", "b@example.com"), person("vendor", "v@e.com")
    p = store_product(world, "Lamp", vera)
    made, (first, second) = cash_order(world, buyer, [(p, 1, "5"), (p, 1, "5")], code="CASH1")
    client = api(admin)
    assert status(client, first, "delivered")["status"] is True
    assert paid(made) == "pending"  # one item is still on its way
    assert status(client, second, "cancelled")["status"] is True
    assert paid(made) == "succeeded"


def test_cash_that_was_never_collected_is_cancelled_and_a_card_payment_is_left_alone(world):
    admin, buyer, vera = person("admin", "a@example.com"), person("user", "b@example.com"), person("vendor", "v@e.com")
    p = store_product(world, "Lamp", vera)
    made, (item,) = cash_order(world, buyer, [(p, 1, "5")], code="CASH2")
    card, (card_item,) = order(world, buyer, [(p, 1, "5")], code="CARD1")
    client = api(admin)
    assert status(client, item, "cancelled")["status"] is True
    assert status(client, card_item, "cancelled")["status"] is True
    assert paid(made) == "cancelled" and paid(card) == "succeeded"


def test_a_pickup_handed_over_with_its_code_settles_the_cash(world):
    admin, buyer, vera = person("admin", "a@example.com"), person("user", "b@example.com"), person("vendor", "v@e.com")
    p = store_product(world, "Cake", vera)
    made, _ = cash_order(world, buyer, [(p, 1, "5")], code="CASH3", pickup=True, pickup_otp="654321")
    done = api(admin).post("/api/v1/self-pickup/verify-otp", {"otp": "654321", "order_id": "CASH3"}, format="json")
    assert done.json()["status"] is True and paid(made) == "succeeded"


def test_the_shopper_cancelling_the_only_item_cancels_the_cash(world, seller, shop, no_stripe):
    product = make_product(world, seller, shop, price="20")
    me = make_user("me@example.com")
    client = fill(me, product, 1)
    body = cod(client, address_id=address_of(me).pk)
    item = OrderItem.objects.get(order_id=body["order_id"])
    assert call(client, "get", f"order/cancel/{item.pk}").json()["status"] is True
    payment = Payment.objects.get(pk=Order.objects.get(pk=body["order_id"]).payment_id)
    assert payment.status == "cancelled" and payment.amount == Decimal("20.00")

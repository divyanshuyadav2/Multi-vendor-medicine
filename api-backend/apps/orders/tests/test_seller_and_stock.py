"""Found in the end-to-end run: order notices went to the staff member who added the product (not the store's owner),
the "shipped" notice named the product by its id, and a cancelled item never went back into stock."""

from datetime import timedelta

import pytest
from django.utils import timezone

from apps.notifications import scheduled_services
from apps.notifications.models import Notification
from apps.orders.models import OrderItem
from apps.orders.tests.test_cash_on_delivery import cod, no_stripe  # noqa: F401
from apps.orders.tests.test_orders import api, order, person, status
from apps.orders.tests.test_orders import product as store_product
from apps.orders.tests.test_place_order import address_of, fake_gateway, fill  # noqa: F401
from apps.shopping.tests.conftest import call, make_product, make_user

pytestmark = pytest.mark.django_db


def notices(user, kind="vendor_order_status"):
    return list(Notification.objects.filter(user_id=user.pk, type=kind).order_by("pk"))


@pytest.mark.usefixtures("no_stripe")
def test_a_new_order_and_its_cancellation_tell_the_store_owner_and_the_stock_comes_back(world, seller, shop):
    owner = make_user("owner@example.com")
    shop.created_by = owner.pk
    shop.save(update_fields=["created_by"])
    staff = seller  # the product was added by somebody working for the store
    product = make_product(world, staff, shop, name="Dolo 650", price="30", total_quantity=50)
    buyer = make_user("me@example.com")
    client = fill(buyer, product, 2)
    body = cod(client, address_id=address_of(buyer).pk)
    assert body["status"] is True
    product.refresh_from_db()
    assert product.total_quantity == 48
    assert [n.data for n in notices(owner)] == [
        "New order (Dolo 650) is Placed.",
        "Se ha realizado un nuevo pedido (Dolo 650 (es)).",
    ]
    assert notices(staff) == []

    item = OrderItem.objects.get(order_id=body["order_id"])
    assert call(client, "get", f"order/cancel/{item.pk}").json()["status"] is True
    product.refresh_from_db()
    assert product.total_quantity == 50
    assert [n.data for n in notices(owner)][2:] == [
        "Order containing (Dolo 650) is cancelled",
        "El pedido que contiene (Dolo 650 (es)) está cancelado",
    ]
    assert call(client, "get", f"order/cancel/{item.pk}").json()["status"] is False  # once
    product.refresh_from_db()
    assert product.total_quantity == 50


def test_shipped_tells_the_store_owner_by_product_name(world):
    admin, buyer = person("admin", "a@example.com"), person("user", "b@example.com")
    owner, staff = person("vendor", "v@e.com"), person("staff", "s@e.com")
    lamp = store_product(world, "Lamp", owner)
    lamp.created_by = staff.pk
    lamp.save(update_fields=["created_by"])
    _, (item,) = order(world, buyer, [(lamp, 1, "5")], code="SHIP1")
    assert status(api(admin), item, "shipped")["status"] is True
    sent = {n.language.language_code: n.data for n in notices(owner)}
    assert sent["en"] == "Order containing (Lamp) has been shipped."
    assert notices(staff) == []


def test_a_cancel_by_the_seller_puts_the_stock_back_once_and_a_delivery_does_not(world):
    admin, buyer, owner = person("admin", "a@example.com"), person("user", "b@example.com"), person("vendor", "v@e.com")
    lamp = store_product(world, "Lamp", owner)
    lamp.total_quantity = 10
    lamp.save(update_fields=["total_quantity"])
    _, (cancelled, delivered) = order(world, buyer, [(lamp, 3, "15"), (lamp, 2, "10")], code="BACK1")
    client = api(admin)
    assert status(client, cancelled, "cancelled")["status"] is True
    lamp.refresh_from_db()
    assert lamp.total_quantity == 13
    assert status(client, cancelled, "cancelled")["status"] is False
    assert status(client, delivered, "delivered")["status"] is True
    lamp.refresh_from_db()
    assert lamp.total_quantity == 13


def test_a_product_without_a_recorded_stock_stays_without_one(world):
    admin, buyer, owner = person("admin", "a@example.com"), person("user", "b@example.com"), person("vendor", "v@e.com")
    lamp = store_product(world, "Lamp", owner)
    assert lamp.total_quantity is None
    _, (item,) = order(world, buyer, [(lamp, 3, "15")], code="NONE1")
    assert status(api(admin), item, "cancelled")["status"] is True
    lamp.refresh_from_db()
    assert lamp.total_quantity is None


def test_a_pickup_never_collected_goes_back_on_the_shelf(world):
    buyer, owner = person("user", "b@example.com"), person("vendor", "v@e.com")
    cake = store_product(world, "Cake", owner)
    cake.total_quantity = 4
    cake.save(update_fields=["total_quantity"])
    _, (item,) = order(world, buyer, [(cake, 2, "10")], code="PICK1", pickup=True, pickup_otp="123123")
    OrderItem.objects.filter(pk=item.pk).update(
        status="pickup_ready", pickupExpiryDate=timezone.now() - timedelta(hours=1)
    )
    assert scheduled_services.pickup_expiry()["closed as expired"] == 1
    cake.refresh_from_db()
    assert cake.total_quantity == 6
    assert scheduled_services.pickup_expiry()["closed as expired"] == 0  # a second run gives nothing back
    cake.refresh_from_db()
    assert cake.total_quantity == 6

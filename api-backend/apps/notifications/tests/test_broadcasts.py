"""Notification Management: who may send to whom, the limits, withdrawing a broadcast, and the shopper's side of it
(the bell's records, mark read, both language copies in step, the live push cap)."""

from datetime import UTC, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.accounts.role_catalog import ADMIN_MODULES, OTHER_MODULES
from apps.authn.tests.test_policy import role_json, user_with
from apps.notifications import broadcast_services, live
from apps.notifications.models import Notification, NotificationBroadcast
from apps.shopping.tests.conftest import call, make_user, open_store, signed_in
from apps.vendors.models import Store, StoreFollower, StoreStaff

pytestmark = pytest.mark.django_db
GUEST = APIClient()
MODULE = "Notification Management"
EVERY_ACTION = role_json(**{MODULE: ["VIEW", "ADD", "DELETE"]})


def admin():
    return User.objects.create(email="admin@example.com", user_type="admin", status=1, country_id=1)


def vendor(email="v@example.com", actions=("VIEW", "ADD", "DELETE")):
    return user_with(role_json(**{MODULE: list(actions)}), user_type="vendor", email=email)


def store_of(world, owner, name="Shop"):
    store = open_store(world, name)
    Store.objects.filter(pk=store.pk).update(created_by=owner.pk)
    return store


def follow(store, *users):
    for u in users:
        StoreFollower.objects.create(user=u, store=store, created_at=timezone.now())


def send(client, **body):
    return call(client, "post", "notification/broadcast/send", body).json()


def tell(user, *, title="Order packed", ago=timedelta(hours=1), type_id=1, read=False):
    when = timezone.now() - ago
    return [
        Notification.objects.create(
            user=user, language_id=lang, country_id=1, type="order_status", type_id=type_id,
            title=f"{title}{suffix}", data="body", created_at=when, updated_at=when, read=read,
        )
        for lang, suffix in ((1, ""), (2, " (es)"))
    ]  # fmt: skip


# ------------------------------------------------------------------------------------------------- permissions
PANEL = [
    ("get", "notification/broadcast/list", "VIEW"),
    ("post", "notification/broadcast/send", "ADD"),
    ("post", "notification/broadcast/delete/999", "DELETE"),
    ("get", "notification/broadcast/stores", "VIEW"),
]
SHOPPER = [
    ("get", "notification/list"),
    ("get", "get-notifications"),
    ("post", "notification/mark-read"),
    ("post", "notification/mark-all-read"),
    ("post", "notification/update"),
    ("post", "notification/socket-ticket"),
]


def test_the_module_is_in_role_management_for_everyone():
    assert ADMIN_MODULES[MODULE] == OTHER_MODULES[MODULE] == ("VIEW", "ADD", "DELETE")


def test_permission_matrix_of_the_panel_endpoints(world):
    boss, shopper = admin(), make_user()
    staff_with = user_with(EVERY_ACTION, user_type="staff", email="s1@example.com")
    staff_without = user_with(role_json(Product=["VIEW", "ADD", "DELETE"]), user_type="staff", email="s2@example.com")
    staff_no_role = user_with(None, user_type="staff", email="s3@example.com")
    vendor_with, vendor_without = vendor("v1@example.com"), vendor("v2@example.com", actions=())
    sub_with = user_with(EVERY_ACTION, user_type="sub_admin", email="sa1@example.com")
    sub_without = user_with(
        role_json(Product=["VIEW", "ADD", "DELETE"]), user_type="sub_admin", email="sa2@example.com"
    )
    sub_no_role = user_with(None, user_type="sub_admin", email="sa3@example.com")
    for method, url, _action in PANEL:
        assert call(GUEST, method, url).status_code == 401, url
        for who in (shopper, staff_without, staff_no_role, vendor_without, sub_without, sub_no_role):
            assert call(signed_in(who), method, url).status_code == 403, (url, who.email)
        for who in (boss, staff_with, vendor_with, sub_with):
            assert call(signed_in(who), method, url).status_code == 200, (url, who.email)
    for kind in ("staff", "sub_admin", "vendor"):  # one action ticked is not another
        only_view = user_with(role_json(**{MODULE: ["VIEW"]}), user_type=kind, email=f"view-{kind}@example.com")
        assert call(signed_in(only_view), "post", "notification/broadcast/send").status_code == 403
        assert call(signed_in(only_view), "post", "notification/broadcast/delete/1").status_code == 403
        no_view = user_with(role_json(**{MODULE: ["ADD", "DELETE"]}), user_type=kind, email=f"add-{kind}@example.com")
        assert call(signed_in(no_view), "get", "notification/broadcast/list").status_code == 403
    # the customer picker is the platform's: the admin, and a sub admin with ADD; never a vendor or staff member
    url = "notification/broadcast/customers"
    assert call(GUEST, "get", url).status_code == 401
    sub_view_only = user_with(role_json(**{MODULE: ["VIEW"]}), "sub_admin", "sa4@example.com")
    for who in (shopper, staff_with, vendor_with, sub_without, sub_no_role, sub_view_only):
        assert call(signed_in(who), "get", url).status_code == 403, who.email
    for who in (boss, sub_with):
        assert call(signed_in(who), "get", url).status_code == 200, who.email


def test_a_sub_admin_sends_like_the_admin_but_only_with_the_permission(world):
    sub = user_with(EVERY_ACTION, user_type="sub_admin", email="sub@example.com")
    a, b = make_user("a@example.com"), make_user("b@example.com")
    owner = vendor("owner@example.com")
    shop = store_of(world, owner, "Theirs")
    follow(shop, a)
    client = signed_in(sub)
    assert send(client, title="t", message="m", audience="all")["recipient_count"] == 2
    assert send(client, title="t", message="m", audience="selected", customer_ids=[b.pk])["recipient_count"] == 1
    for _ in range(6):  # any store's followers, and no daily limit
        assert send(client, title="t", message="m", audience="followers", store_id=shop.pk)["status"] is True
    stores = call(client, "get", "notification/broadcast/stores").json()["records"]
    assert [r["store_id"] for r in stores] == [shop.pk]
    from_owner = send(signed_in(owner), title="Mine", message="m", audience="followers", store_id=shop.pk)
    assert from_owner["status"] is False  # the store's own 5 a day were used by the sub admin's 6 sends
    history = call(client, "get", "notification/broadcast/list", {"limit": 100}).json()
    assert history["paginate"]["total_records"] == 8  # all history, the admin-wide sends too
    first = history["records"][-1]["id"]
    assert call(client, "post", f"notification/broadcast/delete/{first}").json()["status"] is True
    adder = user_with(role_json(**{MODULE: ["ADD"]}), user_type="sub_admin", email="adder@example.com")
    assert send(signed_in(adder), title="t", message="m", audience="all")["status"] is True
    assert call(signed_in(adder), "post", "notification/broadcast/delete/1").status_code == 403


def test_permission_matrix_of_the_shopper_endpoints(world):
    panel = (admin(), vendor(), user_with(EVERY_ACTION, "staff", "st@example.com"),
             user_with(EVERY_ACTION, "sub_admin", "sub@example.com"))  # fmt: skip
    for index, (method, url) in enumerate(SHOPPER):
        assert call(GUEST, method, url).status_code == 401, url
        for who in panel:
            assert call(signed_in(who), method, url).status_code == 403, (url, who.user_type)
        assert call(signed_in(make_user(f"shopper{index}@example.com")), method, url).status_code == 200, url


# ------------------------------------------------------------------------------------------------- sending
def test_the_admin_sends_to_every_active_customer_in_both_languages(world):
    boss = admin()
    a, b = make_user("a@example.com"), make_user("b@example.com")
    make_user("gone@example.com", is_deleted=True)
    User.objects.filter(pk=make_user("off@example.com").pk).update(status=0)
    User.objects.create(email="abroad@example.com", user_type="user", status=1, country_id=2)
    vendor("seller@example.com")  # not a customer
    body = send(signed_in(boss), title="Sale", message="Half price today", audience="all")
    assert body["status"] is True and body["code"] == 200 and body["recipient_count"] == 2
    broadcast = NotificationBroadcast.objects.get(pk=body["broadcast_id"])
    assert broadcast.store_id is None and broadcast.recipient_count == 2 and broadcast.sender_user_id == boss.pk
    rows = Notification.objects.filter(type="broadcast", type_id=broadcast.pk)
    assert sorted(rows.values_list("user_id", "language_id")) == [(a.pk, 1), (a.pk, 2), (b.pk, 1), (b.pk, 2)]
    assert len({r.created_at for r in rows}) == 1 and {(r.title, r.data) for r in rows} == {
        ("Sale", "Half price today")
    }


def test_the_admin_chooses_up_to_500_real_customers(world):
    boss, a, b = admin(), make_user("a@example.com"), make_user("b@example.com")
    seller = vendor("seller@example.com")
    client = signed_in(boss)
    too_many = send(client, title="t", message="m", audience="selected", customer_ids=list(range(1, 502)))
    assert too_many["status"] is False and "500" in too_many["message"]
    assert send(client, title="t", message="m", audience="selected", customer_ids=[a.pk, seller.pk])["status"] is False
    assert send(client, title="t", message="m", audience="selected", customer_ids=[])["status"] is False
    assert send(client, title="t", message="m", audience="selected", customer_ids="nope")["status"] is False
    ok = send(client, title="t", message="m", audience="selected", customer_ids=[a.pk, a.pk])
    assert ok["status"] is True and ok["recipient_count"] == 1
    assert not Notification.objects.filter(user=b).exists()
    assert NotificationBroadcast.objects.count() == 1


def test_a_vendor_reaches_only_the_followers_of_their_own_store(world):
    me, other = vendor("me@example.com"), vendor("other@example.com")
    mine, theirs = store_of(world, me, "Mine"), store_of(world, other, "Theirs")
    fan, stranger, their_fan = make_user("fan@example.com"), make_user("x@example.com"), make_user("t@example.com")
    follow(mine, fan)
    follow(theirs, their_fan)
    client = signed_in(me)
    assert (
        send(client, title="t", message="m", audience="followers", store_id=theirs.pk)["message"] == "Store not found."
    )
    assert send(client, title="t", message="m", audience="all")["status"] is False
    assert send(client, title="t", message="m", audience="selected", customer_ids=[stranger.pk])["status"] is False
    picked = send(client, title="t", message="m", audience="followers", store_id=mine.pk, customer_ids=[stranger.pk])
    assert picked["status"] is False  # never customers picked one by one
    assert send(client, title="t", message="m", audience="followers")["message"] == "The store id field is required."
    body = send(client, title="New stock", message="Vitamin C is back", audience="followers", store_id=mine.pk)
    assert body["status"] is True and body["recipient_count"] == 1
    assert set(Notification.objects.values_list("user_id", flat=True)) == {fan.pk}
    assert NotificationBroadcast.objects.get().store_id == mine.pk


def test_staff_send_from_the_stores_they_work_at(world):
    owner = vendor("owner@example.com")
    shop, elsewhere = store_of(world, owner, "Shop"), store_of(world, owner, "Elsewhere")
    staff = user_with(EVERY_ACTION, "staff", "staff@example.com")
    StoreStaff.objects.create(store=shop, user=staff)
    follow(shop, make_user("a@example.com"))
    follow(elsewhere, make_user("b@example.com"))
    client = signed_in(staff)
    assert send(client, title="t", message="m", audience="followers", store_id=shop.pk)["recipient_count"] == 1
    assert send(client, title="t", message="m", audience="followers", store_id=elsewhere.pk)["status"] is False


def test_nobody_to_send_to_is_refused(world):
    me = vendor()
    shop = store_of(world, me)
    body = send(signed_in(me), title="t", message="m", audience="followers", store_id=shop.pk)
    assert body["status"] is False and "no followers" in body["message"]
    assert send(signed_in(admin()), title="t", message="m", audience="all")["status"] is False  # no customers yet
    assert not NotificationBroadcast.objects.exists() and not Notification.objects.exists()


def test_a_store_sends_at_most_5_times_a_day(world):
    me = vendor()
    shop, second = store_of(world, me, "One"), store_of(world, me, "Two")
    follow(shop, make_user("a@example.com"))
    follow(second, make_user("b@example.com"))
    client = signed_in(me)
    for n in range(5):
        assert send(client, title=f"t{n}", message="m", audience="followers", store_id=shop.pk)["status"] is True
    sixth = send(client, title="t", message="m", audience="followers", store_id=shop.pk)
    assert sixth["status"] is False and "5" in sixth["message"]
    # deleting one does not give the quota back
    call(client, "post", f"notification/broadcast/delete/{NotificationBroadcast.objects.first().pk}")
    assert send(client, title="t", message="m", audience="followers", store_id=shop.pk)["status"] is False
    assert send(client, title="t", message="m", audience="followers", store_id=second.pk)["status"] is True
    # a rolling day: what was sent more than 24 hours ago no longer counts
    NotificationBroadcast.objects.filter(store=shop).update(created_at=timezone.now() - timedelta(hours=25))
    assert send(client, title="t", message="m", audience="followers", store_id=shop.pk)["status"] is True
    boss = signed_in(admin())  # the admin is not limited
    for _ in range(6):
        assert send(boss, title="t", message="m", audience="followers", store_id=shop.pk)["status"] is True


def test_title_and_message_are_validated_and_control_characters_removed(world):
    make_user("a@example.com")
    client = signed_in(admin())
    assert send(client, message="m", audience="all")["message"] == "The title field is required."
    assert send(client, title=" \x00\x07 ", message="m", audience="all")["message"] == "The title field is required."
    assert send(client, title="t", audience="all")["message"] == "The message field is required."
    assert send(client, title="t", message=["x"], audience="all")["message"] == "The message field is required."
    assert "100" in send(client, title="x" * 101, message="m", audience="all")["message"]
    assert "255" in send(client, title="t", message="y" * 256, audience="all")["message"]
    assert send(client, title="t", message="m", audience="everyone")["status"] is False
    body = send(client, title="x" * 100, message="y" * 255, audience="all")
    assert body["status"] is True
    body = send(client, title="Big\tsale\n‮today\x1b", message="Line 1\r\nLine 2\x00 <b>", audience="all")
    row = Notification.objects.get(type_id=body["broadcast_id"], language_id=1)
    assert row.title == "Big sale today" and row.data == "Line 1\nLine 2 <b>"  # validated, never HTML-escaped


# ------------------------------------------------------------------------------------------------- the panel lists
def test_the_list_shows_what_the_caller_may_see(world):
    me, other, boss = vendor("me@example.com"), vendor("other@example.com"), admin()
    mine, theirs = store_of(world, me, "Mine"), store_of(world, other, "Theirs")
    follow(mine, make_user("a@example.com"))
    follow(theirs, make_user("b@example.com"))
    send(signed_in(me), title="From me", message="m", audience="followers", store_id=mine.pk)
    send(signed_in(other), title="From them", message="m", audience="followers", store_id=theirs.pk)
    send(signed_in(boss), title="From admin", message="m", audience="all")
    body = call(signed_in(me), "get", "notification/broadcast/list").json()
    assert body["status"] is True and body["paginate"] == {"total_records": 1, "current_page_records": 1}
    record = body["records"][0]
    assert set(record) == {
        "id", "title", "message", "audience", "store_id", "store_name", "recipient_count", "sender_name", "created_at",
    }  # fmt: skip
    assert record["title"] == "From me" and record["store_name"] == "Mine" and record["recipient_count"] == 1
    assert record["audience"] == "followers" and record["created_at"].endswith("Z") and record["sender_name"]
    everything = call(signed_in(boss), "get", "notification/broadcast/list", {"limit": 2}).json()
    assert everything["paginate"] == {"total_records": 3, "current_page_records": 2}
    assert everything["records"][0]["title"] == "From admin" and everything["records"][0]["store_name"] is None


def test_the_stores_a_caller_may_send_from(world):
    me, other, boss = vendor("me@example.com"), vendor("other@example.com"), admin()
    mine, theirs = store_of(world, me, "Mine"), store_of(world, other, "Theirs")
    follow(mine, make_user("a@example.com"), make_user("b@example.com"), make_user("gone@example.com", is_deleted=True))
    records = call(signed_in(me), "get", "notification/broadcast/stores").json()["records"]
    assert records == [{"store_id": mine.pk, "store_name": "Mine", "follower_count": 2}]
    everything = call(signed_in(boss), "get", "notification/broadcast/stores").json()["records"]
    assert {r["store_id"] for r in everything} == {mine.pk, theirs.pk}


def test_the_admin_customer_picker(world):
    boss = signed_in(admin())
    make_user("anna@example.com", first_name="Anna", last_name="Rao", mobile="9876543210", calling_code="+91")
    make_user("bob@example.com", first_name="Bob")
    make_user("hidden@example.com", first_name="Anna", is_deleted=True)
    vendor("anna.vendor@example.com")
    url = "notification/broadcast/customers"
    assert call(boss, "get", url, {"q": "a"}).json()["records"] == []  # too short
    found = call(boss, "get", url, {"q": "anna"}).json()
    assert found["status"] is True and found["paginate"] == {"total_records": 1, "current_page_records": 1}
    assert found["records"] == [{"id": found["records"][0]["id"], "name": "Anna Rao", "email": "anna@example.com",
                                 "phone": "+91 9876543210"}]  # fmt: skip
    assert len(call(boss, "get", url, {"q": "98765"}).json()["records"]) == 1
    assert len(call(boss, "get", url, {"q": "anna rao"}).json()["records"]) == 1
    for n in range(25):
        make_user(f"many{n}@example.com", first_name="Many")
    first = call(boss, "get", url, {"q": "many", "limit": 100}).json()
    assert len(first["records"]) == 20 and first["paginate"]["total_records"] == 25
    assert len(call(boss, "get", url, {"q": "many", "page": 2}).json()["records"]) == 5


def test_deleting_a_broadcast_withdraws_every_copy_and_only_from_own_stores(world):
    me, other = vendor("me@example.com"), vendor("other@example.com")
    mine = store_of(world, me)
    fan = make_user("fan@example.com")
    follow(mine, fan)
    broadcast_id = send(signed_in(me), title="t", message="m", audience="followers", store_id=mine.pk)["broadcast_id"]
    store_of(world, other, "Theirs")
    refused = call(signed_in(other), "post", f"notification/broadcast/delete/{broadcast_id}").json()
    assert refused["status"] is False
    assert Notification.objects.filter(type_id=broadcast_id, is_deleted=False).count() == 2
    done = call(signed_in(me), "post", f"notification/broadcast/delete/{broadcast_id}").json()
    assert done["status"] is True and done["code"] == 200
    assert NotificationBroadcast.objects.get(pk=broadcast_id).is_deleted
    assert Notification.objects.filter(type_id=broadcast_id, is_deleted=True).count() == 2  # both languages
    assert call(signed_in(fan), "get", "notification/list").json()["paginate"]["total_records"] == 0
    assert call(signed_in(me), "get", "notification/broadcast/list").json()["records"] == []
    assert call(signed_in(me), "post", f"notification/broadcast/delete/{broadcast_id}").json()["status"] is False


# ------------------------------------------------------------------------------------------------- the shopper
def test_the_bell_records_of_a_store_broadcast(world):
    me = vendor()
    shop = store_of(world, me, "Green Pharmacy")
    fan = make_user("fan@example.com")
    follow(shop, fan)
    send(signed_in(me), title="New stock", message="Vitamin C is back", audience="followers", store_id=shop.pk)
    body = call(signed_in(fan), "get", "notification/list").json()
    english = Notification.objects.get(user=fan, language_id=1)
    assert body["unread_count"] == 1 and body["data"][0]["type"] == "broadcast"
    assert body["records"] == [
        {
            "id": english.pk,
            "message": "New stock: Vitamin C is back",
            "is_read": False,
            "created_at": english.created_at.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "store_name": "Green Pharmacy",  # the store has no Spanish name: the English one
            "link": None,
        }
    ]
    spanish = call(signed_in(fan), "get", "notification/list", {"language_code": "es"}).json()["records"]
    assert spanish[0]["id"] == Notification.objects.get(user=fan, language_id=2).pk
    assert spanish[0]["store_name"] == "Green Pharmacy"
    tell(fan, type_id=7)
    other = call(signed_in(fan), "get", "notification/list").json()["records"]
    assert other[0]["store_name"] is None and other[0]["link"] is None


def test_mark_read_keeps_both_languages_in_step_and_only_own(world):
    me, other = make_user("me@example.com"), make_user("o@example.com")
    english, spanish = tell(me, type_id=1)
    tell(me, type_id=2)
    theirs, _ = tell(other)
    client = signed_in(me)
    assert (
        call(client, "post", "notification/mark-read", {}).json()["message"] == "The notification id field is required."
    )
    missing = call(client, "post", "notification/mark-read", {"notification_id": theirs.pk}).json()
    assert missing == {"status": False, "message": "Notification not found", "code": 200}
    assert not Notification.objects.get(pk=theirs.pk).read
    assert call(client, "post", "notification/mark-read", {"notification_id": "abc"}).json()["status"] is False
    body = call(client, "post", "notification/mark-read", {"notification_id": spanish.pk}).json()
    assert body["status"] is True and body["code"] == 200
    english.refresh_from_db()
    assert english.read and Notification.objects.get(pk=spanish.pk).read
    assert call(client, "get", "notification/list").json()["unread_count"] == 1
    assert call(client, "get", "notification/list", {"language_code": "es"}).json()["unread_count"] == 1
    assert call(client, "post", "notification/mark-all-read", {}).json()["status"] is True
    assert Notification.objects.filter(user=me, read=False).count() == 0
    assert Notification.objects.filter(user=other, read=False).count() == 2


def test_delete_by_update_hides_both_copies_and_never_another_users(world):
    me, other = make_user("me@example.com"), make_user("o@example.com")
    english, spanish = tell(me)
    theirs, _ = tell(other)
    refused = call(signed_in(me), "post", "notification/update", {"is_deleted": True, "notification_id": theirs.pk})
    assert refused.json()["message"] == "Notification not found"
    assert (
        call(signed_in(me), "post", "notification/mark-read", {"notification_id": theirs.pk}).json()["status"] is False
    )
    call(signed_in(me), "post", "notification/update", {"is_deleted": True, "notification_id": spanish.pk})
    assert Notification.objects.filter(pk__in=[english.pk, spanish.pk], is_deleted=True).count() == 2
    assert not Notification.objects.get(pk=theirs.pk).is_deleted


def test_the_unread_count_is_what_the_list_window_can_show(world):
    me = make_user()
    tell(me, type_id=1, ago=timedelta(days=1))
    tell(me, type_id=2, ago=timedelta(days=10))
    tell(me, type_id=3, ago=timedelta(days=300))  # older than the default 6 months: not listed, not counted
    tell(me, type_id=4, ago=timedelta(days=2), read=True)
    client = signed_in(me)
    default = call(client, "get", "notification/list").json()
    assert default["paginate"]["total_records"] == 3 and default["unread_count"] == 2
    week = call(client, "get", "notification/list", {"sortby": "7 days"}).json()
    assert week["paginate"]["total_records"] == 2 and week["unread_count"] == 1
    wide = call(client, "get", "notification/list", {"sortby": "1 year"}).json()
    assert wide["unread_count"] == 3 and len([r for r in wide["records"] if not r["is_read"]]) == 3


# ------------------------------------------------------------------------------------------------- live push
def test_only_the_first_1000_recipients_are_pushed_after_the_commit(
    world, monkeypatch, django_capture_on_commit_callbacks
):
    assert live.LIVE_PUSH_LIMIT == 1000
    pushed: list[tuple[int, dict]] = []

    async def capture(events):
        pushed.extend(events)

    monkeypatch.setattr(live, "_send_all", capture)
    User.objects.bulk_create(
        [User(email=f"c{n}@example.com", user_type="user", status=1, country_id=1) for n in range(1001)]
    )
    with django_capture_on_commit_callbacks(execute=False) as callbacks:
        body = send(signed_in(admin()), title="Hello", message="Everyone", audience="all")
    assert body["recipient_count"] == 1001 and pushed == []  # nothing before the commit
    for callback in callbacks:
        callback()
    assert len(pushed) == 1000
    first_ids = sorted(User.objects.filter(user_type="user").values_list("id", flat=True))[:1000]
    assert [user_id for user_id, _ in pushed] == first_ids
    user_id, event = pushed[0]
    english = Notification.objects.get(user_id=user_id, language_id=1)
    assert event["type"] == live.EVENT_TYPE and event["records"]["1"]["id"] == english.pk
    assert event["records"]["2"]["message"] == "Hello: Everyone"
    assert Notification.objects.filter(type="broadcast").count() == 2002


def test_a_refused_send_pushes_nothing(world, monkeypatch, django_capture_on_commit_callbacks):
    monkeypatch.setattr(broadcast_services, "SENDS_PER_STORE_PER_DAY", 0)
    me = vendor()
    shop = store_of(world, me)
    follow(shop, make_user())
    with django_capture_on_commit_callbacks() as callbacks:
        assert send(signed_in(me), title="t", message="m", audience="followers", store_id=shop.pk)["status"] is False
    assert callbacks == [] and not Notification.objects.exists()


# ------------------------------------------------------------------------------------------------- socket ticket
def test_the_socket_ticket_is_for_shoppers_and_rate_limited(world):
    client = signed_in(make_user())
    first = call(client, "post", "notification/socket-ticket")
    body = first.json()
    assert body["status"] is True and body["code"] == 200 and len(body["ticket"]) > 20 and body["expires_in"] == 30
    assert first["Cache-Control"] == "no-store"
    for _ in range(19):
        assert call(client, "post", "notification/socket-ticket").status_code == 200
    limited = call(client, "post", "notification/socket-ticket")
    assert limited.status_code == 429 and limited.json()["status"] is False

"""The shopper's notification socket (ws/notifications/). Needs the `channels` package; skipped where it is missing."""

from datetime import timedelta

import pytest

pytest.importorskip("channels")

from asgiref.sync import async_to_sync, sync_to_async  # noqa: E402
from channels.routing import URLRouter  # noqa: E402
from channels.testing import WebsocketCommunicator  # noqa: E402
from django.core.cache import cache  # noqa: E402
from django.utils import timezone  # noqa: E402

from apps.accounts.models import User  # noqa: E402
from apps.authn.models import AccessToken  # noqa: E402
from apps.authn.tokens import issue_token, read_token  # noqa: E402
from apps.chat import tickets as chat_tickets  # noqa: E402
from apps.locations.models import Country, Language  # noqa: E402
from apps.notifications import broadcast_services, tickets  # noqa: E402
from apps.notifications.models import Notification  # noqa: E402
from apps.notifications.routing import websocket_urlpatterns  # noqa: E402
from apps.vendors.models import Store, StoreAddress, StoreFollower  # noqa: E402

pytestmark = pytest.mark.django_db(transaction=True)  # the socket's own thread must see the rows
application = URLRouter(websocket_urlpatterns)
URL = "/ws/notifications/"


@pytest.fixture(autouse=True)
def world(transactional_db):
    cache.clear()
    Country.objects.create(id=1, name="India")
    Language.objects.create(id=1, language_name="English", language_code="en", sort_order=1)
    Language.objects.create(id=2, language_name="Spanish", language_code="es", sort_order=2)


def person(email, user_type="user"):
    return User.objects.create(email=email, user_type=user_type, status=1, country_id=1, first_name="Pat")


def ticket_for(user, language_id=1) -> str:
    return tickets.issue_ticket(read_token(issue_token(user)[0]), language_id)


async def open_socket(ticket: str, app=application) -> WebsocketCommunicator:
    socket = WebsocketCommunicator(app, URL)
    assert (await socket.connect())[0] is True
    await socket.send_json_to({"type": "auth", "ticket": ticket})
    return socket


def test_sign_in_then_a_store_broadcast_arrives_in_the_ticket_language():
    shopper = person("fan@example.com")
    vendor = person("v@example.com", "vendor")
    store = Store.objects.create(created_by=vendor.pk, country_id=1, status=True)
    StoreAddress.objects.create(store=store, language_id=1, store_name="Green Pharmacy")
    StoreFollower.objects.create(user=shopper, store=store)
    when = timezone.now() - timedelta(days=400)  # outside the window: not in the ready count
    Notification.objects.create(user=shopper, language_id=2, type="x", title="old", data="d", created_at=when)
    Notification.objects.create(user=shopper, language_id=2, type="x", title="new", data="d", created_at=timezone.now())
    ticket = ticket_for(shopper, language_id=2)

    async def scenario():
        socket = await open_socket(ticket)
        assert await socket.receive_json_from() == {"type": "ready", "unread_count": 1}
        await socket.send_json_to({"type": "ping"})
        assert await socket.receive_json_from() == {"type": "pong"}
        await sync_to_async(broadcast_services.send)(
            vendor, title="New stock", message="Vitamin C", audience="followers", store_id=store.pk
        )
        event = await socket.receive_json_from(timeout=3)
        spanish = await sync_to_async(lambda: Notification.objects.get(user=shopper, type="broadcast", language_id=2))()
        assert event == {
            "type": "notification",
            "event": "notification",
            "id": spanish.pk,  # the copy the shopper's (Spanish) list shows
            "message": "New stock: Vitamin C",
            "is_read": False,
            "created_at": event["created_at"],
            "store_name": "Green Pharmacy",
            "link": None,
        }
        assert event["created_at"].endswith("Z")
        await socket.disconnect()

    async_to_sync(scenario)()


def test_someone_else_does_not_receive_it():
    me, other = person("me@example.com"), person("o@example.com")
    admin = person("a@example.com", "admin")
    ticket = ticket_for(me)

    async def scenario():
        socket = await open_socket(ticket)
        await socket.receive_json_from()
        await sync_to_async(broadcast_services.send)(
            admin, title="t", message="m", audience="selected", customer_ids=[other.pk]
        )
        assert await socket.receive_nothing(timeout=0.3)
        await socket.disconnect()

    async_to_sync(scenario)()


def test_a_ticket_is_good_once_and_a_bad_or_missing_sign_in_is_closed_4401():
    shopper = person("u@example.com")
    ticket = ticket_for(shopper)
    chat_ticket = chat_tickets.issue_ticket(read_token(issue_token(shopper)[0]))

    async def scenario():
        first = await open_socket(ticket)
        assert (await first.receive_json_from())["type"] == "ready"
        again = await open_socket(ticket)  # the same ticket a second time
        assert (await again.receive_output())["code"] == 4401
        bad = await open_socket("not-a-real-ticket-0000000000000000")
        assert (await bad.receive_output())["code"] == 4401
        foreign = await open_socket(chat_ticket)  # a chat ticket does not open this socket
        assert (await foreign.receive_output())["code"] == 4401
        unsigned = WebsocketCommunicator(application, URL)
        await unsigned.connect()
        await unsigned.send_json_to({"type": "ping"})  # anything but signing in first
        assert (await unsigned.receive_output())["code"] == 4401
        await first.disconnect()

    async_to_sync(scenario)()


def test_a_non_customer_or_switched_off_account_is_closed_4403():
    vendor = person("v@example.com", "vendor")
    vendor_ticket = ticket_for(vendor)  # (the ticket endpoint refuses them; a ticket made anyway is still refused)
    off = person("off@example.com")
    off_ticket = ticket_for(off)
    User.objects.filter(pk=off.pk).update(status=0)

    async def scenario():
        socket = await open_socket(vendor_ticket)
        assert (await socket.receive_output())["code"] == 4403
        socket = await open_socket(off_ticket)
        assert (await socket.receive_output())["code"] == 4403

    async_to_sync(scenario)()


def test_a_signed_out_session_is_dropped():
    shopper = person("p@example.com")
    ticket = ticket_for(shopper)

    async def scenario():
        socket = await open_socket(ticket)
        await socket.receive_json_from()
        await sync_to_async(lambda: AccessToken.objects.filter(user=shopper).update(revoked_at=timezone.now()))()
        await socket.send_json_to({"type": "ping"})
        assert (await socket.receive_output())["code"] == 4401

    async_to_sync(scenario)()


def test_only_the_listed_origins_may_open_the_socket(settings):
    from apps.notifications.routing import socket_application

    settings.SHOPPER_WS_ALLOWED_ORIGINS = ["https://curemedz.in"]
    settings.CHAT_WS_ALLOWED_ORIGINS = ["https://admin.curemedz.in"]

    async def connects(app, origin: bytes | None, path=URL) -> bool:
        headers = [(b"origin", origin)] if origin else []
        socket = WebsocketCommunicator(app, path, headers=headers)
        ok, _ = await socket.connect()
        if ok:
            await socket.disconnect()
        return ok

    app = socket_application()
    assert async_to_sync(connects)(app, b"https://curemedz.in") is True
    assert async_to_sync(connects)(app, b"https://evil.example.com") is False
    assert async_to_sync(connects)(app, b"http://curemedz.in") is False
    assert async_to_sync(connects)(app, None) is False
    assert async_to_sync(connects)(app, b"https://admin.curemedz.in") is False  # the chat's list does not open it

    # the real ASGI application: both sockets, each with its own list
    from config.asgi import websocket_application

    both = websocket_application()
    assert async_to_sync(connects)(both, b"https://curemedz.in") is True
    assert async_to_sync(connects)(both, b"https://admin.curemedz.in") is False
    assert async_to_sync(connects)(both, b"https://admin.curemedz.in", "/ws/chat/") is True
    assert async_to_sync(connects)(both, b"https://curemedz.in", "/ws/chat/") is False

    settings.SHOPPER_WS_ALLOWED_ORIGINS = []  # the production default when nothing is set: closed
    assert async_to_sync(connects)(socket_application(), b"https://curemedz.in") is False

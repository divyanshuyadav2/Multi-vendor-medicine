"""Reads of the shopper's notification inbox (storefront Phase 5, Laravel `notification/list`)."""

import re
from datetime import UTC, datetime, timedelta

from django.utils import timezone

from .models import Notification, NotificationBroadcast

DEFAULT_WINDOW = timedelta(days=183)  # Laravel: "6 months"
MAX_WINDOW_DAYS = 365 * 5
BROADCAST = "broadcast"  # notifications.type of a message sent from Notification Management
_WINDOW = re.compile(r"^\s*(\d{1,4})\s*(day|week|month|year)s?\s*$", re.IGNORECASE)
_DAYS = {"day": 1, "week": 7, "month": 30, "year": 365}


def window_of(raw) -> timedelta:
    """`sortby` such as "7 days", "2 weeks", "6 months": how far back to look. Anything else is the default.

    Laravel put a date made from this text into the SQL; here it is parsed first and bounded."""
    found = _WINDOW.match(str(raw or ""))
    if not found:
        return DEFAULT_WINDOW
    days = int(found.group(1)) * _DAYS[found.group(2).lower()]
    return timedelta(days=min(max(days, 1), MAX_WINDOW_DAYS))


def since(window: timedelta) -> datetime:
    """The oldest moment the inbox shows. Computed ONCE per request, so the list and its unread count agree."""
    return timezone.now() - window


def _mine(user, language_id: int):
    return Notification.objects.filter(user=user, language_id=language_id, is_deleted=False)


def _date_text(value: datetime | None) -> str | None:
    """Laravel: `d M Y \\a\\t h:i A`."""
    return value.strftime("%d %b %Y at %I:%M %p") if value else None


def iso_utc(value: datetime | None) -> str | None:
    """ISO 8601 in UTC with a `Z`: "2026-12-15T09:30:00Z"."""
    return value.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ") if value else None


def store_names_of(store_ids, language_id: int) -> dict[int, str]:
    """{store id: name} in the language, the English name where the store has none in it."""
    from apps.catalog.storefront_selectors import store_names

    ids = sorted({i for i in store_ids if i})
    if not ids:
        return {}
    names = {k: v for k, v in store_names(ids, language_id).items() if v}
    missing = [i for i in ids if i not in names]
    if missing and language_id != 1:
        names.update({k: v for k, v in store_names(missing, 1).items() if v})
    return names


def stores_of(rows, language_id: int) -> dict[int, str]:
    """{notification id: store name} for the broadcasts among the rows that were sent from a store."""
    broadcast_ids = {n.type_id for n in rows if n.type == BROADCAST}
    if not broadcast_ids:
        return {}
    store_of = dict(
        NotificationBroadcast.objects.filter(pk__in=broadcast_ids, store__isnull=False).values_list("id", "store_id")
    )
    names = store_names_of(store_of.values(), language_id)
    return {
        n.pk: names[store_of[n.type_id]]
        for n in rows
        if n.type == BROADCAST and n.type_id in store_of and store_of[n.type_id] in names
    }


def record(n: Notification, store_name: str | None) -> dict:
    """The shape the storefront bell shows, the same in the list (`records`) and in a pushed socket event.

    `link` is an in-app path or null. The storefront has no page of its own for a store yet, so it is null for now."""
    return {
        "id": n.pk,
        "message": f"{n.title}: {n.data}" if n.title else n.data,
        "is_read": bool(n.read),
        "created_at": iso_utc(n.created_at),
        "store_name": store_name or None,
        "link": None,
    }


def inbox(user, *, language_id: int, since: datetime, per_page: int, offset: int) -> tuple[list[dict], list[dict], int]:
    """The shopper's notifications in their language, newest first, from `since` on.

    (legacy rows as Laravel sent them, the same rows in the bell's shape, total in the window)."""
    rows = _mine(user, language_id).filter(created_at__gte=since)
    total = rows.count()
    page = list(rows.order_by("-id")[offset : offset + per_page])
    stores = stores_of(page, language_id)
    out = [
        {
            "id": n.pk,
            "user_id": n.user_id,
            "language_id": n.language_id,
            "country_id": n.country_id,
            "type": n.type,
            "type_id": n.type_id,
            "title": n.title,
            "data": n.data,
            "read": int(n.read),
            "is_deleted": int(n.is_deleted),
            "created_at": n.created_at.strftime("%Y-%m-%d %H:%M:%S") if n.created_at else None,
            "updated_at": n.updated_at.strftime("%Y-%m-%d %H:%M:%S") if n.updated_at else None,
            "date": _date_text(n.created_at),
        }
        for n in page
    ]
    return out, [record(n, stores.get(n.pk)) for n in page], total


def unread_count(user, language_id: int, since: datetime) -> int:
    """Unread notifications the list can show: the same language, the same window, not deleted."""
    return _mine(user, language_id).filter(read=False, created_at__gte=since).count()


def own_notification(user, notification_id: int) -> Notification | None:
    return Notification.objects.filter(pk=notification_id, user=user, is_deleted=False).first()

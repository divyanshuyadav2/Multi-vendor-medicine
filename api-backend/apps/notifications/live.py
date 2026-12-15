"""Pushing new notifications to shoppers who have the storefront open, over the channel layer.

Every connected shopper joins the group `shopper-<user id>`. A notification is written once per language; the event
carries every language's copy (`records`, keyed by language id) and the socket sends the shopper the copy in the
language their ticket was issued for, so the pushed `id` is the same id the list shows them (the storefront
de-duplicates by id). The socket only brings news: reading, marking and deleting go through the normal API.

A push is a convenience. Only the first LIVE_PUSH_LIMIT recipients (by user id) are pushed to, so one broadcast to
every customer cannot flood the channel layer; everyone else sees it on their next list call. If the channel layer is
missing or down, nothing here raises.
"""

import logging
from collections import defaultdict

from asgiref.sync import async_to_sync

from . import inbox_selectors as reads
from .models import Notification

log = logging.getLogger(__name__)
LIVE_PUSH_LIMIT = 1000
EVENT_TYPE = "shopper.notification"  # handled by ShopperNotificationConsumer.shopper_notification


def group_name(user_id: int) -> str:
    return f"shopper-{user_id}"


def events_for(rows: list[Notification], store_id: int | None = None) -> list[tuple[int, dict]]:
    """[(user id, channel layer message)] for the first LIVE_PUSH_LIMIT users among the rows."""
    by_user: dict[int, list[Notification]] = defaultdict(list)
    for n in rows:
        by_user[n.user_id].append(n)
    users = sorted(by_user)[:LIVE_PUSH_LIMIT]
    languages = {n.language_id or 1 for n in rows}
    names = {lang: reads.store_names_of([store_id], lang).get(store_id) for lang in languages} if store_id else {}
    events = []
    for user_id in users:
        records = {str(n.language_id or 1): reads.record(n, names.get(n.language_id or 1)) for n in by_user[user_id]}
        events.append((user_id, {"type": EVENT_TYPE, "records": records}))
    return events


async def _send_all(events: list[tuple[int, dict]]) -> None:
    from channels.layers import get_channel_layer

    layer = get_channel_layer()
    if layer is None:
        return
    for user_id, event in events:
        try:
            await layer.group_send(group_name(user_id), event)
        except Exception:  # one shopper's push failing never stops the others
            log.warning("notification push to user %s failed", user_id, exc_info=True)


def push(rows: list[Notification], store_id: int | None = None) -> int:
    """Sends the new notifications to the shoppers' open sockets. Returns how many shoppers were pushed to."""
    try:
        import channels.layers  # noqa: F401
    except ImportError:  # the live packages are not installed: the storefront polls
        return 0
    events = events_for(rows, store_id)
    if not events:
        return 0
    try:
        async_to_sync(_send_all)(events)
    except Exception:  # a push is never a reason for a send to fail
        log.warning("notification push failed", exc_info=True)
    return len(events)

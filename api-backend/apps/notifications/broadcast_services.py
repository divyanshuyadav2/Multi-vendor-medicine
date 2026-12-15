"""Writes of Notification Management: sending a broadcast to customers, and withdrawing it.

The rules live here, not in the view:
- title required, at most 100 characters; message required, at most 255. Control characters (and the invisible
  direction overrides used to disguise text) are removed; nothing else is changed: escaping is the screens' job;
- the platform (admin, sub admin) sends to all active customers of India, to up to 500 chosen customers, or to a
  store's followers, without a daily limit;
- vendors and staff send only to the followers of a store they can see, at most 5 times per store in any 24 hours,
  and never to customers picked one by one;
- a message that would reach nobody is refused;
- every recipient gets one row per language (English and Spanish, the same text), written in one transaction; the
  open sockets are told only after it commits.
"""

import json
import unicodedata
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.common.api import INDIA_COUNTRY_ID
from apps.common.storefront import ascii_int, clean_text
from apps.locations.models import Language
from apps.vendors.models import Store

from . import broadcast_selectors as reads
from . import live
from .inbox_selectors import BROADCAST
from .models import Notification, NotificationBroadcast

TITLE_MAX = 100
MESSAGE_MAX = 255
SELECTED_MAX = 500
SENDS_PER_STORE_PER_DAY = 5
RATE_WINDOW = timedelta(days=1)
AUDIENCES = ("all", "selected", "followers")
LANGUAGES = ("en", "es")
WRITE_CHUNK = 1000  # recipients written per insert, so a send to every customer never holds them all in memory
_INVISIBLE = dict.fromkeys(map(ord, "‎‏‪‫‬‭‮⁦⁧⁨⁩"))


class BroadcastError(Exception):
    """A refusal with a message that is safe to show."""


def clean(raw, *, one_line: bool) -> str:
    """The text without control characters. A message keeps its line breaks; a title becomes one line."""
    if not isinstance(raw, str):
        return ""
    text = clean_text(raw).replace("\r\n", "\n").replace("\r", "\n").translate(_INVISIBLE)
    out = []
    for ch in text:
        if ch == "\n" and not one_line:
            out.append(ch)
        elif ch in "\t\n":
            out.append(" ")
        elif unicodedata.category(ch) != "Cc":
            out.append(ch)
    return "".join(out).strip()


def _text(raw, field: str, limit: int, *, one_line: bool) -> str:
    text = clean(raw, one_line=one_line)
    if not text:
        raise BroadcastError(f"The {field} field is required.")
    if len(text) > limit:
        raise BroadcastError(f"The {field} may not be greater than {limit} characters.")
    return text


def _ids(raw) -> list[int]:
    """customer_ids as a list of distinct ids (a JSON list, or a JSON text of one). Anything else is refused."""
    if isinstance(raw, str):
        try:
            raw = json.loads(raw) if raw.strip() else []
        except ValueError:
            raise BroadcastError("The customer ids must be a list of customer ids.") from None
    if raw is None:
        return []
    if not isinstance(raw, list | tuple):
        raise BroadcastError("The customer ids must be a list of customer ids.")
    if len(raw) > SELECTED_MAX:
        raise BroadcastError(f"You can choose at most {SELECTED_MAX} customers.")
    ids = []
    for item in raw:
        number = ascii_int(item)
        if not number:
            raise BroadcastError("The customer ids must be a list of customer ids.")
        ids.append(number)
    return sorted(set(ids))


def _languages() -> list[Language]:
    found = list(Language.objects.filter(language_code__in=LANGUAGES).order_by("id"))
    if not found:
        raise BroadcastError("No language is set up.")
    return found


def send(sender, *, title, message, audience, store_id=None, customer_ids=None) -> NotificationBroadcast:
    """Sends the message and returns the broadcast (its `recipient_count` says how many customers it reached)."""
    title = _text(title, "title", TITLE_MAX, one_line=True)
    message = _text(message, "message", MESSAGE_MAX, one_line=False)
    audience = str(audience or "").strip().lower()
    if audience not in AUDIENCES:
        raise BroadcastError("The audience must be all, selected or followers.")
    platform = reads.is_platform(sender)
    chosen = _ids(customer_ids)
    if not platform:
        if audience != "followers":
            raise BroadcastError("You can only send notifications to the followers of your store.")
        if chosen:
            raise BroadcastError("You cannot choose customers. Your notification goes to the followers of your store.")

    store = None
    if audience == "followers":
        if store_id in (None, ""):
            raise BroadcastError("The store id field is required.")
        number = ascii_int(store_id)
        store = reads.sendable_stores(sender).filter(pk=number).first() if number else None
        if store is None:
            raise BroadcastError("Store not found.")
        recipients = reads.followers_of(store.pk)
    elif audience == "selected":
        if not chosen:
            raise BroadcastError("Choose at least one customer.")
        recipients = reads.active_customers().filter(pk__in=chosen)
        if recipients.count() != len(chosen):
            raise BroadcastError("Some of the chosen customers were not found.")
    else:
        recipients = reads.active_customers()

    languages = _languages()
    now = timezone.now()
    with transaction.atomic():
        if store is not None:
            Store.objects.select_for_update().filter(
                pk=store.pk
            ).first()  # one send per store at a time: the count holds
        if not platform and (
            NotificationBroadcast.objects.filter(store=store, created_at__gte=now - RATE_WINDOW).count()
            >= SENDS_PER_STORE_PER_DAY
        ):
            raise BroadcastError(
                f"A store can send at most {SENDS_PER_STORE_PER_DAY} notifications in 24 hours. Please try again later."
            )
        user_ids = list(recipients.order_by("id").values_list("id", flat=True))
        if not user_ids:
            raise BroadcastError(
                "This store has no followers yet, so there is nobody to send this notification to."
                if store is not None
                else "There are no customers to send this notification to."
            )
        broadcast = NotificationBroadcast.objects.create(
            sender_user=sender, store=store, audience=audience, title=title, message=message,
            recipient_count=len(user_ids), created_at=now,
        )  # fmt: skip
        pushed: list[Notification] = []
        for start in range(0, len(user_ids), WRITE_CHUNK):
            rows = [
                Notification(
                    user_id=user_id, language=language, country_id=INDIA_COUNTRY_ID, type=BROADCAST,
                    type_id=broadcast.pk, title=title, data=message, created_at=now, updated_at=now,
                )
                for user_id in user_ids[start : start + WRITE_CHUNK]
                for language in languages
            ]  # fmt: skip
            Notification.objects.bulk_create(rows)
            if start < live.LIVE_PUSH_LIMIT:
                pushed.extend(rows)
        store_pk = store.pk if store is not None else None
        transaction.on_commit(lambda: live.push(pushed, store_pk))
    return broadcast


def delete(user, broadcast_id: int) -> None:
    """Withdraws a broadcast: it leaves the list, and every customer's copy (both languages) leaves their inbox."""
    found = reads.visible_broadcasts(user).filter(pk=broadcast_id).first()
    if found is None:
        raise BroadcastError("Notification not found.")
    now = timezone.now()
    with transaction.atomic():
        NotificationBroadcast.objects.filter(pk=found.pk).update(is_deleted=True)
        Notification.objects.filter(type=BROADCAST, type_id=found.pk, is_deleted=False).update(
            is_deleted=True, updated_at=now
        )

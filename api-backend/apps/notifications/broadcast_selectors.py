"""Reads of Notification Management: who a broadcast can reach, the broadcasts a panel user may see, the customer
picker. Visibility is decided here, once, for the list, the delete and the send:

- the platform (the admin and sub admins) sees and may use everything: every India store, every active customer, every
  broadcast, no daily limit. A sub admin still needs the "Notification Management" permission for each action (the
  views' policies); the admin has every permission;
- vendors and staff work through stores: the stores `stores_visible_to` gives them, the followers of those stores, and
  the broadcasts sent from those stores. They never pick customers one by one.
"""

from django.db.models import Count, Q, QuerySet

from apps.accounts.models import User
from apps.catalog.product_scopes import stores_visible_to
from apps.common.api import INDIA_COUNTRY_ID
from apps.vendors.models import Store, StoreFollower

from . import inbox_selectors as reads
from .models import NotificationBroadcast

CUSTOMER_PAGE = 20  # the customer picker's page size (and its maximum)
CUSTOMER_SEARCH_MIN = 2  # characters before the picker searches at all


PLATFORM = ("admin", "sub_admin")


def is_platform(user) -> bool:
    """An admin-level sender: audiences all/selected, the customer picker, all history, no daily limit."""
    return user.user_type in PLATFORM


def active_customers() -> QuerySet:
    """Customers a broadcast can reach: shoppers of India whose account is on and not deleted."""
    return User.objects.filter(user_type="user", is_deleted=False, status=1, country_id=INDIA_COUNTRY_ID)


def followers_of(store_id: int) -> QuerySet:
    """The active customers who follow the store."""
    return active_customers().filter(pk__in=StoreFollower.objects.filter(store_id=store_id).values("user_id"))


def sendable_stores(user) -> QuerySet:
    """The stores the user may send from: the platform every India store, others the stores they can see."""
    if is_platform(user):
        return Store.objects.filter(is_deleted=False, country_id=INDIA_COUNTRY_ID)
    return stores_visible_to(user)


def store_records(user, language_id: int) -> list[dict]:
    """[{store_id, store_name, follower_count}] of the stores the user may send from, by name."""
    ids = list(sendable_stores(user).values_list("id", flat=True))
    if not ids:
        return []
    counts = dict(
        StoreFollower.objects.filter(store_id__in=ids, user__in=active_customers())
        .values("store_id")
        .annotate(n=Count("user_id", distinct=True))
        .values_list("store_id", "n")
    )
    names = reads.store_names_of(ids, language_id)
    rows = [
        {"store_id": i, "store_name": names.get(i) or f"Store #{i}", "follower_count": counts.get(i, 0)} for i in ids
    ]
    return sorted(rows, key=lambda r: (r["store_name"].lower(), r["store_id"]))


def visible_broadcasts(user) -> QuerySet:
    """The broadcasts the user may list and delete (never the deleted ones)."""
    rows = NotificationBroadcast.objects.filter(is_deleted=False)
    if is_platform(user):
        return rows
    return rows.filter(store__in=stores_visible_to(user))


def _person(user: User | None) -> str | None:
    if user is None:
        return None
    name = " ".join(x for x in (user.first_name, user.last_name) if x).strip()
    return name or user.email


def broadcast_list(user, *, language_id: int, per_page: int, offset: int) -> tuple[list[dict], int]:
    rows = visible_broadcasts(user)
    total = rows.count()
    page = list(rows.select_related("sender_user").order_by("-created_at", "-id")[offset : offset + per_page])
    names = reads.store_names_of([b.store_id for b in page], language_id)
    records = [
        {
            "id": b.pk,
            "title": b.title,
            "message": b.message,
            "audience": b.audience,
            "store_id": b.store_id,
            "store_name": names.get(b.store_id) if b.store_id else None,
            "recipient_count": b.recipient_count,
            "sender_name": _person(b.sender_user),
            "created_at": reads.iso_utc(b.created_at),
        }
        for b in page
    ]
    return records, total


def customer_search(q: str, *, page: int, per_page: int = CUSTOMER_PAGE) -> tuple[list[dict], int]:
    """Active customers whose name, email or phone contains every word of `q`. Too short a query finds nobody, so the
    picker cannot be used to page through every customer."""
    words = (q or "").split()
    if len("".join(words)) < CUSTOMER_SEARCH_MIN:
        return [], 0
    rows = active_customers()
    for word in words[:5]:
        rows = rows.filter(
            Q(first_name__icontains=word)
            | Q(last_name__icontains=word)
            | Q(email__icontains=word)
            | Q(mobile__icontains=word)
        )
    total = rows.count()
    per_page = min(max(per_page, 1), CUSTOMER_PAGE)
    found = rows.order_by("first_name", "last_name", "id")[(page - 1) * per_page : page * per_page]
    records = [
        {
            "id": u.pk,
            "name": " ".join(x for x in (u.first_name, u.last_name) if x).strip() or None,
            "email": u.email,
            "phone": " ".join(x for x in (u.calling_code, u.mobile) if x).strip() or None,
        }
        for u in found
    ]
    return records, total

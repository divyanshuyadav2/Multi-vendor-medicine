"""Notification inbox endpoints of the storefront (Phase 5). Signed-in shoppers (user type "user") only, their own
notifications only: a panel user is refused (403), a caller without a token too (401)."""

from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.authn.policy import CUSTOMER_ONLY
from apps.common.api import fail, ok
from apps.common.messages import language_of, required, say
from apps.common.storefront import ascii_int, body, language_id, positive_int, value

from . import inbox_selectors as reads
from . import inbox_services as service
from . import tickets

TRUE_WORDS = (True, 1, "1", "true", "True")


class _Inbox(APIView):
    policy = CUSTOMER_ONLY
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "storefront"


def _language(request) -> str:
    return language_of(value(request, "language_code", "en"))


def _notification_id(request, language: str) -> tuple[int | None, Response | None]:
    raw = body(request).get("notification_id")
    if raw in (None, ""):
        return None, fail(required("notification id", language))
    number = ascii_int(raw)
    return (number, None) if number else (None, fail(say("Notification not found", language)))


class NotificationListView(_Inbox):
    """GET notification/list?limit=&page=&sortby= (also get-notifications, the name the storefront calls).

    `data` keeps Laravel's rows; `records` is the same page in the bell's shape. `unread_count` counts what this list
    can show: the same language and the same window."""

    def get(self, request):
        per_page = positive_int(value(request, "limit"), 10, 100)
        page = positive_int(value(request, "page"), 1, 100_000)
        lang = language_id(request)
        since = reads.since(reads.window_of(value(request, "sortby")))
        rows, records, total = reads.inbox(
            request.user, language_id=lang, since=since, per_page=per_page, offset=(page - 1) * per_page
        )
        return Response(
            {
                "status": True,
                "paginate": {"total_records": total, "current_page_records": len(rows)},
                "unread_count": reads.unread_count(request.user, lang, since),
                "data": rows,
                "records": records,
                "code": 200,
            }
        )


class NotificationMarkReadView(_Inbox):
    """POST notification/mark-read {notification_id}: that one is read (its other language copy too)."""

    def post(self, request):
        language = _language(request)
        notification_id, refused = _notification_id(request, language)
        if refused:
            return refused
        try:
            service.mark_read(request.user, notification_id)
        except service.InboxError as error:
            return fail(say(str(error), language))
        return ok(say("Notification marked as read", language))


class NotificationMarkAllReadView(_Inbox):
    """POST notification/mark-all-read: every notification of the shopper is read."""

    def post(self, request):
        service.mark_all_read(request.user)
        return ok(say("Notifications updated Successfully", _language(request)))


class NotificationUpdateView(_Inbox):
    """POST notification/update {is_deleted: true, notification_id} deletes one; {is_deleted: false} marks all read."""

    def post(self, request):
        data, language = body(request), _language(request)
        if data.get("is_deleted") in (None, ""):
            return fail(required("is deleted", language))
        if data.get("is_deleted") in TRUE_WORDS:
            notification_id, refused = _notification_id(request, language)
            if refused:
                return refused
            try:
                service.delete(request.user, notification_id)
            except service.InboxError as error:
                return fail(say(str(error), language))
            return Response(
                {"status": True, "message": say("Notification deleted Successfully", language), "code": 200}
            )
        service.mark_all_read(request.user)
        return Response({"status": True, "message": say("Notifications updated Successfully", language), "code": 200})


class NotificationSocketTicketView(_Inbox):
    """POST notification/socket-ticket: a one-time ticket the storefront shows to ws/notifications/ (see tickets.py).
    The ticket remembers the inbox language (`language_code`), so pushed notifications carry the ids the list shows."""

    throttle_scope = "shopper-socket"  # 20 a minute: a page asks once per connection

    def post(self, request):
        ticket = tickets.issue_ticket(request.auth, language_id(request))
        response = ok(ticket=ticket, expires_in=tickets.TICKET_SECONDS)
        response["Cache-Control"] = "no-store"  # a ticket is never kept by a browser or a proxy
        return response

"""Notification Management endpoints of the panel (admin, vendor, staff). The rules are in broadcast_services; who sees
what is in broadcast_selectors. Permissions: the role module "Notification Management" (VIEW, ADD, DELETE); the admin
holds every action, a sub admin, vendor or staff member what their role ticks. The customer picker is the platform's
(admin, sub admin with ADD) alone: vendors and staff only ever send to followers."""

from rest_framework.exceptions import PermissionDenied
from rest_framework.views import APIView

from apps.authn.policy import requires
from apps.common.api import fail, language_id_from, ok
from apps.common.storefront import body, positive_int

from . import broadcast_selectors as reads
from . import broadcast_services as service

MODULE = "Notification Management"


def _page(request, *, default: int, maximum: int) -> tuple[int, int]:
    q = request.query_params
    return positive_int(q.get("page"), 1, 100_000), positive_int(q.get("limit"), default, maximum)


class BroadcastListView(APIView):
    """GET notification/broadcast/list?page=&limit=: the broadcasts sent from the stores the caller can see."""

    policy = requires(MODULE, "VIEW")

    def get(self, request):
        page, per_page = _page(request, default=10, maximum=100)
        records, total = reads.broadcast_list(
            request.user, language_id=language_id_from(request), per_page=per_page, offset=(page - 1) * per_page
        )
        return ok(paginate={"total_records": total, "current_page_records": len(records)}, records=records)


class BroadcastSendView(APIView):
    """POST notification/broadcast/send {title, message, audience, store_id?, customer_ids?}"""

    policy = requires(MODULE, "ADD")

    def post(self, request):
        data = body(request)
        try:
            broadcast = service.send(
                request.user,
                title=data.get("title"),
                message=data.get("message"),
                audience=data.get("audience"),
                store_id=data.get("store_id"),
                customer_ids=data.get("customer_ids"),
            )
        except service.BroadcastError as error:
            return fail(str(error))
        return ok(
            "Notification sent successfully.", recipient_count=broadcast.recipient_count, broadcast_id=broadcast.pk
        )


class BroadcastDeleteView(APIView):
    """POST notification/broadcast/delete/<id>: withdraws it from the list and from every customer's inbox."""

    policy = requires(MODULE, "DELETE")

    def post(self, request, broadcast_id: int):
        try:
            service.delete(request.user, broadcast_id)
        except service.BroadcastError as error:
            return fail(str(error))
        return ok("Notification deleted successfully.")


class BroadcastStoresView(APIView):
    """GET notification/broadcast/stores: the stores the caller may send from, with their follower counts."""

    policy = requires(MODULE, "VIEW")

    def get(self, request):
        return ok(records=reads.store_records(request.user, language_id_from(request)))


class BroadcastCustomersView(APIView):
    """GET notification/broadcast/customers?q=&page=: the platform's customer picker (at least 2 characters, 20 a page).
    It exists only to choose whom to send to, hence ADD; a vendor or staff member is refused even with ADD."""

    policy = requires(MODULE, "ADD")

    def get(self, request):
        if not reads.is_platform(request.user):
            raise PermissionDenied()
        page, per_page = _page(request, default=reads.CUSTOMER_PAGE, maximum=reads.CUSTOMER_PAGE)
        records, total = reads.customer_search(
            " ".join(str(request.query_params.get("q", ""))[:100].split()), page=page, per_page=per_page
        )
        return ok(records=records, paginate={"total_records": total, "current_page_records": len(records)})

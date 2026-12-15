"""A one-time ticket to open the shopper's notification socket (the chat's design, see apps/chat/tickets.py).

The storefront asks `notification/socket-ticket` (signed in, through its proxy) and gets a random value, good for 30
seconds and for one use, that names the signed-in shopper, the token they signed in with and the language of their
inbox. The socket redeems it as its first message. The long-lived token never travels over the socket or in a URL.
"""

import secrets
from dataclasses import dataclass
from datetime import UTC, datetime

from django.core.cache import cache

from apps.authn.authentication import account_is_active
from apps.authn.models import AccessToken

TICKET_SECONDS = 30
_PREFIX = "shopper-ws-ticket:"  # not the chat's prefix: a chat ticket never opens this socket, nor the reverse


@dataclass(frozen=True)
class Redeemed:
    token: AccessToken
    language_id: int


def issue_ticket(token: AccessToken, language_id: int) -> str:
    ticket = secrets.token_urlsafe(32)
    cache.set(_PREFIX + ticket, {"jti": token.jti, "language_id": int(language_id)}, TICKET_SECONDS)
    return ticket


SIGNED_OUT = "signed_out"  # no such ticket, used, expired, or the session behind it ended: the socket closes 4401
FORBIDDEN = "forbidden"  # the person is not a customer, or is switched off or deleted: the socket closes 4403


def _check(jti) -> tuple[AccessToken | None, str | None]:
    """(the live token, None), or (None, SIGNED_OUT | FORBIDDEN)."""
    stored = AccessToken.objects.select_related("user").filter(jti=jti, revoked_at__isnull=True).first()
    if stored is None or stored.expires_at <= datetime.now(UTC):
        return None, SIGNED_OUT
    user = stored.user
    if user.is_deleted or user.user_type != "user" or not account_is_active(user):
        return None, FORBIDDEN
    return stored, None


def redeem_ticket(ticket) -> Redeemed | str:
    """What the ticket was issued for, or why not: SIGNED_OUT (unknown, used, expired, signed out) or FORBIDDEN."""
    if not isinstance(ticket, str) or not 20 <= len(ticket) <= 100:
        return SIGNED_OUT
    found = cache.get(_PREFIX + ticket)
    if not isinstance(found, dict) or not cache.delete(_PREFIX + ticket):  # whoever deletes it first wins: one use
        return SIGNED_OUT
    token, problem = _check(found.get("jti"))
    return Redeemed(token, found.get("language_id") or 1) if token else problem


def session_problem(jti: str) -> str | None:
    """Why the session behind an open socket may no longer receive news (SIGNED_OUT or FORBIDDEN), or None."""
    return _check(jti)[1]

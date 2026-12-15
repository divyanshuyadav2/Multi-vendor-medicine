"""The shopper's notification socket (ws/notifications/): sign in with a ticket, then receive new notifications.

It is the live chat socket (apps/chat/consumers.py) with a different sign-in and different news, so it inherits that
socket's limits unchanged: sign in within 10 seconds, frames of at most 2 KB, at most 60 frames a minute, dropped after
90 silent seconds (the page pings), and the session re-checked at least every 20 seconds while news arrives.

Protocol: the client sends {"type": "auth", "ticket": "..."}; the server answers {"type": "ready", "unread_count": n}
(the unread count of the default list window, in the ticket's language). {"type": "ping"} is answered {"type": "pong"}.
A new notification arrives as {"type": "notification", "event": "notification", ...record} (see live.py).

Close codes: 4401 when the ticket is missing, unknown, expired or used, when the first message is not `auth`, or when
the session is signed out later; 4403 when the person is not a customer or is switched off or deleted. The storefront
stops reconnecting on those two and reconnects with backoff on any other close."""

import time

from channels.db import database_sync_to_async

from apps.chat.consumers import CLOSE_NOT_SIGNED_IN, RECHECK_SECONDS, ChatConsumer

from . import inbox_selectors as reads
from .live import group_name
from .tickets import FORBIDDEN, Redeemed, redeem_ticket, session_problem

CLOSE_FORBIDDEN = 4403  # not a customer, or switched off: the storefront stops reconnecting (as for 4401)


def _unread(user, language_id: int) -> int:
    return reads.unread_count(user, language_id, reads.since(reads.DEFAULT_WINDOW))


class ShopperNotificationConsumer(ChatConsumer):
    language_id: int = 1

    @staticmethod
    def _close_code(problem: str) -> int:
        return CLOSE_FORBIDDEN if problem == FORBIDDEN else CLOSE_NOT_SIGNED_IN

    async def _still_allowed(self) -> bool:
        problem = await database_sync_to_async(session_problem)(self.jti)
        if problem is None:
            self.checked_at = time.monotonic()
            return True
        await self.close(code=self._close_code(problem))
        return False

    async def _sign_in(self, ticket):
        found = await database_sync_to_async(redeem_ticket)(ticket)
        if not isinstance(found, Redeemed):
            await self.close(code=self._close_code(found))
            return
        self.user_id, self.jti, self.language_id = found.token.user_id, found.token.jti, found.language_id
        self.checked_at = time.monotonic()
        await self.channel_layer.group_add(group_name(self.user_id), self.channel_name)
        count = await database_sync_to_async(_unread)(found.token.user, self.language_id)
        await self.send_json({"type": "ready", "unread_count": count})

    async def shopper_notification(self, message):
        if time.monotonic() - self.checked_at > RECHECK_SECONDS and not await self._still_allowed():
            return  # signed out or switched off since: nothing more is sent
        records = message.get("records") or {}
        record = records.get(str(self.language_id)) or records.get("1") or next(iter(records.values()), None)
        if record:
            await self.send_json({"type": "notification", "event": "notification", **record})

    async def chat_event(self, message):
        return  # chat news never goes to a shopper

    async def disconnect(self, code):
        if self._guard:
            self._guard.cancel()
        if self.user_id is not None:
            await self.channel_layer.group_discard(group_name(self.user_id), self.channel_name)

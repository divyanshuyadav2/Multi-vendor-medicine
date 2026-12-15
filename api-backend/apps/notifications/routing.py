from channels.routing import URLRouter
from channels.security.websocket import OriginValidator
from django.conf import settings
from django.urls import path

from .consumers import ShopperNotificationConsumer

PREFIX = "/ws/notifications/"
websocket_urlpatterns = [path("ws/notifications/", ShopperNotificationConsumer.as_asgi())]


def socket_application():
    """The shopper socket behind its own origin list (the storefront's hosts, SHOPPER_WS_ALLOWED_ORIGINS): the admin's
    chat list does not open it, and this list does not open the chat. Sign-in is the ticket; the origin is a second
    fence. Read when called, so a test can change it."""
    return OriginValidator(URLRouter(websocket_urlpatterns), settings.SHOPPER_WS_ALLOWED_ORIGINS)

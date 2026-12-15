import os

from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.prod")
django_application = get_asgi_application()  # (must run before anything imports models)


def websocket_application():
    """Both sockets on one ASGI server, each behind its own origin list: ws/notifications/ (the storefront's shoppers)
    and ws/chat/ (the admin). The path picks the socket before any origin check."""
    from apps.chat.routing import socket_application as chat
    from apps.notifications.routing import PREFIX
    from apps.notifications.routing import socket_application as shopper

    chat_app, shopper_app = chat(), shopper()

    async def route(scope, receive, send):
        target = shopper_app if scope.get("path", "").startswith(PREFIX) else chat_app
        return await target(scope, receive, send)

    return route


try:
    from channels.routing import ProtocolTypeRouter

    application = ProtocolTypeRouter({"http": django_application, "websocket": websocket_application()})
except ImportError:  # the live packages are not installed: plain HTTP only, the chat and the notifications poll
    application = django_application

from django.urls import path

from . import broadcast_views, inbox_views

urlpatterns = [
    # the shopper's own inbox (storefront)
    path("notification/list", inbox_views.NotificationListView.as_view()),
    path("get-notifications", inbox_views.NotificationListView.as_view()),
    path("notification/update", inbox_views.NotificationUpdateView.as_view()),
    path("notification/mark-read", inbox_views.NotificationMarkReadView.as_view()),
    path("notification/mark-all-read", inbox_views.NotificationMarkAllReadView.as_view()),
    path("notification/socket-ticket", inbox_views.NotificationSocketTicketView.as_view()),
    # Notification Management (panel)
    path("notification/broadcast/list", broadcast_views.BroadcastListView.as_view()),
    path("notification/broadcast/send", broadcast_views.BroadcastSendView.as_view()),
    path("notification/broadcast/delete/<int:broadcast_id>", broadcast_views.BroadcastDeleteView.as_view()),
    path("notification/broadcast/stores", broadcast_views.BroadcastStoresView.as_view()),
    path("notification/broadcast/customers", broadcast_views.BroadcastCustomersView.as_view()),
]

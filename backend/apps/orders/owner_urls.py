from django.urls import path

from .views import (
    OwnerOrderAcceptView,
    OwnerOrderCollectView,
    OwnerOrderDetailView,
    OwnerOrderListView,
    OwnerOrderReadyView,
    OwnerOrderRejectView,
)

urlpatterns = [
    path("orders/", OwnerOrderListView.as_view(), name="owner-order-list"),
    path("orders/<int:pk>/", OwnerOrderDetailView.as_view(), name="owner-order-detail"),
    path("orders/<int:pk>/accept/", OwnerOrderAcceptView.as_view(), name="owner-order-accept"),
    path("orders/<int:pk>/reject/", OwnerOrderRejectView.as_view(), name="owner-order-reject"),
    path("orders/<int:pk>/ready/", OwnerOrderReadyView.as_view(), name="owner-order-ready"),
    path("orders/<int:pk>/collect/", OwnerOrderCollectView.as_view(), name="owner-order-collect"),
]

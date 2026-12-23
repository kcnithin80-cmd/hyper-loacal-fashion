from django.urls import path

from .views import (
    CustomerCheckoutView,
    CustomerOrderCancelView,
    CustomerOrderDetailView,
    CustomerOrderListView,
    CustomerReserveView,
)

urlpatterns = [
    path("", CustomerOrderListView.as_view(), name="customer-order-list"),
    path("checkout/", CustomerCheckoutView.as_view(), name="customer-order-checkout"),
    path("reserve/", CustomerReserveView.as_view(), name="customer-order-reserve"),
    path("<int:pk>/", CustomerOrderDetailView.as_view(), name="customer-order-detail"),
    path("<int:pk>/cancel/", CustomerOrderCancelView.as_view(), name="customer-order-cancel"),
]

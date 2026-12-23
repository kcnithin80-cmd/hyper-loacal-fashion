from django.urls import path

from .views import OwnerDashboardView, OwnerShopView

urlpatterns = [
    path("shop/", OwnerShopView.as_view(), name="owner-shop"),
    path("dashboard/", OwnerDashboardView.as_view(), name="owner-dashboard"),
]

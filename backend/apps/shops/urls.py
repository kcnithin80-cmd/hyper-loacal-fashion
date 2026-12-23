from django.urls import path

from .views import VerifiedShopDetailView, VerifiedShopListView

urlpatterns = [
    path("shops/", VerifiedShopListView.as_view(), name="shop-list"),
    path("shops/<int:pk>/", VerifiedShopDetailView.as_view(), name="shop-detail"),
]

from django.urls import path

from .views import (
    OwnerProductDetailView,
    OwnerProductImageDeleteView,
    OwnerProductImageUploadView,
    OwnerProductListCreateView,
    OwnerProductVariantListCreateView,
    OwnerStockListView,
    OwnerVariantDetailView,
)

urlpatterns = [
    path("products/", OwnerProductListCreateView.as_view(), name="owner-product-list"),
    path("products/<int:pk>/", OwnerProductDetailView.as_view(), name="owner-product-detail"),
    path("products/<int:pk>/images/", OwnerProductImageUploadView.as_view(), name="owner-product-images"),
    path(
        "products/<int:pk>/images/<int:image_id>/",
        OwnerProductImageDeleteView.as_view(),
        name="owner-product-image-delete",
    ),
    path(
        "products/<int:pk>/variants/",
        OwnerProductVariantListCreateView.as_view(),
        name="owner-product-variants",
    ),
    path("variants/<int:pk>/", OwnerVariantDetailView.as_view(), name="owner-variant-detail"),
    path("stock/", OwnerStockListView.as_view(), name="owner-stock"),
]

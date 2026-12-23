from django.urls import path

from .views import CategoryListView, PublicProductDetailView, PublicProductListView

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("products/", PublicProductListView.as_view(), name="product-list"),
    path("products/<int:pk>/", PublicProductDetailView.as_view(), name="product-detail"),
]

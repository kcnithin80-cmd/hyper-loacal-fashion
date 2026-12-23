from django.contrib.gis.db.models.functions import Distance
from django.contrib.gis.measure import D
from django.db.models import F, Prefetch
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import HasOwnedShop
from apps.shops.views import parse_geo_params

from .filters import ProductFilter
from .models import Category, Product, ProductImage, ProductVariant
from .serializers import (
    CategorySerializer,
    OwnerProductSerializer,
    ProductDetailSerializer,
    ProductImageSerializer,
    ProductListSerializer,
    ProductVariantSerializer,
    StockInventorySerializer,
)


class CategoryListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        return (
            Category.objects.filter(is_active=True, parent__isnull=True)
            .prefetch_related(
                Prefetch(
                    "children",
                    queryset=Category.objects.filter(is_active=True).order_by("sort_order", "name"),
                    to_attr="prefetched_children",
                )
            )
            .order_by("sort_order", "name")
        )


class PublicProductListView(generics.ListAPIView):
    """Lists active products ONLY from verified, active shops."""

    permission_classes = [AllowAny]
    serializer_class = ProductListSerializer
    filterset_class = ProductFilter

    def get_queryset(self):
        qs = (
            Product.objects.filter(
                is_active=True,
                shop__is_verified=True,
                shop__is_active=True,
            )
            .select_related("shop", "category")
            .prefetch_related("images", "variants")
        )

        user_point, radius_km = parse_geo_params(self.request)
        if user_point:
            qs = qs.annotate(distance=Distance("shop__location", user_point)).filter(
                shop__location__distance_lte=(user_point, D(km=radius_km))
            )

        ordering = self.request.query_params.get("ordering", "-created_at")
        if ordering == "price":
            qs = qs.order_by("base_price", "-created_at")
        elif ordering == "-price":
            qs = qs.order_by("-base_price", "-created_at")
        elif ordering == "distance" and user_point:
            qs = qs.order_by("distance", "-created_at")
        else:
            qs = qs.order_by("-created_at")
        return qs


class PublicProductDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = ProductDetailSerializer

    def get_queryset(self):
        qs = (
            Product.objects.filter(
                is_active=True,
                shop__is_verified=True,
                shop__is_active=True,
            )
            .select_related("shop", "category")
            .prefetch_related("images", "variants")
        )
        user_point, _ = parse_geo_params(self.request)
        if user_point:
            qs = qs.annotate(distance=Distance("shop__location", user_point))
        return qs


# ---------------- Shop Owner Catalog Management ----------------


class OwnerProductListCreateView(generics.ListCreateAPIView):
    permission_classes = [HasOwnedShop]
    serializer_class = OwnerProductSerializer
    search_fields = ["name", "description"]

    def get_queryset(self):
        return (
            Product.objects.filter(shop=self.request.user.shop)
            .select_related("category")
            .prefetch_related("images", "variants")
            .order_by("-created_at")
        )

    def perform_create(self, serializer):
        serializer.save(shop=self.request.user.shop)


class OwnerProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [HasOwnedShop]
    serializer_class = OwnerProductSerializer

    def get_queryset(self):
        return (
            Product.objects.filter(shop=self.request.user.shop)
            .select_related("category")
            .prefetch_related("images", "variants")
        )

    def perform_destroy(self, instance):
        # Soft-archive to preserve historical order integrity
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])


class OwnerProductImageUploadView(APIView):
    permission_classes = [HasOwnedShop]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        product = get_object_or_404(Product, pk=pk, shop=request.user.shop)
        serializer = ProductImageSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        is_primary = serializer.validated_data.get("is_primary", False)
        if is_primary:
            product.images.update(is_primary=False)
        elif not product.images.exists():
            is_primary = True
        img = serializer.save(product=product, is_primary=is_primary)
        return Response(
            ProductImageSerializer(img, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class OwnerProductImageDeleteView(APIView):
    permission_classes = [HasOwnedShop]

    def delete(self, request, pk, image_id):
        image = get_object_or_404(ProductImage, pk=image_id, product_id=pk, product__shop=request.user.shop)
        was_primary = image.is_primary
        product = image.product
        image.delete()
        if was_primary:
            next_img = product.images.first()
            if next_img:
                next_img.is_primary = True
                next_img.save(update_fields=["is_primary"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class OwnerProductVariantListCreateView(generics.ListCreateAPIView):
    permission_classes = [HasOwnedShop]
    serializer_class = ProductVariantSerializer
    pagination_class = None

    def get_product(self):
        return get_object_or_404(Product, pk=self.kwargs["pk"], shop=self.request.user.shop)

    def get_queryset(self):
        return ProductVariant.objects.filter(product=self.get_product())

    def perform_create(self, serializer):
        product = self.get_product()
        size = serializer.validated_data["size"]
        colour = serializer.validated_data["colour"]
        if ProductVariant.objects.filter(product=product, size__iexact=size, colour__iexact=colour).exists():
            raise ValidationError(f"A variant with size '{size}' and colour '{colour}' already exists.")
        serializer.save(product=product)


class OwnerVariantDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [HasOwnedShop]
    serializer_class = ProductVariantSerializer
    parser_classes = [JSONParser]

    def get_queryset(self):
        return ProductVariant.objects.filter(product__shop=self.request.user.shop)

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])


class OwnerStockListView(generics.ListAPIView):
    """Flat stock table across all products for the dashboard Stock tab."""

    permission_classes = [HasOwnedShop]
    serializer_class = StockInventorySerializer

    def get_queryset(self):
        shop = self.request.user.shop
        qs = (
            ProductVariant.objects.filter(product__shop=shop, product__is_active=True)
            .select_related("product", "product__category", "product__shop")
            .order_by("stock_qty", "product__name", "size")
        )
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(product__name__icontains=search)
        if self.request.query_params.get("low_stock", "").lower() in ("true", "1"):
            qs = qs.filter(is_active=True, stock_qty__lte=F("product__shop__low_stock_threshold"))
        return qs

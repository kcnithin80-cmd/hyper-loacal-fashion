from django.conf import settings
from django.contrib.gis.db.models.functions import Distance
from django.contrib.gis.geos import Point
from django.contrib.gis.measure import D
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import ProductVariant
from apps.core.permissions import HasOwnedShop, IsShopOwner
from apps.orders.models import Order
from apps.orders.serializers import OwnerOrderSummarySerializer

from .models import Shop
from .serializers import ShopOwnerSerializer, ShopPublicSerializer


def parse_geo_params(request):
    """Parse optional lat, lng, radius_km query params safely."""
    lat_raw = request.query_params.get("lat")
    lng_raw = request.query_params.get("lng")
    if lat_raw is None and lng_raw is None:
        return None, None
    if lat_raw is None or lng_raw is None:
        raise ValidationError("Provide both 'lat' and 'lng' query parameters together.")
    try:
        lat = float(lat_raw)
        lng = float(lng_raw)
    except ValueError as exc:
        raise ValidationError("'lat' and 'lng' must be valid numbers.") from exc
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
        raise ValidationError("'lat' must be between -90..90 and 'lng' between -180..180.")

    radius_raw = request.query_params.get("radius_km")
    if radius_raw is not None:
        try:
            radius_km = float(radius_raw)
        except ValueError as exc:
            raise ValidationError("'radius_km' must be a valid number.") from exc
        if radius_km <= 0 or radius_km > 200:
            raise ValidationError("'radius_km' must be between 0 and 200.")
    else:
        radius_km = settings.DEFAULT_SEARCH_RADIUS_KM

    return Point(lng, lat, srid=4326), radius_km


class VerifiedShopListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = ShopPublicSerializer
    search_fields = ["name", "landmark", "address", "description"]

    def get_queryset(self):
        qs = Shop.objects.filter(is_verified=True, is_active=True)
        user_point, radius_km = parse_geo_params(self.request)
        if user_point:
            qs = qs.annotate(distance=Distance("location", user_point)).filter(
                location__distance_lte=(user_point, D(km=radius_km))
            )
            ordering = self.request.query_params.get("ordering", "distance")
            if ordering == "name":
                qs = qs.order_by("name")
            else:
                qs = qs.order_by("distance", "name")
        else:
            qs = qs.order_by("name")
        return qs


class VerifiedShopDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = ShopPublicSerializer

    def get_queryset(self):
        qs = Shop.objects.filter(is_verified=True, is_active=True)
        user_point, _ = parse_geo_params(self.request)
        if user_point:
            qs = qs.annotate(distance=Distance("location", user_point))
        return qs


class OwnerShopView(APIView):
    permission_classes = [IsShopOwner]

    def get(self, request):
        shop = get_object_or_404(Shop, owner=request.user)
        return Response(ShopOwnerSerializer(shop, context={"request": request}).data)

    def post(self, request):
        if Shop.objects.filter(owner=request.user).exists():
            return Response(
                {"success": False, "message": "You already have a shop registered."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = ShopOwnerSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        shop = serializer.save(owner=request.user)
        return Response(
            ShopOwnerSerializer(shop, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request):
        shop = get_object_or_404(Shop, owner=request.user)
        serializer = ShopOwnerSerializer(shop, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ShopOwnerSerializer(shop, context={"request": request}).data)


class OwnerDashboardView(APIView):
    """Returns KPI cards + recent orders for the shop owner dashboard Overview tab."""

    permission_classes = [HasOwnedShop]

    def get(self, request):
        shop = request.user.shop
        today_start = timezone.localdate()

        orders_today = Order.objects.filter(
            shop=shop,
            created_at__date=today_start,
        ).count()

        ready_for_pickup = Order.objects.filter(
            shop=shop,
            status=Order.Status.READY,
        ).count()

        new_orders = Order.objects.filter(
            shop=shop,
            status=Order.Status.NEW,
        ).count()

        low_stock_items = ProductVariant.objects.filter(
            product__shop=shop,
            product__is_active=True,
            is_active=True,
            stock_qty__lte=shop.low_stock_threshold,
        ).count()

        recent_orders = (
            Order.objects.filter(shop=shop)
            .select_related("customer")
            .prefetch_related("items")
            .order_by("-created_at")[:8]
        )

        return Response(
            {
                "shop": {
                    "id": shop.id,
                    "name": shop.name,
                    "is_verified": shop.is_verified,
                    "is_active": shop.is_active,
                    "low_stock_threshold": shop.low_stock_threshold,
                },
                "kpis": {
                    "orders_today": orders_today,
                    "new_orders": new_orders,
                    "ready_for_pickup": ready_for_pickup,
                    "low_stock_items": low_stock_items,
                },
                "recent_orders": OwnerOrderSummarySerializer(recent_orders, many=True).data,
            }
        )

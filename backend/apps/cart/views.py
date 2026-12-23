from collections import defaultdict
from decimal import Decimal

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsCustomer

from .models import CartItem
from .serializers import CartItemReadSerializer, CartItemWriteSerializer


def build_cart_payload(customer, request):
    items = (
        CartItem.objects.filter(customer=customer)
        .select_related("variant", "variant__product", "variant__product__shop")
        .prefetch_related("variant__product__images")
        .order_by("variant__product__shop__name", "-updated_at")
    )

    groups_map = defaultdict(list)
    grand_total = Decimal("0.00")
    total_items = 0

    for item in items:
        shop = item.variant.product.shop
        groups_map[shop].append(item)
        grand_total += item.variant.effective_price * item.quantity
        total_items += item.quantity

    groups = []
    for shop, shop_items in groups_map.items():
        subtotal = sum(i.variant.effective_price * i.quantity for i in shop_items)
        groups.append(
            {
                "shop_id": shop.id,
                "shop_name": shop.name,
                "shop_address": shop.address,
                "is_available": shop.is_verified and shop.is_active,
                "subtotal": f"{subtotal:.2f}",
                "items": CartItemReadSerializer(shop_items, many=True, context={"request": request}).data,
            }
        )

    return {
        "total_items": total_items,
        "grand_total": f"{grand_total:.2f}",
        "groups": groups,
    }


class CartView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request):
        return Response(build_cart_payload(request.user, request))


class CartItemCreateView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request):
        serializer = CartItemWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        variant = serializer.validated_data["variant"]
        qty = serializer.validated_data["quantity"]

        existing = CartItem.objects.filter(customer=request.user, variant=variant).first()
        if existing:
            new_qty = existing.quantity + qty
            if variant.stock_qty < new_qty:
                return Response(
                    {
                        "success": False,
                        "message": f"Only {variant.stock_qty} unit(s) available (you already have {existing.quantity} in your bag).",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            existing.quantity = new_qty
            existing.save(update_fields=["quantity", "updated_at"])
        else:
            CartItem.objects.create(customer=request.user, variant=variant, quantity=qty)

        return Response(build_cart_payload(request.user, request), status=status.HTTP_201_CREATED)


class CartItemDetailView(APIView):
    permission_classes = [IsCustomer]

    def patch(self, request, pk):
        item = get_object_or_404(CartItem, pk=pk, customer=request.user)
        serializer = CartItemWriteSerializer(item, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(build_cart_payload(request.user, request))

    def delete(self, request, pk):
        item = get_object_or_404(CartItem, pk=pk, customer=request.user)
        item.delete()
        return Response(build_cart_payload(request.user, request))

from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import HasOwnedShop, IsCustomer

from .models import Order
from .serializers import (
    CheckoutSerializer,
    OrderActionNoteSerializer,
    OrderCollectSerializer,
    OrderSerializer,
    ReserveItemSerializer,
)
from .services import checkout_cart, reserve_single_item, transition_order_status


def _order_queryset():
    return Order.objects.select_related("shop", "customer").prefetch_related("items", "status_logs__changed_by")


# ---------------- Customer Order Views ----------------


class CustomerCheckoutView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        orders = checkout_cart(request.user, customer_note=serializer.validated_data.get("customer_note", ""))
        ids = [o.id for o in orders]
        hydrated = _order_queryset().filter(id__in=ids).order_by("id")
        return Response(
            {
                "count": len(ids),
                "orders": OrderSerializer(hydrated, many=True).data,
            },
            status=status.HTTP_201_CREATED,
        )


class CustomerReserveView(APIView):
    """Direct single-item 'Reserve for pickup' endpoint."""

    permission_classes = [IsCustomer]

    def post(self, request):
        serializer = ReserveItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = reserve_single_item(
            customer=request.user,
            variant_id=serializer.validated_data["variant_id"],
            quantity=serializer.validated_data["quantity"],
            customer_note=serializer.validated_data.get("customer_note", ""),
        )
        hydrated = _order_queryset().get(pk=order.pk)
        return Response(OrderSerializer(hydrated).data, status=status.HTTP_201_CREATED)


class CustomerOrderListView(generics.ListAPIView):
    permission_classes = [IsCustomer]
    serializer_class = OrderSerializer

    def get_queryset(self):
        qs = _order_queryset().filter(customer=self.request.user)
        status_param = self.request.query_params.get("status", "").strip().upper()
        if status_param:
            qs = qs.filter(status=status_param)
        return qs


class CustomerOrderDetailView(generics.RetrieveAPIView):
    permission_classes = [IsCustomer]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return _order_queryset().filter(customer=self.request.user)


class CustomerOrderCancelView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk, customer=request.user)
        serializer = OrderActionNoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        note = serializer.validated_data.get("note", "") or "Cancelled by customer."
        updated = transition_order_status(order.id, Order.Status.CANCELLED, actor=request.user, note=note)
        return Response(OrderSerializer(_order_queryset().get(pk=updated.pk)).data)


# ---------------- Shop Owner Order Views ----------------


class OwnerOrderListView(generics.ListAPIView):
    permission_classes = [HasOwnedShop]
    serializer_class = OrderSerializer

    def get_queryset(self):
        qs = _order_queryset().filter(shop=self.request.user.shop)
        status_param = self.request.query_params.get("status", "").strip().upper()
        if status_param:
            qs = qs.filter(status=status_param)
        search = self.request.query_params.get("search", "").strip()
        if search:
            num_term = search.lstrip("#")
            filters = Q(customer__full_name__icontains=search) | Q(items__product_name__icontains=search)
            if num_term.isdigit():
                filters |= Q(order_number=int(num_term))
            qs = qs.filter(filters).distinct()
        return qs


class OwnerOrderDetailView(generics.RetrieveAPIView):
    permission_classes = [HasOwnedShop]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return _order_queryset().filter(shop=self.request.user.shop)


class OwnerOrderAcceptView(APIView):
    permission_classes = [HasOwnedShop]

    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk, shop=request.user.shop)
        serializer = OrderActionNoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        note = serializer.validated_data.get("note", "") or "Accepted by shop; packing started."
        updated = transition_order_status(order.id, Order.Status.PACKING, actor=request.user, note=note)
        return Response(OrderSerializer(_order_queryset().get(pk=updated.pk)).data)


class OwnerOrderRejectView(APIView):
    permission_classes = [HasOwnedShop]

    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk, shop=request.user.shop)
        serializer = OrderActionNoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        note = serializer.validated_data.get("note", "") or "Rejected by shop."
        updated = transition_order_status(order.id, Order.Status.REJECTED, actor=request.user, note=note)
        return Response(OrderSerializer(_order_queryset().get(pk=updated.pk)).data)


class OwnerOrderReadyView(APIView):
    permission_classes = [HasOwnedShop]

    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk, shop=request.user.shop)
        serializer = OrderActionNoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        note = serializer.validated_data.get("note", "") or "Order is ready for pickup."
        updated = transition_order_status(order.id, Order.Status.READY, actor=request.user, note=note)
        return Response(OrderSerializer(_order_queryset().get(pk=updated.pk)).data)


class OwnerOrderCollectView(APIView):
    permission_classes = [HasOwnedShop]

    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk, shop=request.user.shop)
        serializer = OrderCollectSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        note = serializer.validated_data.get("note", "") or "Picked up and paid in store."
        pickup_code = serializer.validated_data.get("pickup_code")
        updated = transition_order_status(
            order.id,
            Order.Status.COLLECTED,
            actor=request.user,
            note=note,
            pickup_code=pickup_code,
        )
        return Response(OrderSerializer(_order_queryset().get(pk=updated.pk)).data)

from rest_framework import serializers

from .models import Order, OrderItem, OrderStatusLog


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id",
            "variant",
            "product_name",
            "size",
            "colour",
            "unit_price",
            "quantity",
            "line_total",
        ]


class OrderStatusLogSerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(source="changed_by.full_name", read_only=True, default="")

    class Meta:
        model = OrderStatusLog
        fields = ["id", "from_status", "to_status", "changed_by_name", "note", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    shop_name = serializers.CharField(source="shop.name", read_only=True)
    shop_address = serializers.CharField(source="shop.address", read_only=True)
    shop_phone = serializers.CharField(source="shop.phone", read_only=True)
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)
    customer_phone = serializers.CharField(source="customer.phone", read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)
    status_logs = OrderStatusLogSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "checkout_group_id",
            "status",
            "status_display",
            "total_amount",
            "pickup_code",
            "customer_note",
            "rejection_reason",
            "shop",
            "shop_name",
            "shop_address",
            "shop_phone",
            "customer",
            "customer_name",
            "customer_phone",
            "items",
            "status_logs",
            "created_at",
            "updated_at",
        ]


class OwnerOrderSummarySerializer(serializers.ModelSerializer):
    """Lightweight order serializer matching the dashboard recent orders table."""

    status_display = serializers.CharField(source="get_status_display", read_only=True)
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)
    summary = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "summary",
            "customer_name",
            "total_amount",
            "status",
            "status_display",
            "created_at",
        ]

    def get_summary(self, obj) -> str:
        items = list(obj.items.all())
        if not items:
            return ""
        first = f"{items[0].product_name} · {items[0].size}"
        if len(items) == 1:
            return first
        return f"{first} (+{len(items) - 1} more)"


class CheckoutSerializer(serializers.Serializer):
    customer_note = serializers.CharField(required=False, allow_blank=True, max_length=500, default="")


class ReserveItemSerializer(serializers.Serializer):
    variant_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=20, default=1)
    customer_note = serializers.CharField(required=False, allow_blank=True, max_length=500, default="")


class OrderActionNoteSerializer(serializers.Serializer):
    note = serializers.CharField(required=False, allow_blank=True, max_length=500, default="")


class OrderCollectSerializer(serializers.Serializer):
    pickup_code = serializers.CharField(required=False, allow_blank=True, max_length=6)
    note = serializers.CharField(required=False, allow_blank=True, max_length=500, default="")

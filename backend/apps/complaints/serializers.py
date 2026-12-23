from rest_framework import serializers

from apps.orders.models import Order
from apps.shops.models import Shop

from .models import Complaint


class ComplaintSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    shop_name = serializers.CharField(source="shop.name", read_only=True, default="")
    order_number = serializers.IntegerField(source="order.order_number", read_only=True, default=None)

    class Meta:
        model = Complaint
        fields = [
            "id",
            "order",
            "order_number",
            "shop",
            "shop_name",
            "subject",
            "description",
            "status",
            "status_display",
            "resolved_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "status", "status_display", "resolved_at", "created_at", "updated_at"]

    def validate_order(self, order):
        if order is None:
            return None
        request = self.context.get("request")
        if request and order.customer_id != request.user.id:
            raise serializers.ValidationError("You can only link a complaint to your own order.")
        return order

    def validate_shop(self, shop):
        if shop is None:
            return None
        if not Shop.objects.filter(pk=shop.pk, is_verified=True).exists():
            raise serializers.ValidationError("Selected shop not found.")
        return shop

    def validate(self, attrs):
        order = attrs.get("order")
        shop = attrs.get("shop")
        if order and shop and order.shop_id != shop.id:
            raise serializers.ValidationError("The selected shop does not match the linked order.")
        if order and not shop:
            attrs["shop"] = order.shop
        return attrs

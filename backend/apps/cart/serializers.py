from rest_framework import serializers

from apps.catalog.models import ProductVariant

from .models import CartItem


class CartItemWriteSerializer(serializers.ModelSerializer):
    variant_id = serializers.PrimaryKeyRelatedField(
        source="variant",
        queryset=ProductVariant.objects.select_related("product", "product__shop"),
    )

    class Meta:
        model = CartItem
        fields = ["id", "variant_id", "quantity"]
        read_only_fields = ["id"]

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("Quantity must be at least 1.")
        return value

    def validate(self, attrs):
        variant = attrs.get("variant") or (self.instance.variant if self.instance else None)
        quantity = attrs.get("quantity") or (self.instance.quantity if self.instance else 1)

        if not (variant.product.shop.is_verified and variant.product.shop.is_active):
            raise serializers.ValidationError("This shop is not currently available.")
        if not (variant.product.is_active and variant.is_active):
            raise serializers.ValidationError("This product option is no longer available.")
        if variant.stock_qty < quantity:
            raise serializers.ValidationError(
                f"Only {variant.stock_qty} unit(s) available for {variant.product.name} ({variant.size}, {variant.colour})."
            )
        return attrs


class CartItemReadSerializer(serializers.ModelSerializer):
    variant_id = serializers.IntegerField(source="variant.id", read_only=True)
    product_id = serializers.IntegerField(source="variant.product.id", read_only=True)
    product_name = serializers.CharField(source="variant.product.name", read_only=True)
    size = serializers.CharField(source="variant.size", read_only=True)
    colour = serializers.CharField(source="variant.colour", read_only=True)
    colour_hex = serializers.CharField(source="variant.colour_hex", read_only=True)
    unit_price = serializers.DecimalField(
        source="variant.effective_price", max_digits=10, decimal_places=2, read_only=True
    )
    available_stock = serializers.IntegerField(source="variant.stock_qty", read_only=True)
    line_total = serializers.SerializerMethodField()
    primary_image = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            "id",
            "variant_id",
            "product_id",
            "product_name",
            "size",
            "colour",
            "colour_hex",
            "unit_price",
            "quantity",
            "available_stock",
            "line_total",
            "primary_image",
        ]

    def get_line_total(self, obj) -> str:
        return f"{obj.variant.effective_price * obj.quantity:.2f}"

    def get_primary_image(self, obj):
        images = list(obj.variant.product.images.all())
        if not images:
            return None
        chosen = next((img for img in images if img.is_primary), images[0])
        request = self.context.get("request")
        return request.build_absolute_uri(chosen.image.url) if request else chosen.image.url

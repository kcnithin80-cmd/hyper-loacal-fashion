from decimal import Decimal

from rest_framework import serializers

from apps.core.validators import validate_hex_color

from .models import Category, Product, ProductImage, ProductVariant


class CategorySerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "parent", "sort_order", "children"]

    def get_children(self, obj):
        if hasattr(obj, "prefetched_children"):
            return CategorySerializer(obj.prefetched_children, many=True).data
        return []


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image", "alt_text", "sort_order", "is_primary", "created_at"]
        read_only_fields = ["id", "created_at"]


class ProductVariantSerializer(serializers.ModelSerializer):
    effective_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "sku",
            "size",
            "colour",
            "colour_hex",
            "price_override",
            "effective_price",
            "stock_qty",
            "is_active",
            "updated_at",
        ]
        read_only_fields = ["id", "effective_price", "updated_at"]

    def validate_colour_hex(self, value):
        return validate_hex_color(value)

    def validate_price_override(self, value):
        if value is not None and value <= Decimal("0.00"):
            raise serializers.ValidationError("Price override must be greater than zero.")
        return value

    def validate_size(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Size is required.")
        return cleaned

    def validate_colour(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Colour is required.")
        return cleaned


class StockInventorySerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    category_name = serializers.CharField(source="product.category.name", read_only=True)
    effective_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    is_low_stock = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "product_id",
            "product_name",
            "category_name",
            "sku",
            "size",
            "colour",
            "colour_hex",
            "effective_price",
            "stock_qty",
            "is_low_stock",
            "is_active",
            "updated_at",
        ]

    def get_is_low_stock(self, obj) -> bool:
        return obj.stock_qty <= obj.product.shop.low_stock_threshold


class ProductShopSummarySerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
    slug = serializers.CharField()
    address = serializers.CharField()
    landmark = serializers.CharField()
    phone = serializers.CharField()
    distance_km = serializers.SerializerMethodField()

    def get_distance_km(self, obj):
        distance = getattr(obj, "distance", None)
        if distance is None:
            return None
        return round(distance.km, 2)


class ProductListSerializer(serializers.ModelSerializer):
    shop_id = serializers.IntegerField(source="shop.id", read_only=True)
    shop_name = serializers.CharField(source="shop.name", read_only=True)
    distance_km = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True)
    primary_image = serializers.SerializerMethodField()
    available_sizes = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "base_price",
            "card_bg_hex",
            "category",
            "category_name",
            "shop_id",
            "shop_name",
            "distance_km",
            "primary_image",
            "available_sizes",
            "in_stock",
            "created_at",
        ]

    def get_distance_km(self, obj):
        distance = getattr(obj, "distance", None)
        if distance is None:
            return None
        return round(distance.km, 2)

    def get_primary_image(self, obj):
        images = list(obj.images.all())
        if not images:
            return None
        chosen = next((img for img in images if img.is_primary), images[0])
        request = self.context.get("request")
        return request.build_absolute_uri(chosen.image.url) if request else chosen.image.url

    def get_available_sizes(self, obj):
        sizes = []
        for variant in obj.variants.all():
            if variant.is_active and variant.stock_qty > 0 and variant.size not in sizes:
                sizes.append(variant.size)
        return sizes

    def get_in_stock(self, obj) -> bool:
        return any(v.is_active and v.stock_qty > 0 for v in obj.variants.all())


class ProductDetailSerializer(serializers.ModelSerializer):
    shop = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "base_price",
            "card_bg_hex",
            "category",
            "category_name",
            "shop",
            "images",
            "variants",
            "is_active",
            "created_at",
            "updated_at",
        ]

    def get_shop(self, obj):
        distance = getattr(obj, "distance", None)
        return {
            "id": obj.shop.id,
            "name": obj.shop.name,
            "slug": obj.shop.slug,
            "address": obj.shop.address,
            "landmark": obj.shop.landmark,
            "phone": obj.shop.phone,
            "opening_hours": obj.shop.opening_hours,
            "distance_km": round(distance.km, 2) if distance is not None else None,
        }

    def get_variants(self, obj):
        qs = [v for v in obj.variants.all() if v.is_active]
        return ProductVariantSerializer(qs, many=True).data


class OwnerProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    total_stock = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "base_price",
            "card_bg_hex",
            "category",
            "category_name",
            "is_active",
            "images",
            "variants",
            "total_stock",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "slug", "created_at", "updated_at"]

    def validate_base_price(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Base price must be greater than zero.")
        return value

    def validate_card_bg_hex(self, value):
        return validate_hex_color(value)

    def get_total_stock(self, obj) -> int:
        return sum(v.stock_qty for v in obj.variants.all() if v.is_active)

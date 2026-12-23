from django.contrib import admin

from .models import Category, Product, ProductImage, ProductVariant


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "parent", "slug", "sort_order", "is_active"]
    list_filter = ["is_active", "parent"]
    prepopulated_fields = {"slug": ("name",)}
    search_fields = ["name", "slug"]


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "shop", "category", "base_price", "is_active", "created_at"]
    list_filter = ["is_active", "category", "shop"]
    search_fields = ["name", "shop__name", "description"]
    readonly_fields = ["slug", "created_at", "updated_at"]
    inlines = [ProductImageInline, ProductVariantInline]


@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = ["product", "size", "colour", "stock_qty", "price_override", "is_active"]
    list_filter = ["is_active", "size", "colour"]
    search_fields = ["product__name", "sku", "colour"]

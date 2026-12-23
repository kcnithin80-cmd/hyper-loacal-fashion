from django.contrib import admin

from .models import Order, OrderItem, OrderStatusLog


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["product_name", "size", "colour", "unit_price", "quantity", "line_total"]
    can_delete = False


class OrderStatusLogInline(admin.TabularInline):
    model = OrderStatusLog
    extra = 0
    readonly_fields = ["from_status", "to_status", "changed_by", "note", "created_at"]
    can_delete = False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["order_number", "shop", "customer", "status", "total_amount", "created_at"]
    list_filter = ["status", "shop"]
    search_fields = ["order_number", "customer__email", "customer__full_name", "shop__name"]
    readonly_fields = ["order_number", "checkout_group_id", "pickup_code", "total_amount", "created_at", "updated_at"]
    inlines = [OrderItemInline, OrderStatusLogInline]

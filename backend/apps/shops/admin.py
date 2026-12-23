from django.contrib import admin
from django.contrib.gis.admin import GISModelAdmin
from django.utils import timezone

from .models import Shop


@admin.register(Shop)
class ShopAdmin(GISModelAdmin):
    list_display = ["name", "owner", "phone", "is_verified", "is_active", "low_stock_threshold", "verified_at"]
    list_filter = ["is_verified", "is_active"]
    search_fields = ["name", "owner__email", "address", "landmark", "phone"]
    readonly_fields = ["slug", "verified_at", "created_at", "updated_at"]
    actions = ["verify_shops", "unverify_shops"]

    @admin.action(description="Verify selected shops (make visible to customers)")
    def verify_shops(self, request, queryset):
        updated = queryset.update(is_verified=True, verified_at=timezone.now())
        self.message_user(request, f"{updated} shop(s) verified and now visible to customers.")

    @admin.action(description="Unverify selected shops (hide from customers)")
    def unverify_shops(self, request, queryset):
        updated = queryset.update(is_verified=False, verified_at=None)
        self.message_user(request, f"{updated} shop(s) unverified and hidden from customers.")

    def save_model(self, request, obj, form, change):
        if obj.is_verified and not obj.verified_at:
            obj.verified_at = timezone.now()
        elif not obj.is_verified:
            obj.verified_at = None
        super().save_model(request, obj, form, change)

from django.contrib import admin
from django.utils import timezone

from .models import Complaint


@admin.register(Complaint)
class ComplaintAdmin(admin.ModelAdmin):
    list_display = ["subject", "reporter", "shop", "order", "status", "created_at", "resolved_at"]
    list_filter = ["status", "shop"]
    search_fields = ["subject", "description", "reporter__email", "shop__name"]
    readonly_fields = ["reporter", "order", "shop", "subject", "description", "resolved_by", "resolved_at", "created_at", "updated_at"]
    actions = ["mark_in_review", "mark_resolved"]

    @admin.action(description="Mark selected complaints In Review")
    def mark_in_review(self, request, queryset):
        queryset.update(status=Complaint.Status.IN_REVIEW)

    @admin.action(description="Mark selected complaints Resolved")
    def mark_resolved(self, request, queryset):
        queryset.update(status=Complaint.Status.RESOLVED, resolved_by=request.user, resolved_at=timezone.now())

    def save_model(self, request, obj, form, change):
        if obj.status in (Complaint.Status.RESOLVED, Complaint.Status.DISMISSED) and not obj.resolved_at:
            obj.resolved_by = request.user
            obj.resolved_at = timezone.now()
        super().save_model(request, obj, form, change)

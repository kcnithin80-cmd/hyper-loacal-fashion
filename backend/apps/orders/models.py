import random
from decimal import Decimal

from django.conf import settings
from django.db import models
from django.db.models import CheckConstraint, Max, Q


def generate_pickup_code() -> str:
    return f"{random.SystemRandom().randint(0, 999999):06d}"


class Order(models.Model):
    class Status(models.TextChoices):
        NEW = "NEW", "New"
        PACKING = "PACKING", "Packing"
        READY = "READY", "Ready"
        COLLECTED = "COLLECTED", "Collected"
        REJECTED = "REJECTED", "Rejected"
        CANCELLED = "CANCELLED", "Cancelled"

    order_number = models.PositiveIntegerField(unique=True, null=True, blank=True, editable=False, db_index=True)
    checkout_group_id = models.UUIDField(null=True, blank=True, db_index=True)
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="orders",
    )
    shop = models.ForeignKey(
        "shops.Shop",
        on_delete=models.PROTECT,
        related_name="orders",
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NEW,
        db_index=True,
    )
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    pickup_code = models.CharField(max_length=6, default=generate_pickup_code)
    customer_note = models.TextField(blank=True)
    rejection_reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["shop", "status", "created_at"]),
            models.Index(fields=["customer", "created_at"]),
        ]

    def __str__(self):
        return f"#{self.order_number} — {self.shop.name} ({self.get_status_display()})"

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        if is_new and self.order_number is None:
            self.order_number = 1000 + self.pk
            Order.objects.filter(pk=self.pk).update(order_number=self.order_number)


class OrderItem(models.Model):
    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name="items",
    )
    variant = models.ForeignKey(
        "catalog.ProductVariant",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="order_items",
    )
    # Immutable snapshot at the moment of purchase
    product_name = models.CharField(max_length=180)
    size = models.CharField(max_length=20)
    colour = models.CharField(max_length=40)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField()
    line_total = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        constraints = [
            CheckConstraint(condition=Q(quantity__gt=0), name="order_item_quantity_gt_zero"),
        ]

    def __str__(self):
        return f"{self.product_name} · {self.size} · {self.colour} x{self.quantity}"


class OrderStatusLog(models.Model):
    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name="status_logs",
    )
    from_status = models.CharField(max_length=20, blank=True)
    to_status = models.CharField(max_length=20, choices=Order.Status.choices)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="order_status_changes",
    )
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"#{self.order.order_number}: {self.from_status or 'CREATED'} -> {self.to_status}"

import uuid
from collections import defaultdict
from decimal import Decimal

from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.cart.models import CartItem
from apps.catalog.models import ProductVariant
from apps.core.exceptions import ConflictError

from .models import Order, OrderItem, OrderStatusLog

ALLOWED_TRANSITIONS = {
    Order.Status.NEW: {Order.Status.PACKING, Order.Status.REJECTED, Order.Status.CANCELLED},
    Order.Status.PACKING: {Order.Status.READY},
    Order.Status.READY: {Order.Status.COLLECTED},
    Order.Status.COLLECTED: set(),
    Order.Status.REJECTED: set(),
    Order.Status.CANCELLED: set(),
}


def _create_orders_from_items(customer, requested_items: list[tuple[int, int]], customer_note: str = "") -> list[Order]:
    """
    Atomically lock target ProductVariant rows (ordered by id to avoid deadlocks),
    validate verified/active status and stock, decrement stock, and create one Order per shop.
    Raises ConflictError (HTTP 409) when stock is insufficient to prevent overselling.
    """
    if not requested_items:
        raise ValidationError("No items provided for ordering.")

    qty_by_variant: dict[int, int] = defaultdict(int)
    for variant_id, qty in requested_items:
        if qty <= 0:
            raise ValidationError("Quantity must be at least 1.")
        qty_by_variant[int(variant_id)] += int(qty)

    sorted_ids = sorted(qty_by_variant.keys())

    with transaction.atomic():
        locked_variants = list(
            ProductVariant.objects.select_for_update()
            .select_related("product", "product__shop")
            .filter(id__in=sorted_ids)
            .order_by("id")
        )

        if len(locked_variants) != len(sorted_ids):
            found = {v.id for v in locked_variants}
            missing = [vid for vid in sorted_ids if vid not in found]
            raise ValidationError(f"Selected item variant(s) not found: {missing}.")

        items_by_shop: dict[int, list[tuple[ProductVariant, int]]] = defaultdict(list)

        for variant in locked_variants:
            qty = qty_by_variant[variant.id]
            product = variant.product
            shop = product.shop

            if not (shop.is_verified and shop.is_active):
                raise ValidationError(f"Shop '{shop.name}' is currently unavailable.")
            if not (product.is_active and variant.is_active):
                raise ValidationError(f"'{product.name}' ({variant.size}, {variant.colour}) is no longer available.")
            if variant.stock_qty < qty:
                raise ConflictError(
                    f"Only {variant.stock_qty} left for '{product.name}' ({variant.size}, {variant.colour})."
                )

            items_by_shop[shop.id].append((variant, qty))

        # All validations passed — decrement stock & create one Order per shop
        checkout_group_id = uuid.uuid4() if len(items_by_shop) > 1 else None
        created_orders: list[Order] = []

        for shop_items in items_by_shop.values():
            shop = shop_items[0][0].product.shop
            order = Order.objects.create(
                customer=customer,
                shop=shop,
                checkout_group_id=checkout_group_id,
                status=Order.Status.NEW,
                customer_note=customer_note.strip(),
            )
            total = Decimal("0.00")

            for variant, qty in shop_items:
                variant.stock_qty -= qty
                variant.save(update_fields=["stock_qty", "updated_at"])

                unit_price = variant.effective_price
                line_total = unit_price * qty
                total += line_total

                OrderItem.objects.create(
                    order=order,
                    variant=variant,
                    product_name=variant.product.name,
                    size=variant.size,
                    colour=variant.colour,
                    unit_price=unit_price,
                    quantity=qty,
                    line_total=line_total,
                )

            order.total_amount = total
            order.save(update_fields=["total_amount", "updated_at"])

            OrderStatusLog.objects.create(
                order=order,
                from_status="",
                to_status=Order.Status.NEW,
                changed_by=customer,
                note="Order placed for store pickup.",
            )
            created_orders.append(order)

    return created_orders


def checkout_cart(customer, customer_note: str = "") -> list[Order]:
    """Convert the authenticated customer's cart into pickup orders atomically."""
    with transaction.atomic():
        cart_items = list(
            CartItem.objects.select_for_update()
            .filter(customer=customer)
            .values_list("variant_id", "quantity")
        )
        if not cart_items:
            raise ValidationError("Your bag is empty.")

        orders = _create_orders_from_items(customer, cart_items, customer_note=customer_note)
        CartItem.objects.filter(customer=customer).delete()
        return orders


def reserve_single_item(customer, variant_id: int, quantity: int = 1, customer_note: str = "") -> Order:
    """Direct 'Reserve for pickup' flow from the product detail screen."""
    orders = _create_orders_from_items(customer, [(variant_id, quantity)], customer_note=customer_note)
    return orders[0]


def _restore_order_stock(order: Order):
    """Restore stock atomically for all linked variants of an order being rejected/cancelled."""
    items = list(order.items.exclude(variant_id__isnull=True).order_by("variant_id"))
    if not items:
        return

    variant_ids = [item.variant_id for item in items]
    locked_map = {
        v.id: v
        for v in ProductVariant.objects.select_for_update()
        .filter(id__in=variant_ids)
        .order_by("id")
    }
    for item in items:
        variant = locked_map.get(item.variant_id)
        if variant:
            variant.stock_qty += item.quantity
            variant.save(update_fields=["stock_qty", "updated_at"])


def transition_order_status(order_id: int, target_status: str, actor, note: str = "", pickup_code: str | None = None) -> Order:
    """Lock the order row, enforce allowed state transitions, and restore stock on reject/cancel."""
    with transaction.atomic():
        order = Order.objects.select_for_update().select_related("shop", "customer").get(pk=order_id)
        current = order.status

        if target_status not in ALLOWED_TRANSITIONS.get(current, set()):
            raise ValidationError(
                f"Cannot change order #{order.order_number} from '{order.get_status_display()}' to '{dict(Order.Status.choices).get(target_status, target_status)}'."
            )

        if target_status == Order.Status.COLLECTED and pickup_code is not None:
            if pickup_code.strip() and pickup_code.strip() != order.pickup_code:
                raise ValidationError("Invalid pickup code. Please confirm the 6-digit code with the customer.")

        order.status = target_status
        update_fields = ["status", "updated_at"]

        if target_status == Order.Status.REJECTED:
            order.rejection_reason = note.strip()
            update_fields.append("rejection_reason")
            _restore_order_stock(order)
        elif target_status == Order.Status.CANCELLED:
            _restore_order_stock(order)

        order.save(update_fields=update_fields)

        OrderStatusLog.objects.create(
            order=order,
            from_status=current,
            to_status=target_status,
            changed_by=actor,
            note=note.strip(),
        )
        return order

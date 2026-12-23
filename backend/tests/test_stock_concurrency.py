from concurrent.futures import ThreadPoolExecutor, as_completed
from decimal import Decimal
from threading import Barrier

from django.db import close_old_connections, connections
from django.test import TransactionTestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.orders.models import Order
from apps.users.models import User

from .factories import make_category, make_product, make_shop, make_user, make_variant


class StockConcurrencyTests(TransactionTestCase):
    """
    Verifies row-level locking (select_for_update) prevents overselling when
    multiple customers simultaneously order the very last remaining item.
    """

    def setUp(self):
        self.cat = make_category("Women", "women")
        self.owner = make_user("owner@example.com", User.Role.SHOP_OWNER, full_name="Owner")
        self.shop = make_shop(self.owner, "Boutique A", is_verified=True)
        self.product = make_product(self.shop, self.cat, "Last Piece Gown", Decimal("5200.00"))
        # Only 1 item left in stock!
        self.variant = make_variant(self.product, "M", "Obsidian", stock_qty=1)

        self.customers = [
            make_user(f"shopper{i}@example.com", User.Role.CUSTOMER, full_name=f"Shopper {i}")
            for i in range(4)
        ]

    def test_simultaneous_orders_for_last_item_never_oversell(self):
        barrier = Barrier(len(self.customers))
        reserve_url = reverse("customer-order-reserve")

        def place_order(user):
            close_old_connections()
            try:
                client = APIClient()
                client.force_authenticate(user=user)
                barrier.wait(timeout=10)
                response = client.post(
                    reserve_url,
                    {"variant_id": self.variant.id, "quantity": 1},
                    format="json",
                )
                return response.status_code
            finally:
                connections.close_all()

        statuses = []
        with ThreadPoolExecutor(max_workers=len(self.customers)) as executor:
            futures = [executor.submit(place_order, user) for user in self.customers]
            for fut in as_completed(futures):
                statuses.append(fut.result())

        # Exactly ONE shopper succeeds (201); the other THREE receive 409 Conflict
        self.assertEqual(statuses.count(201), 1, f"Expected exactly one 201, got {statuses}")
        self.assertEqual(statuses.count(409), len(self.customers) - 1, f"Expected 409 conflicts, got {statuses}")

        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_qty, 0)
        self.assertEqual(Order.objects.count(), 1)

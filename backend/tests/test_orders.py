from decimal import Decimal

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.users.models import User

from .factories import make_category, make_product, make_shop, make_user, make_variant


class OrderFlowTests(APITestCase):
    def setUp(self):
        self.cat = make_category("Women", "women")
        self.customer = make_user("cust@example.com", User.Role.CUSTOMER, full_name="Ananya")
        self.owner_a = make_user("oa@example.com", User.Role.SHOP_OWNER, full_name="Owner A")
        self.owner_b = make_user("ob@example.com", User.Role.SHOP_OWNER, full_name="Owner B")
        self.shop_a = make_shop(self.owner_a, "Boutique A", is_verified=True)
        self.shop_b = make_shop(self.owner_b, "Boutique B", is_verified=True)

        self.prod_a = make_product(self.shop_a, self.cat, "Silk Wrap Dress", Decimal("3450.00"))
        self.var_a = make_variant(self.prod_a, "M", "Burgundy", stock_qty=3)

        self.prod_b = make_product(self.shop_b, self.cat, "Linen Anarkali", Decimal("2890.00"))
        self.var_b = make_variant(self.prod_b, "L", "Green", stock_qty=2)

    def test_multi_shop_cart_splits_into_separate_orders_and_snapshots_price(self):
        self.client.force_authenticate(user=self.customer)
        self.client.post(reverse("cart-item-create"), {"variant_id": self.var_a.id, "quantity": 1}, format="json")
        self.client.post(reverse("cart-item-create"), {"variant_id": self.var_b.id, "quantity": 2}, format="json")

        checkout_res = self.client.post(reverse("customer-order-checkout"), {"customer_note": "Pickup at 6 PM"}, format="json")
        self.assertEqual(checkout_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(checkout_res.data["count"], 2)

        orders = checkout_res.data["orders"]
        self.assertIsNotNone(orders[0]["checkout_group_id"])
        self.assertEqual(orders[0]["checkout_group_id"], orders[1]["checkout_group_id"])

        # Stock decremented
        self.var_a.refresh_from_db()
        self.var_b.refresh_from_db()
        self.assertEqual(self.var_a.stock_qty, 2)
        self.assertEqual(self.var_b.stock_qty, 0)

        # Price change after order does not mutate existing order snapshot
        self.prod_a.base_price = Decimal("4999.00")
        self.prod_a.save()
        order_a = next(o for o in orders if o["shop"] == self.shop_a.id)
        detail = self.client.get(reverse("customer-order-detail", args=[order_a["id"]]))
        self.assertEqual(Decimal(detail.data["total_amount"]), Decimal("3450.00"))

        # Cart is now empty
        cart_res = self.client.get(reverse("cart-detail"))
        self.assertEqual(cart_res.data["total_items"], 0)

    def test_full_owner_fulfillment_and_invalid_transition(self):
        self.client.force_authenticate(user=self.customer)
        res = self.client.post(reverse("customer-order-reserve"), {"variant_id": self.var_a.id, "quantity": 1}, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        order_id = res.data["id"]
        pickup_code = res.data["pickup_code"]

        self.client.force_authenticate(user=self.owner_a)
        # Cannot jump straight from NEW -> COLLECTED
        bad = self.client.post(reverse("owner-order-collect", args=[order_id]), {}, format="json")
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

        # NEW -> PACKING -> READY -> COLLECTED (wrong pickup code rejected first)
        self.assertEqual(self.client.post(reverse("owner-order-accept", args=[order_id]), {}, format="json").status_code, 200)
        self.assertEqual(self.client.post(reverse("owner-order-ready", args=[order_id]), {}, format="json").status_code, 200)
        wrong_code = self.client.post(
            reverse("owner-order-collect", args=[order_id]),
            {"pickup_code": "000000" if pickup_code != "000000" else "999999"},
            format="json",
        )
        self.assertEqual(wrong_code.status_code, status.HTTP_400_BAD_REQUEST)
        good_code = self.client.post(
            reverse("owner-order-collect", args=[order_id]),
            {"pickup_code": pickup_code},
            format="json",
        )
        self.assertEqual(good_code.status_code, status.HTTP_200_OK)
        self.assertEqual(good_code.data["status"], "COLLECTED")
        self.assertEqual(len(good_code.data["status_logs"]), 4)

    def test_reject_restores_stock_only_once(self):
        self.client.force_authenticate(user=self.customer)
        res = self.client.post(reverse("customer-order-reserve"), {"variant_id": self.var_a.id, "quantity": 2}, format="json")
        order_id = res.data["id"]
        self.var_a.refresh_from_db()
        self.assertEqual(self.var_a.stock_qty, 1)

        self.client.force_authenticate(user=self.owner_a)
        r1 = self.client.post(reverse("owner-order-reject", args=[order_id]), {"note": "Damaged piece"}, format="json")
        self.assertEqual(r1.status_code, status.HTTP_200_OK)
        self.var_a.refresh_from_db()
        self.assertEqual(self.var_a.stock_qty, 3)

        # Rejecting again fails and does NOT double-restore stock
        r2 = self.client.post(reverse("owner-order-reject", args=[order_id]), {"note": "Again"}, format="json")
        self.assertEqual(r2.status_code, status.HTTP_400_BAD_REQUEST)
        self.var_a.refresh_from_db()
        self.assertEqual(self.var_a.stock_qty, 3)

    def test_owner_dashboard_kpis(self):
        self.client.force_authenticate(user=self.customer)
        self.client.post(reverse("customer-order-reserve"), {"variant_id": self.var_a.id, "quantity": 1}, format="json")

        self.client.force_authenticate(user=self.owner_a)
        dash = self.client.get(reverse("owner-dashboard"))
        self.assertEqual(dash.status_code, status.HTTP_200_OK)
        self.assertEqual(dash.data["kpis"]["orders_today"], 1)
        self.assertEqual(dash.data["kpis"]["new_orders"], 1)
        self.assertEqual(dash.data["kpis"]["low_stock_items"], 1)  # qty=2 <= threshold 3
        self.assertEqual(len(dash.data["recent_orders"]), 1)

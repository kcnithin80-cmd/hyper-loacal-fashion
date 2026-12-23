from decimal import Decimal

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.orders.services import reserve_single_item
from apps.users.models import User

from .factories import make_category, make_product, make_shop, make_user, make_variant


class PermissionsAndVisibilityTests(APITestCase):
    def setUp(self):
        self.cat = make_category("Women", "women")
        self.customer_1 = make_user("c1@example.com", User.Role.CUSTOMER, full_name="Cust 1")
        self.customer_2 = make_user("c2@example.com", User.Role.CUSTOMER, full_name="Cust 2")

        self.owner_a = make_user("a@example.com", User.Role.SHOP_OWNER, full_name="Owner A")
        self.owner_b = make_user("b@example.com", User.Role.SHOP_OWNER, full_name="Owner B")
        self.owner_unverified = make_user("u@example.com", User.Role.SHOP_OWNER, full_name="Owner U")

        self.shop_a = make_shop(self.owner_a, "Boutique A", is_verified=True, lat=12.9719, lng=77.6412)
        self.shop_b = make_shop(self.owner_b, "Boutique B", is_verified=True, lat=12.9850, lng=77.6550)
        self.shop_unverified = make_shop(self.owner_unverified, "Hidden Shop", is_verified=False, lat=12.9720, lng=77.6413)

        self.prod_a = make_product(self.shop_a, self.cat, "Silk Wrap Dress", Decimal("3450.00"))
        self.var_a = make_variant(self.prod_a, "M", "Burgundy", stock_qty=4)

        self.prod_b = make_product(self.shop_b, self.cat, "Linen Anarkali", Decimal("2890.00"))
        self.var_b = make_variant(self.prod_b, "L", "Green", stock_qty=4)

        self.prod_hidden = make_product(self.shop_unverified, self.cat, "Secret Dress", Decimal("999.00"))
        self.var_hidden = make_variant(self.prod_hidden, "M", "Black", stock_qty=4)

    def test_only_verified_shops_and_products_visible_to_customers(self):
        shops_res = self.client.get(reverse("shop-list"), {"lat": 12.9719, "lng": 77.6412, "radius_km": 10})
        self.assertEqual(shops_res.status_code, status.HTTP_200_OK)
        names = [s["name"] for s in shops_res.data["results"]]
        self.assertEqual(names, ["Boutique A", "Boutique B"])  # sorted by distance, Hidden Shop excluded

        detail_hidden = self.client.get(reverse("shop-detail", args=[self.shop_unverified.id]))
        self.assertEqual(detail_hidden.status_code, status.HTTP_404_NOT_FOUND)

        prods_res = self.client.get(reverse("product-list"))
        prod_names = [p["name"] for p in prods_res.data["results"]]
        self.assertIn("Silk Wrap Dress", prod_names)
        self.assertNotIn("Secret Dress", prod_names)

        prod_hidden_detail = self.client.get(reverse("product-detail", args=[self.prod_hidden.id]))
        self.assertEqual(prod_hidden_detail.status_code, status.HTTP_404_NOT_FOUND)

    def test_customer_cannot_cart_or_reserve_unverified_shop_item(self):
        self.client.force_authenticate(user=self.customer_1)
        cart_res = self.client.post(
            reverse("cart-item-create"),
            {"variant_id": self.var_hidden.id, "quantity": 1},
            format="json",
        )
        self.assertEqual(cart_res.status_code, status.HTTP_400_BAD_REQUEST)

        reserve_res = self.client.post(
            reverse("customer-order-reserve"),
            {"variant_id": self.var_hidden.id, "quantity": 1},
            format="json",
        )
        self.assertEqual(reserve_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_customer_cannot_access_owner_routes(self):
        self.client.force_authenticate(user=self.customer_1)
        self.assertEqual(self.client.get(reverse("owner-dashboard")).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(reverse("owner-product-list")).status_code, status.HTTP_403_FORBIDDEN)

    def test_shop_owner_cannot_self_verify_shop(self):
        self.client.force_authenticate(user=self.owner_unverified)
        res = self.client.patch(
            reverse("owner-shop"),
            {"is_verified": True},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.shop_unverified.refresh_from_db()
        self.assertFalse(self.shop_unverified.is_verified)

    def test_shop_owner_a_cannot_touch_shop_b_records(self):
        order_b = reserve_single_item(self.customer_1, self.var_b.id, quantity=1)
        self.client.force_authenticate(user=self.owner_a)

        self.assertEqual(
            self.client.patch(reverse("owner-product-detail", args=[self.prod_b.id]), {"name": "Hacked"}, format="json").status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.patch(reverse("owner-variant-detail", args=[self.var_b.id]), {"stock_qty": 99}, format="json").status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.post(reverse("owner-order-accept", args=[order_b.id]), {}, format="json").status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_customer_cannot_view_or_cancel_another_customers_order(self):
        order_1 = reserve_single_item(self.customer_1, self.var_a.id, quantity=1)
        self.client.force_authenticate(user=self.customer_2)
        self.assertEqual(
            self.client.get(reverse("customer-order-detail", args=[order_1.id])).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.post(reverse("customer-order-cancel", args=[order_1.id]), {}, format="json").status_code,
            status.HTTP_404_NOT_FOUND,
        )

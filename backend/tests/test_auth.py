from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.users.models import User


class AuthTests(APITestCase):
    def test_register_customer_and_login_flow(self):
        reg_res = self.client.post(
            reverse("auth-register"),
            {
                "email": "Riya@Example.com",
                "full_name": "Riya Verma",
                "phone": "+919876543211",
                "password": "StrongPassword!9",
                "role": "CUSTOMER",
            },
            format="json",
        )
        self.assertEqual(reg_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reg_res.data["user"]["email"], "riya@example.com")
        self.assertEqual(reg_res.data["user"]["role"], "CUSTOMER")
        self.assertIn("access", reg_res.data)
        self.assertIn("refresh", reg_res.data)

        # Login works case-insensitively on email
        login_res = self.client.post(
            reverse("auth-login"),
            {"email": "RIYA@example.com", "password": "StrongPassword!9"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        access = login_res.data["access"]
        refresh = login_res.data["refresh"]

        # /me/ returns authenticated user and ignores attempted role escalation
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        me_patch = self.client.patch(
            reverse("auth-me"),
            {"full_name": "Riya V.", "role": "ADMIN"},
            format="json",
        )
        self.assertEqual(me_patch.status_code, status.HTTP_200_OK)
        self.assertEqual(me_patch.data["full_name"], "Riya V.")
        self.assertEqual(me_patch.data["role"], "CUSTOMER")

        # Refresh token rotation
        refresh_res = self.client.post(
            reverse("auth-refresh"),
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        new_refresh = refresh_res.data["refresh"]

        # Logout blacklists the new refresh token
        logout_res = self.client.post(
            reverse("auth-logout"),
            {"refresh": new_refresh},
            format="json",
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        reused_refresh = self.client.post(
            reverse("auth-refresh"),
            {"refresh": new_refresh},
            format="json",
        )
        self.assertEqual(reused_refresh.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_cannot_self_register_as_admin(self):
        res = self.client.post(
            reverse("auth-register"),
            {
                "email": "attacker@example.com",
                "full_name": "Bad Actor",
                "password": "StrongPassword!9",
                "role": "ADMIN",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(email="attacker@example.com").exists())

    def test_invalid_login_rejected(self):
        User.objects.create_user(email="u@example.com", password="CorrectPassword!9", full_name="User")
        res = self.client.post(
            reverse("auth-login"),
            {"email": "u@example.com", "password": "WrongPassword!9"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

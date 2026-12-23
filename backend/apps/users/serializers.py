from django.contrib.auth import password_validation
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.core.validators import validate_phone

from .models import User


class UserSerializer(serializers.ModelSerializer):
    has_shop = serializers.SerializerMethodField()
    shop_id = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "full_name",
            "phone",
            "role",
            "has_shop",
            "shop_id",
            "created_at",
        ]
        read_only_fields = ["id", "email", "role", "has_shop", "shop_id", "created_at"]

    def get_has_shop(self, obj) -> bool:
        return obj.role == User.Role.SHOP_OWNER and hasattr(obj, "shop")

    def get_shop_id(self, obj):
        if obj.role == User.Role.SHOP_OWNER and hasattr(obj, "shop"):
            return obj.shop.id
        return None


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8, style={"input_type": "password"})
    role = serializers.ChoiceField(
        choices=[User.Role.CUSTOMER, User.Role.SHOP_OWNER],
        default=User.Role.CUSTOMER,
    )

    class Meta:
        model = User
        fields = ["email", "full_name", "phone", "password", "role"]

    def validate_email(self, value):
        cleaned = value.strip().lower()
        if User.objects.filter(email=cleaned).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return cleaned

    def validate_phone(self, value):
        if value in (None, ""):
            return None
        cleaned = validate_phone(value)
        if User.objects.filter(phone=cleaned).exists():
            raise serializers.ValidationError("An account with this phone number already exists.")
        return cleaned

    def validate_password(self, value):
        password_validation.validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        attrs[self.username_field] = attrs.get(self.username_field, "").strip().lower()
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()

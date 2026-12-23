from rest_framework import serializers

from apps.core.validators import validate_phone

from .models import Shop


class ShopPublicSerializer(serializers.ModelSerializer):
    latitude = serializers.FloatField(read_only=True)
    longitude = serializers.FloatField(read_only=True)
    distance_km = serializers.SerializerMethodField()

    class Meta:
        model = Shop
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "address",
            "landmark",
            "phone",
            "latitude",
            "longitude",
            "distance_km",
            "opening_hours",
            "cover_image",
        ]

    def get_distance_km(self, obj):
        distance = getattr(obj, "distance", None)
        if distance is None:
            return None
        return round(distance.km, 2)


class ShopOwnerSerializer(serializers.ModelSerializer):
    latitude = serializers.FloatField(write_only=False, required=True)
    longitude = serializers.FloatField(write_only=False, required=True)

    class Meta:
        model = Shop
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "address",
            "landmark",
            "phone",
            "latitude",
            "longitude",
            "opening_hours",
            "cover_image",
            "low_stock_threshold",
            "is_verified",
            "is_active",
            "verified_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "slug", "is_verified", "verified_at", "created_at", "updated_at"]

    def validate_phone(self, value):
        return validate_phone(value)

    def validate_latitude(self, value):
        if not (-90.0 <= value <= 90.0):
            raise serializers.ValidationError("Latitude must be between -90 and 90.")
        return value

    def validate_longitude(self, value):
        if not (-180.0 <= value <= 180.0):
            raise serializers.ValidationError("Longitude must be between -180 and 180.")
        return value

    def validate_opening_hours(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Opening hours must be a JSON object.")
        return value

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["latitude"] = instance.latitude
        data["longitude"] = instance.longitude
        return data

    def create(self, validated_data):
        lat = validated_data.pop("latitude")
        lng = validated_data.pop("longitude")
        shop = Shop(**validated_data)
        shop.set_coordinates(lat, lng)
        shop.is_verified = False  # Always starts unverified until Admin approves
        shop.save()
        return shop

    def update(self, instance, validated_data):
        lat = validated_data.pop("latitude", None)
        lng = validated_data.pop("longitude", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if lat is not None and lng is not None:
            instance.set_coordinates(lat, lng)
        elif lat is not None or lng is not None:
            raise serializers.ValidationError("Provide both latitude and longitude when updating location.")
        instance.save()
        return instance

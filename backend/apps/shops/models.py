from django.conf import settings
from django.contrib.gis.db import models as gis_models
from django.contrib.gis.geos import Point
from django.db import models
from django.utils.text import slugify

from apps.core.validators import validate_image_file, validate_phone


class Shop(models.Model):
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="shop",
    )
    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=170, unique=True, blank=True)
    description = models.TextField(blank=True)
    address = models.TextField()
    landmark = models.CharField(max_length=200, blank=True)
    phone = models.CharField(max_length=20, validators=[validate_phone])

    # PostGIS geography point (longitude, latitude) for accurate meter/km distance
    location = gis_models.PointField(geography=True, srid=4326, spatial_index=True)

    opening_hours = models.JSONField(default=dict, blank=True)
    cover_image = models.ImageField(
        upload_to="shops/covers/",
        null=True,
        blank=True,
        validators=[validate_image_file],
    )
    low_stock_threshold = models.PositiveSmallIntegerField(default=3)

    # Admin-controlled verification flag: ONLY verified + active shops are visible to customers
    is_verified = models.BooleanField(default=False, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    verified_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["is_verified", "is_active"]),
        ]

    def __str__(self):
        status = "Verified" if self.is_verified else "Pending"
        return f"{self.name} ({status})"

    @property
    def latitude(self) -> float:
        return self.location.y

    @property
    def longitude(self) -> float:
        return self.location.x

    def set_coordinates(self, latitude: float, longitude: float):
        self.location = Point(float(longitude), float(latitude), srid=4326)

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name) or "shop"
            slug = base_slug
            counter = 1
            while Shop.objects.exclude(pk=self.pk).filter(slug=slug).exists():
                counter += 1
                slug = f"{base_slug}-{counter}"
            self.slug = slug
        super().save(*args, **kwargs)

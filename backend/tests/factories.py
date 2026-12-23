from decimal import Decimal

from django.contrib.gis.geos import Point
from django.utils import timezone

from apps.catalog.models import Category, Product, ProductVariant
from apps.shops.models import Shop
from apps.users.models import User


def make_user(email: str, role: str = User.Role.CUSTOMER, password: str = "StrongPass123!", full_name: str = "Test User", phone=None):
    return User.objects.create_user(
        email=email,
        password=password,
        full_name=full_name,
        role=role,
        phone=phone,
    )


def make_shop(
    owner: User,
    name: str = "Boutique A",
    is_verified: bool = True,
    is_active: bool = True,
    lat: float = 12.9719,
    lng: float = 77.6412,
    low_stock_threshold: int = 3,
):
    return Shop.objects.create(
        owner=owner,
        name=name,
        description="Local boutique",
        address="14 Church Road",
        landmark="Old Clock Tower",
        phone="+919876500001",
        location=Point(lng, lat, srid=4326),
        is_verified=is_verified,
        is_active=is_active,
        verified_at=timezone.now() if is_verified else None,
        low_stock_threshold=low_stock_threshold,
    )


def make_category(name: str = "Women", slug: str = "women"):
    cat, _ = Category.objects.get_or_create(slug=slug, defaults={"name": name})
    return cat


def make_product(
    shop: Shop,
    category: Category,
    name: str = "Silk Wrap Dress",
    base_price: Decimal = Decimal("3450.00"),
    is_active: bool = True,
):
    return Product.objects.create(
        shop=shop,
        category=category,
        name=name,
        base_price=base_price,
        is_active=is_active,
    )


def make_variant(
    product: Product,
    size: str = "M",
    colour: str = "Burgundy",
    stock_qty: int = 5,
    price_override=None,
    is_active: bool = True,
):
    return ProductVariant.objects.create(
        product=product,
        size=size,
        colour=colour,
        colour_hex="#5C1F2E",
        stock_qty=stock_qty,
        price_override=price_override,
        is_active=is_active,
    )

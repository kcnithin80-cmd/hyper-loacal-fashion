from decimal import Decimal

from django.contrib.gis.geos import Point
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.catalog.models import Category, Product, ProductVariant
from apps.orders.models import Order, OrderItem, OrderStatusLog
from apps.shops.models import Shop
from apps.users.models import User


class Command(BaseCommand):
    help = "Seed local town boutiques, categories, products, variants, and sample pickup orders."

    def handle(self, *args, **options):
        self.stdout.write("Seeding hyperlocal fashion marketplace...")

        # Admin account (dev only)
        admin_user, created = User.objects.get_or_create(
            email="admin@example.com",
            defaults={
                "full_name": "Town Admin",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created or not admin_user.password or not admin_user.has_usable_password():
            admin_user.set_password("AdminPass123!")
            admin_user.save()

        # Customer account
        customer, created = User.objects.get_or_create(
            email="ananya@example.com",
            defaults={
                "full_name": "Ananya Sharma",
                "phone": "+919876543210",
                "role": User.Role.CUSTOMER,
            },
        )
        if created or not customer.password or not customer.has_usable_password():
            customer.set_password("Customer123!")
            customer.save()

        # Categories matching mobile mockup pills
        cat_women, _ = Category.objects.get_or_create(slug="women", defaults={"name": "Women", "sort_order": 1})
        cat_men, _ = Category.objects.get_or_create(slug="men", defaults={"name": "Men", "sort_order": 2})
        cat_kids, _ = Category.objects.get_or_create(slug="kids", defaults={"name": "Kids", "sort_order": 3})

        # Demo town coordinates (centered near Indiranagar, Bengaluru for realistic km distances)
        shops_data = [
            {
                "email": "boutique.a@example.com",
                "owner_name": "Meera Nair",
                "phone": "+919811111111",
                "name": "Boutique A",
                "description": "Curated silk drapes, linen kurtas, and everyday cotton silhouettes.",
                "address": "14 Church Road, Market Square",
                "landmark": "Near Old Clock Tower",
                "lng": 77.6412,
                "lat": 12.9719,
                "is_verified": True,
            },
            {
                "email": "boutique.b@example.com",
                "owner_name": "Kavita Rao",
                "phone": "+919822222222",
                "name": "Boutique B",
                "description": "Handloom ethnic wear and festive anarkalis crafted in small batches.",
                "address": "82 MG Avenue, East Wing",
                "landmark": "Opposite Town Library",
                "lng": 77.6495,
                "lat": 12.9784,
                "is_verified": True,
            },
            {
                "email": "boutique.c@example.com",
                "owner_name": "Rohan Kapoor",
                "phone": "+919833333333",
                "name": "Boutique C",
                "description": "Evening gowns, tailored menswear shirts, and contemporary occasion pieces.",
                "address": "7 Park Lane, West Quarter",
                "landmark": "Beside Central Park Gate",
                "lng": 77.6301,
                "lat": 12.9665,
                "is_verified": True,
            },
            {
                "email": "pending.shop@example.com",
                "owner_name": "Unverified Owner",
                "phone": "+919844444444",
                "name": "Pending Corner Shop",
                "description": "Awaiting admin verification — must NOT be visible to customers.",
                "address": "99 Station Road",
                "landmark": "Near Bus Stand",
                "lng": 77.6420,
                "lat": 12.9725,
                "is_verified": False,
            },
        ]

        shops = {}
        for sdata in shops_data:
            owner, created = User.objects.get_or_create(
                email=sdata["email"],
                defaults={
                    "full_name": sdata["owner_name"],
                    "phone": sdata["phone"],
                    "role": User.Role.SHOP_OWNER,
                },
            )
            if created or not owner.password or not owner.has_usable_password():
                owner.set_password("ShopOwner123!")
                owner.save()

            shop, _ = Shop.objects.get_or_create(
                owner=owner,
                defaults={
                    "name": sdata["name"],
                    "description": sdata["description"],
                    "address": sdata["address"],
                    "landmark": sdata["landmark"],
                    "phone": sdata["phone"],
                    "location": Point(sdata["lng"], sdata["lat"], srid=4326),
                    "opening_hours": {"mon_sat": "10:30-20:30", "sun": "11:00-19:00"},
                    "is_verified": sdata["is_verified"],
                    "verified_at": timezone.now() if sdata["is_verified"] else None,
                },
            )
            shops[sdata["name"]] = shop

        # Products matching the uploaded mockups
        products_data = [
            {
                "shop": "Boutique A",
                "category": cat_women,
                "name": "Silk Wrap Dress",
                "base_price": Decimal("3450.00"),
                "card_bg_hex": "#EAE3D8",
                "description": "Fluid mulberry-silk wrap silhouette. Try in store or pick up today.",
                "variants": [
                    ("S", "Burgundy", "#5C1F2E", 2),
                    ("M", "Burgundy", "#5C1F2E", 4),
                    ("L", "Burgundy", "#5C1F2E", 1),
                    ("XL", "Burgundy", "#5C1F2E", 3),
                ],
            },
            {
                "shop": "Boutique A",
                "category": cat_women,
                "name": "Cotton Midi",
                "base_price": Decimal("1750.00"),
                "card_bg_hex": "#E3E5EE",
                "description": "Breathable hand-spun cotton midi dress with deep side pockets.",
                "variants": [
                    ("S", "Midnight Blue", "#232A4A", 5),
                    ("M", "Midnight Blue", "#232A4A", 2),
                    ("L", "Ivory", "#F4EFE6", 4),
                ],
            },
            {
                "shop": "Boutique B",
                "category": cat_women,
                "name": "Linen Anarkali",
                "base_price": Decimal("2890.00"),
                "card_bg_hex": "#E2E8E2",
                "description": "Graceful flared linen anarkali finished with delicate tonal stitching.",
                "variants": [
                    ("S", "Forest Green", "#284434", 3),
                    ("M", "Forest Green", "#284434", 5),
                    ("L", "Forest Green", "#284434", 1),
                ],
            },
            {
                "shop": "Boutique C",
                "category": cat_women,
                "name": "Evening Gown",
                "base_price": Decimal("5200.00"),
                "card_bg_hex": "#EBE4E4",
                "description": "Structured floor-length evening gown in matte crepe.",
                "variants": [
                    ("S", "Obsidian", "#1C1B1A", 2),
                    ("M", "Obsidian", "#1C1B1A", 3),
                    ("L", "Champagne", "#D6C3A5", 1),
                ],
            },
            {
                "shop": "Boutique C",
                "category": cat_men,
                "name": "Tailored Linen Shirt",
                "base_price": Decimal("2200.00"),
                "card_bg_hex": "#EAE6DF",
                "description": "Relaxed-fit pure linen button-down for warm afternoons.",
                "variants": [
                    ("M", "Sand", "#D8CFC0", 6),
                    ("L", "Sand", "#D8CFC0", 4),
                    ("XL", "Charcoal", "#2A2927", 2),
                ],
            },
            {
                "shop": "Boutique B",
                "category": cat_kids,
                "name": "Block-Print Kurta Set",
                "base_price": Decimal("1450.00"),
                "card_bg_hex": "#EDE6DA",
                "description": "Soft organic cotton festive kurta set for kids.",
                "variants": [
                    ("4-5Y", "Saffron", "#D49B4B", 4),
                    ("6-7Y", "Saffron", "#D49B4B", 3),
                ],
            },
            {
                "shop": "Pending Corner Shop",
                "category": cat_women,
                "name": "Hidden Unverified Dress",
                "base_price": Decimal("999.00"),
                "card_bg_hex": "#EFECE6",
                "description": "Should never appear in customer endpoints.",
                "variants": [("M", "Black", "#111111", 5)],
            },
        ]

        created_variants = {}
        for pdata in products_data:
            shop = shops[pdata["shop"]]
            product, _ = Product.objects.get_or_create(
                shop=shop,
                name=pdata["name"],
                defaults={
                    "category": pdata["category"],
                    "base_price": pdata["base_price"],
                    "card_bg_hex": pdata["card_bg_hex"],
                    "description": pdata["description"],
                },
            )
            for size, colour, chex, qty in pdata["variants"]:
                variant, _ = ProductVariant.objects.get_or_create(
                    product=product,
                    size=size,
                    colour=colour,
                    defaults={"colour_hex": chex, "stock_qty": qty},
                )
                created_variants[(pdata["name"], size)] = variant

        # Seed a few orders for Boutique A if none exist yet
        boutique_a = shops["Boutique A"]
        if not Order.objects.filter(shop=boutique_a).exists():
            sample_orders = [
                ("Silk Wrap Dress", "M", Order.Status.NEW),
                ("Cotton Midi", "S", Order.Status.READY),
                ("Cotton Midi", "M", Order.Status.COLLECTED),
            ]
            for pname, size, st in sample_orders:
                variant = created_variants[(pname, size)]
                order = Order.objects.create(
                    customer=customer,
                    shop=boutique_a,
                    status=st,
                    total_amount=variant.effective_price,
                )
                OrderItem.objects.create(
                    order=order,
                    variant=variant,
                    product_name=pname,
                    size=size,
                    colour=variant.colour,
                    unit_price=variant.effective_price,
                    quantity=1,
                    line_total=variant.effective_price,
                )
                OrderStatusLog.objects.create(
                    order=order,
                    from_status="",
                    to_status=st,
                    changed_by=customer,
                    note="Seeded sample order.",
                )

        self.stdout.write(self.style.SUCCESS("Seed complete!"))
        self.stdout.write("Demo accounts:")
        self.stdout.write("  Admin:      admin@example.com / AdminPass123!")
        self.stdout.write("  Shop Owner: boutique.a@example.com / ShopOwner123!")
        self.stdout.write("  Customer:   ananya@example.com / Customer123!")

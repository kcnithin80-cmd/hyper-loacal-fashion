import django_filters
from django.db.models import Q

from .models import Product


class ProductFilter(django_filters.FilterSet):
    q = django_filters.CharFilter(method="filter_search")
    category = django_filters.CharFilter(method="filter_category")
    shop = django_filters.NumberFilter(field_name="shop_id")
    size = django_filters.CharFilter(method="filter_size")
    colour = django_filters.CharFilter(method="filter_colour")
    min_price = django_filters.NumberFilter(field_name="base_price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="base_price", lookup_expr="lte")
    in_stock = django_filters.BooleanFilter(method="filter_in_stock")

    class Meta:
        model = Product
        fields = ["category", "shop", "size", "colour", "min_price", "max_price", "in_stock"]

    def filter_search(self, queryset, name, value):
        term = value.strip()
        if not term:
            return queryset
        return queryset.filter(
            Q(name__icontains=term)
            | Q(description__icontains=term)
            | Q(shop__name__icontains=term)
            | Q(category__name__icontains=term)
        )

    def filter_category(self, queryset, name, value):
        raw = value.strip()
        if raw.isdigit():
            return queryset.filter(Q(category_id=int(raw)) | Q(category__parent_id=int(raw)))
        return queryset.filter(Q(category__slug__iexact=raw) | Q(category__parent__slug__iexact=raw))

    def filter_size(self, queryset, name, value):
        return queryset.filter(
            variants__size__iexact=value.strip(),
            variants__is_active=True,
            variants__stock_qty__gt=0,
        ).distinct()

    def filter_colour(self, queryset, name, value):
        return queryset.filter(
            variants__colour__iexact=value.strip(),
            variants__is_active=True,
            variants__stock_qty__gt=0,
        ).distinct()

    def filter_in_stock(self, queryset, name, value):
        if value:
            return queryset.filter(variants__is_active=True, variants__stock_qty__gt=0).distinct()
        return queryset

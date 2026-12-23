from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView


def health_check(_request):
    return JsonResponse({"status": "ok"})


api_v1_patterns = [
    path("health/", health_check, name="api-health"),
    path("auth/", include("apps.users.urls")),
    path("", include("apps.shops.urls")),
    path("", include("apps.catalog.urls")),
    path("cart/", include("apps.cart.urls")),
    path("orders/", include("apps.orders.urls")),
    path("complaints/", include("apps.complaints.urls")),
    # Shop owner routes (strictly scoped to owned shop)
    path("owner/", include("apps.shops.owner_urls")),
    path("owner/", include("apps.catalog.owner_urls")),
    path("owner/", include("apps.orders.owner_urls")),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include(api_v1_patterns)),
    # OpenAPI schema & Swagger UI
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

"""
URL configuration for Craftly backend.
Includes root health-check and accounts API endpoints.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse

def health_check(request):
    """
    Simple health check endpoint at root URL (/).
    Confirms that the Craftly backend is online and running.
    """
    return JsonResponse({
        'status': 'healthy',
        'message': 'Craftly Backend API is running smoothly!',
        'platform': 'Craftly - Social Commerce for Artisans',
        'database': 'PostgreSQL (craftly_db)',
    })

urlpatterns = [
    # Root Health Check
    path('', health_check, name='health-check'),

    # Django Admin
    path('admin/', admin.site.urls),

    # Accounts API endpoints
    path('api/accounts/', include('accounts.urls')),

    # Posts & Social Media API endpoints
    path('api/posts/', include('posts.urls')),

    # Handmade marketplace API endpoints
    path('api/products/', include('products.urls')),

    # Customer cart and order endpoints
    path('api/', include('orders.urls')),
]

# Serve media files in development (profile images, uploads)
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

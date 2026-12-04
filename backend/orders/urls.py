from django.urls import path

from .views import (
    CartItemDetailView,
    CartItemListCreateView,
    CartView,
    CheckoutView,
    ArtistOrderDetailView,
    ArtistOrderItemStatusView,
    ArtistOrderListView,
    OrderCancelView,
    OrderDetailView,
    OrderListView,
)

urlpatterns = [
    path('cart/', CartView.as_view(), name='cart'),
    path('cart/items/', CartItemListCreateView.as_view(), name='cart-item-list-create'),
    path('cart/items/<int:pk>/', CartItemDetailView.as_view(), name='cart-item-detail'),
    path('orders/', OrderListView.as_view(), name='order-list'),
    path('orders/checkout/', CheckoutView.as_view(), name='order-checkout'),
    path('orders/artist/', ArtistOrderListView.as_view(), name='artist-order-list'),
    path(
        'orders/artist/items/<int:item_id>/',
        ArtistOrderItemStatusView.as_view(),
        name='artist-order-item-status',
    ),
    path('orders/artist/<int:pk>/', ArtistOrderDetailView.as_view(), name='artist-order-detail'),
    path('orders/<int:pk>/cancel/', OrderCancelView.as_view(), name='order-cancel'),
    path('orders/<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
]

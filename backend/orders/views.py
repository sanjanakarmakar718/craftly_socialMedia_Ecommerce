from decimal import Decimal

from django.db import transaction
from django.db.models import Prefetch
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product

from .models import (
    ORDER_ITEM_STATUS_TRANSITIONS,
    Cart,
    CartItem,
    Order,
    OrderItem,
)
from .serializers import (
    ArtistOrderDetailSerializer,
    ArtistOrderItemSerializer,
    ArtistOrderItemStatusSerializer,
    ArtistOrderSerializer,
    CartItemInputSerializer,
    CartItemQuantitySerializer,
    CartSerializer,
    CheckoutSerializer,
    OrderSerializer,
)


def customer_required_response(request):
    if request.user.role != 'CUSTOMER':
        return Response({
            'success': False,
            'message': 'Only customer accounts can use the shopping cart and orders.',
        }, status=status.HTTP_403_FORBIDDEN)
    return None


def artist_required_response(request):
    if request.user.role != 'ARTIST':
        return Response({
            'success': False,
            'message': 'Only artist accounts can manage fulfillment for their products.',
        }, status=status.HTTP_403_FORBIDDEN)
    return None


def artist_orders_queryset(artist):
    artist_items = OrderItem.objects.filter(
        product__artist_id=artist.id,
    ).select_related('product', 'product__artist')
    return (
        Order.objects.filter(items__product__artist_id=artist.id)
        .distinct()
        .prefetch_related(Prefetch('items', queryset=artist_items, to_attr='artist_items'))
    )


def get_cart_queryset():
    return Cart.objects.prefetch_related('items__product__artist')


class CartView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        role_error = customer_required_response(request)
        if role_error:
            return role_error

        cart, _ = Cart.objects.get_or_create(customer=request.user)
        cart = get_cart_queryset().get(pk=cart.pk)
        return Response({
            'success': True,
            'cart': CartSerializer(cart, context={'request': request}).data,
        })


class CartItemListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        role_error = customer_required_response(request)
        if role_error:
            return role_error

        serializer = CartItemInputSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'success': False,
                'message': 'Please choose a valid product and quantity.',
                'errors': serializer.errors,
            }, status=status.HTTP_400_BAD_REQUEST)

        product = serializer.validated_data['product']
        quantity = serializer.validated_data['quantity']
        with transaction.atomic():
            cart, _ = Cart.objects.get_or_create(customer=request.user)
            Cart.objects.select_for_update().get(pk=cart.pk)
            product = Product.objects.select_for_update().filter(pk=product.pk).first()
            if not product:
                return Response({
                    'success': False,
                    'message': 'Product not found.',
                }, status=status.HTTP_404_NOT_FOUND)
            if not product.is_available:
                return Response({
                    'success': False,
                    'message': 'This product is no longer available.',
                }, status=status.HTTP_400_BAD_REQUEST)
            if product.artist_id == request.user.id:
                return Response({
                    'success': False,
                    'message': 'You cannot add your own product to the cart.',
                }, status=status.HTTP_400_BAD_REQUEST)

            item, created = CartItem.objects.select_for_update().get_or_create(
                cart=cart,
                product=product,
                defaults={'quantity': quantity},
            )
            if not created:
                item.quantity += quantity
                item.save(update_fields=['quantity'])

            cart = get_cart_queryset().get(pk=cart.pk)

        return Response({
            'success': True,
            'message': 'Product added to your cart.',
            'cart': CartSerializer(cart, context={'request': request}).data,
        }, status=status.HTTP_200_OK)


class CartItemDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_item(self, request, pk):
        return CartItem.objects.select_related('product', 'product__artist').filter(
            pk=pk,
            cart__customer=request.user,
        ).first()

    def patch(self, request, pk):
        role_error = customer_required_response(request)
        if role_error:
            return role_error

        item = self.get_item(request, pk)
        if not item:
            return Response({
                'success': False,
                'message': 'Cart item not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        serializer = CartItemQuantitySerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'success': False,
                'message': 'Quantity must be at least one.',
                'errors': serializer.errors,
            }, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            Cart.objects.select_for_update().filter(
                pk=item.cart_id,
                customer=request.user,
            ).first()
            item = CartItem.objects.select_for_update().select_related('product').filter(
                pk=pk,
                cart__customer=request.user,
            ).first()
            if not item:
                return Response({
                    'success': False,
                    'message': 'Cart item not found.',
                }, status=status.HTTP_404_NOT_FOUND)
            if not item.product.is_available:
                return Response({
                    'success': False,
                    'message': 'This product is no longer available.',
                }, status=status.HTTP_400_BAD_REQUEST)

            item.quantity = serializer.validated_data['quantity']
            item.save(update_fields=['quantity'])
            cart = get_cart_queryset().get(pk=item.cart_id)

        return Response({
            'success': True,
            'cart': CartSerializer(cart, context={'request': request}).data,
        })

    def delete(self, request, pk):
        role_error = customer_required_response(request)
        if role_error:
            return role_error

        item = self.get_item(request, pk)
        if not item:
            return Response({
                'success': False,
                'message': 'Cart item not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        with transaction.atomic():
            cart_id = item.cart_id
            Cart.objects.select_for_update().filter(
                pk=cart_id,
                customer=request.user,
            ).first()
            item = CartItem.objects.select_for_update().filter(
                pk=pk,
                cart__customer=request.user,
            ).first()
            if not item:
                return Response({
                    'success': False,
                    'message': 'Cart item not found.',
                }, status=status.HTTP_404_NOT_FOUND)
            item.delete()
            cart = get_cart_queryset().get(pk=cart_id)
        return Response({
            'success': True,
            'message': 'Product removed from your cart.',
            'cart': CartSerializer(cart, context={'request': request}).data,
        })


class CheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        role_error = customer_required_response(request)
        if role_error:
            return role_error

        serializer = CheckoutSerializer(data=request.data)
        if not serializer.is_valid():
            first_message = 'Please complete all delivery details.'
            for errs in serializer.errors.values():
                if isinstance(errs, list) and errs:
                    first_message = str(errs[0])
                    break
            return Response({
                'success': False,
                'message': first_message,
                'errors': serializer.errors,
            }, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            cart = Cart.objects.select_for_update().filter(customer=request.user).first()
            if not cart:
                return Response({
                    'success': False,
                    'message': 'Your cart is empty.',
                }, status=status.HTTP_400_BAD_REQUEST)

            items = list(
                CartItem.objects.select_for_update()
                .select_related('product')
                .filter(cart=cart)
                .order_by('pk')
            )
            if not items:
                return Response({
                    'success': False,
                    'message': 'Your cart is empty.',
                }, status=status.HTTP_400_BAD_REQUEST)

            for item in items:
                if not item.product.is_available:
                    return Response({
                        'success': False,
                        'message': f'{item.product.name} is no longer available.',
                    }, status=status.HTTP_400_BAD_REQUEST)
                if item.product.artist_id == request.user.id:
                    return Response({
                        'success': False,
                        'message': 'You cannot purchase your own product.',
                    }, status=status.HTTP_400_BAD_REQUEST)

            total_amount = sum(
                (item.product.price * item.quantity for item in items),
                start=Decimal('0.00'),
            )
            order = Order.objects.create(
                customer=request.user,
                total_amount=total_amount,
                **serializer.validated_data,
            )
            OrderItem.objects.bulk_create([
                OrderItem(
                    order=order,
                    product=item.product,
                    quantity=item.quantity,
                    price_at_purchase=item.product.price,
                )
                for item in items
            ])
            cart.items.all().delete()
            order = (
                Order.objects.filter(pk=order.pk)
                .prefetch_related('items__product__artist')
                .get()
            )

        return Response({
            'success': True,
            'message': 'Your order has been placed.',
            'order': OrderSerializer(order, context={'request': request}).data,
        }, status=status.HTTP_201_CREATED)


class OrderListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        role_error = customer_required_response(request)
        if role_error:
            return role_error

        orders = Order.objects.filter(customer=request.user).prefetch_related(
            'items__product__artist',
        )
        return Response({
            'success': True,
            'orders': OrderSerializer(
                orders,
                many=True,
                context={'request': request},
            ).data,
        })


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        role_error = customer_required_response(request)
        if role_error:
            return role_error

        order = (
            Order.objects.filter(pk=pk, customer=request.user)
            .prefetch_related('items__product__artist')
            .first()
        )
        if not order:
            return Response({
                'success': False,
                'message': 'Order not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        return Response({
            'success': True,
            'order': OrderSerializer(order, context={'request': request}).data,
        })


class OrderCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        role_error = customer_required_response(request)
        if role_error:
            return role_error

        with transaction.atomic():
            order = Order.objects.select_for_update().filter(pk=pk).first()
            if not order:
                return Response({
                    'success': False,
                    'message': 'Order not found.',
                }, status=status.HTTP_404_NOT_FOUND)

            if order.customer_id != request.user.id:
                return Response({
                    'success': False,
                    'message': 'You can only cancel your own orders.',
                }, status=status.HTTP_403_FORBIDDEN)

            items = list(OrderItem.objects.select_for_update().filter(order=order))

            if order.status == Order.STATUS_CANCELLED:
                return Response({
                    'success': False,
                    'message': 'This order is already cancelled.',
                }, status=status.HTTP_400_BAD_REQUEST)

            has_shipped_or_delivered_item = any(
                item.status in (Order.STATUS_SHIPPED, Order.STATUS_DELIVERED)
                for item in items
            )
            if (
                order.status not in (Order.STATUS_PENDING, Order.STATUS_CONFIRMED)
                or has_shipped_or_delivered_item
            ):
                return Response({
                    'success': False,
                    'message': 'This order cannot be cancelled because it has already been shipped or delivered.',
                }, status=status.HTTP_400_BAD_REQUEST)

            order.status = Order.STATUS_CANCELLED
            order.save(update_fields=['status'])
            OrderItem.objects.filter(order=order).exclude(
                status=Order.STATUS_CANCELLED,
            ).update(status=Order.STATUS_CANCELLED)

            order = (
                Order.objects.filter(pk=order.pk)
                .prefetch_related('items__product__artist')
                .get()
            )

        return Response({
            'success': True,
            'message': f'Order #{order.pk} has been cancelled.',
            'order': OrderSerializer(order, context={'request': request}).data,
        }, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        return self.post(request, pk)


class ArtistOrderListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        role_error = artist_required_response(request)
        if role_error:
            return role_error

        orders = artist_orders_queryset(request.user)
        return Response({
            'success': True,
            'orders': ArtistOrderSerializer(
                orders,
                many=True,
                context={'request': request},
            ).data,
        })


class ArtistOrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        role_error = artist_required_response(request)
        if role_error:
            return role_error

        order = artist_orders_queryset(request.user).filter(pk=pk).first()
        if not order:
            return Response({
                'success': False,
                'message': 'Order not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        return Response({
            'success': True,
            'order': ArtistOrderDetailSerializer(
                order,
                context={'request': request},
            ).data,
        })


class ArtistOrderItemStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, item_id):
        role_error = artist_required_response(request)
        if role_error:
            return role_error

        serializer = ArtistOrderItemStatusSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'success': False,
                'message': 'Choose a valid order item status.',
                'errors': serializer.errors,
            }, status=status.HTTP_400_BAD_REQUEST)

        item_reference = OrderItem.objects.filter(
            pk=item_id,
            product__artist_id=request.user.id,
        ).values('order_id').first()
        if not item_reference:
            return Response({
                'success': False,
                'message': 'Order item not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        new_status = serializer.validated_data['status']
        with transaction.atomic():
            order = Order.objects.select_for_update().filter(
                pk=item_reference['order_id'],
            ).first()
            item = OrderItem.objects.select_for_update().select_related(
                'product',
            ).filter(
                pk=item_id,
                product__artist_id=request.user.id,
                order_id=item_reference['order_id'],
            ).first()
            if not order or not item:
                return Response({
                    'success': False,
                    'message': 'Order item not found.',
                }, status=status.HTTP_404_NOT_FOUND)

            if new_status != item.status:
                allowed_statuses = ORDER_ITEM_STATUS_TRANSITIONS[item.status]
                if new_status not in allowed_statuses:
                    return Response({
                        'success': False,
                        'message': (
                            f"Cannot change status from {item.get_status_display()} "
                            f"to {dict(Order.STATUS_CHOICES)[new_status]}."
                        ),
                        'errors': {
                            'status': [
                                f"Allowed next statuses: {', '.join(allowed_statuses) or 'none'}."
                            ],
                        },
                    }, status=status.HTTP_400_BAD_REQUEST)

                item.status = new_status
                item.save(update_fields=['status'])

                item_statuses = list(
                    OrderItem.objects.filter(order_id=order.pk)
                    .values_list('status', flat=True)
                )
                if all(value == Order.STATUS_CANCELLED for value in item_statuses):
                    order_status = Order.STATUS_CANCELLED
                else:
                    status_priority = (
                        Order.STATUS_PENDING,
                        Order.STATUS_CONFIRMED,
                        Order.STATUS_SHIPPED,
                        Order.STATUS_DELIVERED,
                    )
                    order_status = next(
                        (
                            candidate
                            for candidate in status_priority
                            if candidate in item_statuses
                        ),
                        Order.STATUS_PENDING,
                    )
                order.status = order_status
                order.save(update_fields=['status'])

        return Response({
            'success': True,
            'message': 'Order item status updated.',
            'order_item': ArtistOrderItemSerializer(
                item,
                context={'request': request},
            ).data,
        })

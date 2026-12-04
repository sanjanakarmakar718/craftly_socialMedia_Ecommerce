from decimal import Decimal
from unittest.mock import patch

from django.db import IntegrityError
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import CustomUser
from products.models import Product

from .models import Cart, CartItem, Order, OrderItem


class ShoppingAPITests(TestCase):
    def setUp(self):
        self.artist = CustomUser.objects.create_user(
            username='shop_artist',
            email='shop_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.customer = CustomUser.objects.create_user(
            username='shop_customer',
            email='shop_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        self.other_customer = CustomUser.objects.create_user(
            username='other_shop_customer',
            email='other_shop_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        self.product = Product.objects.create(
            artist=self.artist,
            name='Handmade Bowl',
            description='A small ceramic bowl.',
            price=Decimal('24.50'),
            image='products/handmade-bowl.png',
            category='HOME_DECOR',
        )
        self.client = APIClient()

    def delivery_details(self):
        return {
            'full_name': 'Craftly Customer',
            'contact_number': '9876543210',
            'delivery_address': '12, Craft Lane',
            'city': 'Jaipur',
            'state': 'Rajasthan',
            'pin_code': '302001',
        }

    def add_product(self, client=None, product_id=None, quantity=1):
        client = client or self.client
        return client.post(
            '/api/cart/items/',
            {'product_id': product_id or self.product.id, 'quantity': quantity},
            format='json',
        )

    def test_customer_can_add_update_and_remove_cart_items(self):
        self.client.force_authenticate(user=self.customer)
        first_add = self.add_product(quantity=2)
        second_add = self.add_product(quantity=1)

        self.assertEqual(first_add.status_code, 200, first_add.data)
        self.assertEqual(second_add.status_code, 200, second_add.data)
        item = CartItem.objects.get(cart__customer=self.customer, product=self.product)
        self.assertEqual(item.quantity, 3)
        self.assertEqual(second_add.data['cart']['items'][0]['unit_price'], '24.50')
        self.assertEqual(second_add.data['cart']['items'][0]['subtotal'], Decimal('73.50'))
        self.assertEqual(second_add.data['cart']['total'], Decimal('73.50'))

        update_response = self.client.patch(
            f'/api/cart/items/{item.id}/',
            {'quantity': 4},
            format='json',
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.data['cart']['total'], Decimal('98.00'))

        invalid_quantity = self.client.patch(
            f'/api/cart/items/{item.id}/',
            {'quantity': 0},
            format='json',
        )
        self.assertEqual(invalid_quantity.status_code, 400)

        remove_response = self.client.delete(f'/api/cart/items/{item.id}/')
        self.assertEqual(remove_response.status_code, 200)
        self.assertEqual(remove_response.data['cart']['items'], [])
        self.assertEqual(remove_response.data['cart']['total'], Decimal('0.00'))

    def test_cart_rejects_artists_own_products_and_unavailable_products(self):
        self.client.force_authenticate(user=self.artist)
        artist_cart_response = self.client.get('/api/cart/')
        self.assertEqual(artist_cart_response.status_code, 403)

        self.client.force_authenticate(user=self.customer)
        own_product = Product.objects.create(
            artist=self.customer,
            name='My Own Craft',
            price='15.00',
            image='products/my-own-craft.png',
            category='ART',
        )
        own_response = self.add_product(product_id=own_product.id)
        self.assertEqual(own_response.status_code, 400)
        self.assertFalse(CartItem.objects.filter(product=own_product).exists())

        self.product.is_available = False
        self.product.save(update_fields=['is_available'])
        unavailable_response = self.add_product()
        self.assertEqual(unavailable_response.status_code, 400)
        self.assertFalse(CartItem.objects.filter(product=self.product).exists())

    def test_cart_items_and_orders_are_scoped_to_the_customer(self):
        self.client.force_authenticate(user=self.customer)
        self.add_product()
        item = CartItem.objects.get(cart__customer=self.customer)

        self.client.force_authenticate(user=self.other_customer)
        update_response = self.client.patch(
            f'/api/cart/items/{item.id}/',
            {'quantity': 2},
            format='json',
        )
        delete_response = self.client.delete(f'/api/cart/items/{item.id}/')
        self.assertEqual(update_response.status_code, 404)
        self.assertEqual(delete_response.status_code, 404)

    def test_checkout_uses_backend_total_snapshots_price_and_clears_cart(self):
        self.client.force_authenticate(user=self.customer)
        self.add_product(quantity=2)
        response = self.client.post(
            '/api/orders/checkout/',
            {**self.delivery_details(), 'total_amount': '0.01'},
            format='json',
        )

        self.assertEqual(response.status_code, 201, response.data)
        order = Order.objects.get()
        order_item = OrderItem.objects.get(order=order)
        self.assertEqual(order.total_amount, Decimal('49.00'))
        self.assertEqual(order_item.price_at_purchase, Decimal('24.50'))
        self.assertEqual(order_item.quantity, 2)
        self.assertEqual(order.payment_method, Order.PAYMENT_METHOD_COD)
        self.assertEqual(order.payment_status, Order.PAYMENT_STATUS_UNPAID)
        self.assertEqual(response.data['order']['total_amount'], '49.00')
        self.assertEqual(response.data['order']['items'][0]['subtotal'], Decimal('49.00'))
        self.assertFalse(CartItem.objects.filter(cart__customer=self.customer).exists())

        self.product.price = Decimal('30.00')
        self.product.save(update_fields=['price'])
        order_item.refresh_from_db()
        self.assertEqual(order_item.price_at_purchase, Decimal('24.50'))

        own_orders = self.client.get('/api/orders/')
        self.assertEqual(own_orders.status_code, 200)
        self.assertEqual(len(own_orders.data['orders']), 1)

        self.client.force_authenticate(user=self.other_customer)
        other_orders = self.client.get('/api/orders/')
        other_order = self.client.get(f'/api/orders/{order.id}/')
        self.assertEqual(other_orders.data['orders'], [])
        self.assertEqual(other_order.status_code, 404)

    def test_checkout_requires_delivery_details_and_nonempty_cart(self):
        self.client.force_authenticate(user=self.customer)
        empty_response = self.client.post(
            '/api/orders/checkout/',
            self.delivery_details(),
            format='json',
        )
        self.assertEqual(empty_response.status_code, 400)
        self.assertFalse(Order.objects.exists())

        self.add_product()
        incomplete_response = self.client.post(
            '/api/orders/checkout/',
            {'full_name': 'Customer'},
            format='json',
        )
        self.assertEqual(incomplete_response.status_code, 400)
        self.assertFalse(Order.objects.exists())
        self.assertTrue(CartItem.objects.filter(cart__customer=self.customer).exists())

    def test_checkout_validates_10_digit_contact_number(self):
        self.client.force_authenticate(user=self.customer)
        self.add_product()

        invalid_numbers = (
            '',
            '987654321',       # 9 digits
            '98765432101',     # 11 digits
            '98765abc10',      # alphabetic characters
            '+919876543210',   # special character '+'
            '98765-43210',     # hyphen
            '98765 43210',     # space
        )
        for bad_number in invalid_numbers:
            with self.subTest(contact_number=bad_number):
                response = self.client.post(
                    '/api/orders/checkout/',
                    {**self.delivery_details(), 'contact_number': bad_number},
                    format='json',
                )
                self.assertEqual(response.status_code, 400)
                self.assertIn('contact_number', response.data['errors'])

        self.assertFalse(Order.objects.exists())

        valid_response = self.client.post(
            '/api/orders/checkout/',
            {**self.delivery_details(), 'contact_number': '9876543210'},
            format='json',
        )
        self.assertEqual(valid_response.status_code, 201, valid_response.data)
        self.assertEqual(Order.objects.get().contact_number, '9876543210')

    def test_customer_can_cancel_pending_and_confirmed_orders(self):
        self.client.force_authenticate(user=self.customer)
        for initial_status in (Order.STATUS_PENDING, Order.STATUS_CONFIRMED):
            with self.subTest(initial_status=initial_status):
                order = Order.objects.create(
                    customer=self.customer,
                    total_amount=Decimal('24.50'),
                    status=initial_status,
                    **self.delivery_details(),
                )
                item = OrderItem.objects.create(
                    order=order,
                    product=self.product,
                    quantity=1,
                    price_at_purchase=Decimal('24.50'),
                    status=initial_status,
                )

                response = self.client.post(f'/api/orders/{order.id}/cancel/')
                self.assertEqual(response.status_code, 200, response.data)
                self.assertTrue(response.data['success'])
                self.assertEqual(response.data['order']['status'], Order.STATUS_CANCELLED)
                order.refresh_from_db()
                item.refresh_from_db()
                self.assertEqual(order.status, Order.STATUS_CANCELLED)
                self.assertEqual(item.status, Order.STATUS_CANCELLED)

    def test_customer_cannot_cancel_shipped_delivered_cancelled_or_others_orders(self):
        for blocked_status in (
            Order.STATUS_SHIPPED,
            Order.STATUS_DELIVERED,
            Order.STATUS_CANCELLED,
        ):
            with self.subTest(blocked_status=blocked_status):
                order = Order.objects.create(
                    customer=self.customer,
                    total_amount=Decimal('24.50'),
                    status=blocked_status,
                    **self.delivery_details(),
                )
                OrderItem.objects.create(
                    order=order,
                    product=self.product,
                    quantity=1,
                    price_at_purchase=Decimal('24.50'),
                    status=blocked_status,
                )
                self.client.force_authenticate(user=self.customer)
                response = self.client.post(f'/api/orders/{order.id}/cancel/')
                self.assertEqual(response.status_code, 400)
                order.refresh_from_db()
                self.assertEqual(order.status, blocked_status)

        # Partially shipped order where order.status is still PENDING
        mixed_order = Order.objects.create(
            customer=self.customer,
            total_amount=Decimal('50.00'),
            status=Order.STATUS_PENDING,
            **self.delivery_details(),
        )
        second_product = Product.objects.create(
            artist=self.artist,
            name='Second Craft',
            price=Decimal('25.50'),
            image='products/second-craft.png',
            category='ART',
        )
        OrderItem.objects.create(
            order=mixed_order,
            product=self.product,
            quantity=1,
            price_at_purchase=Decimal('24.50'),
            status=Order.STATUS_SHIPPED,
        )
        OrderItem.objects.create(
            order=mixed_order,
            product=second_product,
            quantity=1,
            price_at_purchase=Decimal('25.50'),
            status=Order.STATUS_PENDING,
        )
        self.client.force_authenticate(user=self.customer)
        mixed_resp = self.client.post(f'/api/orders/{mixed_order.id}/cancel/')
        self.assertEqual(mixed_resp.status_code, 400)

        # Other customer cannot cancel customer's pending order
        pending_order = Order.objects.create(
            customer=self.customer,
            total_amount=Decimal('24.50'),
            status=Order.STATUS_PENDING,
            **self.delivery_details(),
        )
        self.client.force_authenticate(user=self.other_customer)
        other_resp = self.client.post(f'/api/orders/{pending_order.id}/cancel/')
        self.assertEqual(other_resp.status_code, 403)
        pending_order.refresh_from_db()
        self.assertEqual(pending_order.status, Order.STATUS_PENDING)

        # Artist cannot use customer cancel endpoint
        self.client.force_authenticate(user=self.artist)
        artist_resp = self.client.post(f'/api/orders/{pending_order.id}/cancel/')
        self.assertEqual(artist_resp.status_code, 403)

    def test_checkout_rejects_pin_codes_unless_they_are_six_digits(self):
        self.client.force_authenticate(user=self.customer)
        self.add_product()

        for pin_code in ('12345', '1234567', '12a456'):
            with self.subTest(pin_code=pin_code):
                response = self.client.post(
                    '/api/orders/checkout/',
                    {**self.delivery_details(), 'pin_code': pin_code},
                    format='json',
                )
                self.assertEqual(response.status_code, 400)
                self.assertIn('pin_code', response.data['errors'])

        self.assertFalse(Order.objects.exists())
        self.assertTrue(CartItem.objects.filter(cart__customer=self.customer).exists())

    def test_checkout_rejects_products_that_become_unavailable(self):
        self.client.force_authenticate(user=self.customer)
        self.add_product()
        self.product.is_available = False
        self.product.save(update_fields=['is_available'])

        response = self.client.post(
            '/api/orders/checkout/',
            self.delivery_details(),
            format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())
        self.assertTrue(CartItem.objects.filter(cart__customer=self.customer).exists())

    def test_failed_order_item_creation_rolls_back_order_and_preserves_cart(self):
        self.client.force_authenticate(user=self.customer)
        self.add_product(quantity=2)

        with patch(
            'orders.views.OrderItem.objects.bulk_create',
            side_effect=IntegrityError('test order item failure'),
        ):
            with self.assertRaises(IntegrityError):
                self.client.post(
                    '/api/orders/checkout/',
                    self.delivery_details(),
                    format='json',
                )

        self.assertFalse(Order.objects.exists())
        self.assertEqual(
            CartItem.objects.get(cart__customer=self.customer).quantity,
            2,
        )

    def test_ordered_products_cannot_be_deleted_and_order_history_is_preserved(self):
        order = Order.objects.create(
            customer=self.customer,
            total_amount='24.50',
            **self.delivery_details(),
        )
        OrderItem.objects.create(
            order=order,
            product=self.product,
            quantity=1,
            price_at_purchase='24.50',
        )

        self.client.force_authenticate(user=self.artist)
        response = self.client.delete(f'/api/products/{self.product.id}/')

        self.assertEqual(response.status_code, 409)
        self.assertTrue(Product.objects.filter(pk=self.product.pk).exists())
        self.assertTrue(OrderItem.objects.filter(order=order).exists())


class ArtistOrderAPITests(TestCase):
    def setUp(self):
        self.artist = CustomUser.objects.create_user(
            username='fulfillment_artist',
            email='fulfillment_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.other_artist = CustomUser.objects.create_user(
            username='other_fulfillment_artist',
            email='other_fulfillment_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.customer = CustomUser.objects.create_user(
            username='fulfillment_customer',
            email='fulfillment_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        self.product = Product.objects.create(
            artist=self.artist,
            name='Artist One Bowl',
            price=Decimal('24.50'),
            image='products/artist-one-bowl.png',
            category='HOME_DECOR',
        )
        self.other_product = Product.objects.create(
            artist=self.other_artist,
            name='Artist Two Vase',
            price=Decimal('35.00'),
            image='products/artist-two-vase.png',
            category='HOME_DECOR',
        )
        self.client = APIClient()

    def create_order(self, products):
        order = Order.objects.create(
            customer=self.customer,
            full_name='Customer Delivery Name',
            contact_number='9876543210',
            delivery_address='12, Craft Lane',
            city='Jaipur',
            state='Rajasthan',
            pin_code='302001',
            total_amount=sum(
                (product.price for product in products),
                start=Decimal('0.00'),
            ),
        )
        return [
            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=1,
                price_at_purchase=product.price,
            )
            for product in products
        ]

    def test_artist_list_and_details_only_include_their_own_order_items(self):
        own_item, other_item = self.create_order([self.product, self.other_product])
        self.client.force_authenticate(user=self.artist)

        list_response = self.client.get('/api/orders/artist/')
        self.assertEqual(list_response.status_code, 200, list_response.data)
        self.assertEqual(len(list_response.data['orders']), 1)
        listed_items = list_response.data['orders'][0]['items']
        self.assertEqual([item['id'] for item in listed_items], [own_item.id])
        self.assertEqual(listed_items[0]['product']['name'], 'Artist One Bowl')
        self.assertNotIn('Artist Two Vase', str(list_response.data))

        detail_response = self.client.get(f'/api/orders/artist/{own_item.order_id}/')
        self.assertEqual(detail_response.status_code, 200, detail_response.data)
        self.assertEqual(detail_response.data['order']['customer_name'], 'Customer Delivery Name')
        self.assertEqual(detail_response.data['order']['contact_number'], '9876543210')
        self.assertEqual(
            [item['id'] for item in detail_response.data['order']['items']],
            [own_item.id],
        )
        self.assertNotIn('Artist Two Vase', str(detail_response.data))
        self.assertEqual(other_item.status, Order.STATUS_PENDING)

    def test_artist_cannot_view_or_update_another_artists_order_items(self):
        own_item, other_item = self.create_order([self.product, self.other_product])
        only_other_artist_item = self.create_order([self.other_product])[0]
        self.client.force_authenticate(user=self.artist)

        other_order_response = self.client.get(
            f'/api/orders/artist/{only_other_artist_item.order_id}/',
        )
        other_item_update = self.client.patch(
            f'/api/orders/artist/items/{other_item.id}/',
            {'status': Order.STATUS_CONFIRMED},
            format='json',
        )
        self.assertEqual(other_order_response.status_code, 404)
        self.assertEqual(other_item_update.status_code, 404)
        own_item.refresh_from_db()
        other_item.refresh_from_db()
        self.assertEqual(own_item.status, Order.STATUS_PENDING)
        self.assertEqual(other_item.status, Order.STATUS_PENDING)

    def test_customers_cannot_access_artist_order_management(self):
        item = self.create_order([self.product])[0]
        self.client.force_authenticate(user=self.customer)

        list_response = self.client.get('/api/orders/artist/')
        detail_response = self.client.get(f'/api/orders/artist/{item.order_id}/')
        update_response = self.client.patch(
            f'/api/orders/artist/items/{item.id}/',
            {'status': Order.STATUS_CONFIRMED},
            format='json',
        )

        self.assertEqual(list_response.status_code, 403)
        self.assertEqual(detail_response.status_code, 403)
        self.assertEqual(update_response.status_code, 403)

    def test_status_transitions_work_and_customer_history_remains_complete(self):
        own_item, other_item = self.create_order([self.product, self.other_product])
        original_price = own_item.price_at_purchase
        self.client.force_authenticate(user=self.artist)

        invalid_transition = self.client.patch(
            f'/api/orders/artist/items/{own_item.id}/',
            {'status': Order.STATUS_SHIPPED},
            format='json',
        )
        self.assertEqual(invalid_transition.status_code, 400)

        for new_status in (
            Order.STATUS_CONFIRMED,
            Order.STATUS_SHIPPED,
            Order.STATUS_DELIVERED,
        ):
            response = self.client.patch(
                f'/api/orders/artist/items/{own_item.id}/',
                {'status': new_status},
                format='json',
            )
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(response.data['order_item']['status'], new_status)

        own_item.refresh_from_db()
        other_item.refresh_from_db()
        self.assertEqual(own_item.status, Order.STATUS_DELIVERED)
        self.assertEqual(own_item.price_at_purchase, original_price)
        self.assertEqual(other_item.status, Order.STATUS_PENDING)
        own_item.order.refresh_from_db()
        self.assertEqual(own_item.order.status, Order.STATUS_PENDING)

        self.client.force_authenticate(user=self.customer)
        customer_history = self.client.get(f'/api/orders/{own_item.order_id}/')
        self.assertEqual(customer_history.status_code, 200)
        self.assertEqual(len(customer_history.data['order']['items']), 2)
        self.assertEqual(customer_history.data['order']['status'], Order.STATUS_PENDING)
        self.assertEqual(
            [item['status'] for item in customer_history.data['order']['items']],
            [Order.STATUS_DELIVERED, Order.STATUS_PENDING],
        )

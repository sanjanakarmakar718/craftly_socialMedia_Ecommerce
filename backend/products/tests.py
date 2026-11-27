from decimal import Decimal
import io
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from accounts.models import CustomUser
from .models import Product


def make_test_image(name='product.png'):
    image_buffer = io.BytesIO()
    Image.new('RGB', (20, 20), color=(235, 190, 210)).save(image_buffer, format='PNG')
    return SimpleUploadedFile(name, image_buffer.getvalue(), content_type='image/png')


class ProductAPITests(TestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.media_directory = tempfile.TemporaryDirectory()
        cls.media_settings = override_settings(MEDIA_ROOT=cls.media_directory.name)
        cls.media_settings.enable()

    @classmethod
    def tearDownClass(cls):
        cls.media_settings.disable()
        cls.media_directory.cleanup()
        super().tearDownClass()

    def setUp(self):
        self.artist = CustomUser.objects.create_user(
            username='product_artist',
            email='product_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.other_artist = CustomUser.objects.create_user(
            username='other_product_artist',
            email='other_product_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.customer = CustomUser.objects.create_user(
            username='product_customer',
            email='product_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        self.client = APIClient()

    def tearDown(self):
        for product in Product.objects.all():
            if product.image:
                product.image.storage.delete(product.image.name)

    def product_data(self, image_name='product.png'):
        return {
            'name': 'Handmade Bowl',
            'description': 'A small ceramic bowl.',
            'price': '24.50',
            'category': 'HOME_DECOR',
            'image': make_test_image(image_name),
        }

    def test_artist_can_create_products_but_customer_cannot(self):
        self.client.force_authenticate(user=self.artist)
        response = self.client.post('/api/products/', self.product_data(), format='multipart')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['product']['artist']['username'], self.artist.username)
        created_product = Product.objects.get()
        self.assertEqual(created_product.artist, self.artist)
        self.assertEqual(created_product.name, 'Handmade Bowl')
        self.assertEqual(created_product.description, 'A small ceramic bowl.')
        self.assertEqual(created_product.price, Decimal('24.50'))
        self.assertEqual(created_product.category, 'HOME_DECOR')

        self.client.force_authenticate(user=self.customer)
        customer_response = self.client.post(
            '/api/products/',
            self.product_data('customer-product.png'),
            format='multipart',
        )
        self.assertEqual(customer_response.status_code, 403)

    def test_browsing_shows_only_available_products_and_supports_category_filter(self):
        available = Product.objects.create(
            artist=self.artist,
            name='Available Bowl',
            price='15.00',
            image='products/available.png',
            category='HOME_DECOR',
            is_available=True,
        )
        Product.objects.create(
            artist=self.artist,
            name='Unavailable Bowl',
            price='18.00',
            image='products/unavailable.png',
            category='HOME_DECOR',
            is_available=False,
        )
        Product.objects.create(
            artist=self.artist,
            name='Available Earrings',
            price='12.00',
            image='products/earrings.png',
            category='JEWELRY',
            is_available=True,
        )

        response = self.client.get('/api/products/?category=HOME_DECOR')

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data['results']], [available.id])

    def test_only_product_owner_can_edit_or_delete(self):
        product = Product.objects.create(
            artist=self.artist,
            name='Owner’s Craft',
            price='30.00',
            image='products/owner.png',
            category='ART',
        )

        self.client.force_authenticate(user=self.other_artist)
        forbidden_edit = self.client.patch(
            f'/api/products/{product.id}/',
            {'name': 'Changed by another artist'},
            format='json',
        )
        forbidden_delete = self.client.delete(f'/api/products/{product.id}/')
        self.assertEqual(forbidden_edit.status_code, 403)
        self.assertEqual(forbidden_delete.status_code, 403)

        self.client.force_authenticate(user=self.artist)
        edit_response = self.client.patch(
            f'/api/products/{product.id}/',
            {'name': 'Updated Craft'},
            format='json',
        )
        self.assertEqual(edit_response.status_code, 200)
        self.assertEqual(edit_response.data['product']['name'], 'Updated Craft')

        delete_response = self.client.delete(f'/api/products/{product.id}/')
        self.assertEqual(delete_response.status_code, 200)
        self.assertFalse(Product.objects.filter(pk=product.id).exists())

    def test_unavailable_product_is_hidden_from_customers(self):
        product = Product.objects.create(
            artist=self.artist,
            name='Hidden Craft',
            price='10.00',
            image='products/hidden.png',
            category='OTHER',
            is_available=False,
        )

        self.client.force_authenticate(user=self.customer)
        response = self.client.get(f'/api/products/{product.id}/')
        self.assertEqual(response.status_code, 404)

        self.client.force_authenticate(user=self.artist)
        owner_response = self.client.get(f'/api/products/{product.id}/')
        self.assertEqual(owner_response.status_code, 200)
        self.assertFalse(owner_response.data['product']['is_available'])

    def test_product_image_type_and_size_are_validated(self):
        self.client.force_authenticate(user=self.artist)
        invalid_type = self.product_data('not-an-image.txt')
        invalid_type['image'] = SimpleUploadedFile(
            'not-an-image.txt',
            b'not an image',
            content_type='text/plain',
        )
        type_response = self.client.post('/api/products/', invalid_type, format='multipart')
        self.assertEqual(type_response.status_code, 400)
        self.assertIn('image', type_response.data['errors'])

        oversized = self.product_data('too-large.png')
        oversized['image'] = SimpleUploadedFile(
            'too-large.png',
            b'x' * (5 * 1024 * 1024 + 1),
            content_type='image/png',
        )
        size_response = self.client.post('/api/products/', oversized, format='multipart')
        self.assertEqual(size_response.status_code, 400)
        self.assertIn('image', size_response.data['errors'])

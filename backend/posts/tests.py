from decimal import Decimal
import io
import tempfile
from django.db import IntegrityError, transaction
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.test import override_settings
from PIL import Image
from rest_framework.test import APIClient
from unittest.mock import patch

from accounts.models import CustomUser
from .models import Post, SavedPost
from products.models import Product


def make_post_image():
    image_buffer = io.BytesIO()
    Image.new('RGB', (24, 18), color=(235, 190, 210)).save(image_buffer, format='PNG')
    return SimpleUploadedFile(
        'creation.png',
        image_buffer.getvalue(),
        content_type='image/png',
    )


class SavedPostAPITests(TestCase):
    def setUp(self):
        self.artist = CustomUser.objects.create_user(
            username='saved_artist',
            email='saved_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.customer = CustomUser.objects.create_user(
            username='saved_customer',
            email='saved_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        self.other_customer = CustomUser.objects.create_user(
            username='other_customer',
            email='other_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        self.post = Post.objects.create(
            author=self.artist,
            image='posts/saved-test.png',
            caption='A saved craft',
        )
        self.other_post = Post.objects.create(
            author=self.artist,
            image='posts/other-saved-test.png',
            caption='Another saved craft',
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.customer)

    def test_save_toggle_adds_and_removes_saved_post(self):
        url = f'/api/posts/{self.post.id}/save/'

        save_response = self.client.post(url)
        self.assertEqual(save_response.status_code, 200)
        self.assertTrue(save_response.data['is_saved'])
        self.assertEqual(
            SavedPost.objects.filter(user=self.customer, post=self.post).count(),
            1,
        )

        unsave_response = self.client.post(url)
        self.assertEqual(unsave_response.status_code, 200)
        self.assertFalse(unsave_response.data['is_saved'])
        self.assertFalse(
            SavedPost.objects.filter(user=self.customer, post=self.post).exists()
        )

    def test_saved_posts_list_only_returns_current_users_posts(self):
        SavedPost.objects.create(user=self.customer, post=self.post)
        SavedPost.objects.create(user=self.other_customer, post=self.other_post)

        response = self.client.get('/api/posts/saved/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [post['id'] for post in response.data['results']],
            [self.post.id],
        )
        self.assertTrue(response.data['results'][0]['is_saved'])

    def test_saved_post_relationship_rejects_duplicates(self):
        SavedPost.objects.create(user=self.customer, post=self.post)

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                SavedPost.objects.create(user=self.customer, post=self.post)


class ProductPostAPITests(TestCase):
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
            username='post_product_artist',
            email='post_product_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.artist)

    def test_regular_post_does_not_require_product_price(self):
        response = self.client.post(
            '/api/posts/',
            {'image': make_post_image(), 'caption': 'Just sharing my work'},
            format='multipart',
        )

        self.assertEqual(response.status_code, 201)
        post = Post.objects.get()
        self.assertFalse(Product.objects.filter(post=post).exists())
        self.assertEqual(Product.objects.count(), 0)
        self.assertIsNone(response.data['post']['product'])

    def test_post_without_image_is_rejected(self):
        response = self.client.post(
            '/api/posts/',
            {'caption': 'A post without an image'},
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('image', response.data['errors'])
        self.assertEqual(Post.objects.count(), 0)

    def test_for_sale_post_creates_linked_product_with_product_details(self):
        response = self.client.post(
            '/api/posts/',
            {
                'image': make_post_image(),
                'caption': 'A handmade ceramic bowl',
                'for_sale': 'true',
                'product_name': 'Blue Ceramic Bowl',
                'product_description': 'Wheel-thrown and hand glazed.',
                'product_price': '34.50',
                'product_category': 'HOME_DECOR',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 201, response.data)
        post = Post.objects.get()
        product = Product.objects.get()
        self.assertEqual(product.post, post)
        self.assertEqual(product.artist, self.artist)
        self.assertEqual(product.name, 'Blue Ceramic Bowl')
        self.assertEqual(product.description, 'Wheel-thrown and hand glazed.')
        self.assertEqual(product.price, Decimal('34.50'))
        self.assertEqual(product.category, 'HOME_DECOR')
        self.assertTrue(product.image.storage.exists(product.image.name))
        self.assertEqual(response.data['post']['product']['id'], product.id)
        self.assertEqual(response.data['post']['product']['name'], product.name)

        product_response = self.client.get(f'/api/products/{product.id}/')
        self.assertEqual(product_response.status_code, 200)
        self.assertEqual(
            product_response.data['product']['id'],
            response.data['post']['product']['id'],
        )

    def test_for_sale_post_requires_product_details(self):
        response = self.client.post(
            '/api/posts/',
            {
                'image': make_post_image(),
                'for_sale': 'true',
                'product_name': 'Missing price craft',
                'product_category': 'ART',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Post.objects.count(), 0)
        self.assertEqual(Product.objects.count(), 0)

    def test_failed_product_creation_rolls_back_the_post(self):
        with patch(
            'products.serializers.ProductSerializer.create',
            side_effect=RuntimeError('product save failed'),
        ):
            with self.assertRaises(RuntimeError):
                self.client.post(
                    '/api/posts/',
                    {
                        'image': make_post_image(),
                        'for_sale': 'true',
                        'product_name': 'Atomic test craft',
                        'product_price': '15.00',
                        'product_category': 'ART',
                    },
                    format='multipart',
                )

        self.assertEqual(Post.objects.count(), 0)
        self.assertEqual(Product.objects.count(), 0)

    def test_existing_post_caption_can_still_be_edited(self):
        post = Post.objects.create(
            author=self.artist,
            image='posts/existing-creation.png',
            caption='Original caption',
        )

        response = self.client.patch(
            f'/api/posts/{post.id}/',
            {'caption': 'Updated caption'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        post.refresh_from_db()
        self.assertEqual(post.caption, 'Updated caption')

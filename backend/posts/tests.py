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
from orders.models import Order, OrderItem
from products.serializers import ProductSerializer
from .models import Comment, Follow, Like, Post, SavedPost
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


class FollowFeatureAPITests(TestCase):
    def setUp(self):
        self.artist = CustomUser.objects.create_user(
            username='follow_artist',
            email='follow_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.other_artist = CustomUser.objects.create_user(
            username='other_follow_artist',
            email='other_follow_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.customer = CustomUser.objects.create_user(
            username='follow_customer',
            email='follow_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        self.other_customer = CustomUser.objects.create_user(
            username='other_follow_customer',
            email='other_follow_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.customer)

    def test_customer_can_follow_and_unfollow_artist(self):
        url = f'/api/posts/follow/{self.artist.username}/'

        follow_response = self.client.post(url)
        self.assertEqual(follow_response.status_code, 200)
        self.assertTrue(follow_response.data['is_following'])
        self.assertEqual(follow_response.data['followers_count'], 1)
        self.assertTrue(Follow.objects.filter(follower=self.customer, artist=self.artist).exists())

        unfollow_response = self.client.post(url)
        self.assertEqual(unfollow_response.status_code, 200)
        self.assertFalse(unfollow_response.data['is_following'])
        self.assertEqual(unfollow_response.data['followers_count'], 0)
        self.assertFalse(Follow.objects.filter(follower=self.customer, artist=self.artist).exists())

    def test_duplicate_follow_relationship_is_rejected(self):
        Follow.objects.create(follower=self.customer, artist=self.artist)

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Follow.objects.create(follower=self.customer, artist=self.artist)

    def test_user_cannot_follow_themselves(self):
        self.client.force_authenticate(user=self.artist)

        response = self.client.post(f'/api/posts/follow/{self.artist.username}/')

        self.assertEqual(response.status_code, 400)
        self.assertIn('cannot follow yourself', response.data['message'].lower())

    def test_customer_account_cannot_be_followed(self):
        response = self.client.post(f'/api/posts/follow/{self.other_customer.username}/')

        self.assertEqual(response.status_code, 400)
        self.assertIn('only registered artisans', response.data['message'].lower())
        self.assertFalse(Follow.objects.exists())

    def test_artist_can_follow_another_artist(self):
        self.client.force_authenticate(user=self.artist)

        response = self.client.post(f'/api/posts/follow/{self.other_artist.username}/')

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['is_following'])
        self.assertTrue(Follow.objects.filter(follower=self.artist, artist=self.other_artist).exists())

    def test_feed_and_following_list_only_include_followed_artists(self):
        followed_post = Post.objects.create(
            author=self.artist,
            image='posts/followed-artist.png',
            caption='Followed artist creation',
        )
        unfollowed_post = Post.objects.create(
            author=self.other_artist,
            image='posts/unfollowed-artist.png',
            caption='Unfollowed artist creation',
        )
        Follow.objects.create(follower=self.customer, artist=self.artist)

        feed_response = self.client.get('/api/posts/feed/')
        following_response = self.client.get('/api/posts/following/')

        self.assertEqual(feed_response.status_code, 200)
        self.assertEqual(
            [post['id'] for post in feed_response.data['results']],
            [followed_post.id],
        )
        self.assertNotIn(unfollowed_post.id, [post['id'] for post in feed_response.data['results']])
        self.assertEqual(following_response.status_code, 200)
        self.assertEqual(
            [artist['username'] for artist in following_response.data['following']],
            [self.artist.username],
        )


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

    def test_sale_product_image_stream_is_rewound_after_saving_post_image(self):
        original_save = ProductSerializer.save

        def verify_stream_is_rewound(serializer, **kwargs):
            image_file = serializer.validated_data['image']
            self.assertEqual(image_file.tell(), 0)
            return original_save(serializer, **kwargs)

        with patch(
            'products.serializers.ProductSerializer.save',
            autospec=True,
            side_effect=verify_stream_is_rewound,
        ):
            response = self.client.post(
                '/api/posts/',
                {
                    'image': make_post_image(),
                    'for_sale': 'true',
                    'product_name': 'Rewound Image Craft',
                    'product_price': '19.50',
                    'product_category': 'ART',
                },
                format='multipart',
            )

        self.assertEqual(response.status_code, 201, response.data)
        post = Post.objects.get()
        product = Product.objects.get(post=post)
        self.assertTrue(product.image.storage.exists(product.image.name))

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

    def test_only_author_can_delete_post_and_related_social_data_is_cleaned(self):
        other_artist = CustomUser.objects.create_user(
            username='other_post_artist',
            email='other_post_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        customer = CustomUser.objects.create_user(
            username='post_fan_customer',
            email='post_fan@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        post_response = self.client.post(
            '/api/posts/',
            {'image': make_post_image(), 'caption': 'Deletable creation'},
            format='multipart',
        )
        self.assertEqual(post_response.status_code, 201)
        post = Post.objects.get()
        Like.objects.create(user=customer, post=post)
        Comment.objects.create(post=post, author=customer, text='Love this!')
        SavedPost.objects.create(user=customer, post=post)

        self.client.force_authenticate(user=other_artist)
        forbidden = self.client.delete(f'/api/posts/{post.id}/')
        self.assertEqual(forbidden.status_code, 403)
        self.assertTrue(Post.objects.filter(pk=post.id).exists())

        self.client.force_authenticate(user=self.artist)
        deleted = self.client.delete(f'/api/posts/{post.id}/')
        self.assertEqual(deleted.status_code, 200)
        self.assertFalse(Post.objects.filter(pk=post.id).exists())
        self.assertFalse(Like.objects.filter(post_id=post.id).exists())
        self.assertFalse(Comment.objects.filter(post_id=post.id).exists())
        self.assertFalse(SavedPost.objects.filter(post_id=post.id).exists())

    def test_deleting_post_preserves_linked_product_if_ordered(self):
        customer = CustomUser.objects.create_user(
            username='ordered_post_customer',
            email='ordered_post_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        create_response = self.client.post(
            '/api/posts/',
            {
                'image': make_post_image(),
                'caption': 'Bowl for sale',
                'for_sale': 'true',
                'product_name': 'Ordered Ceramic Bowl',
                'product_price': '45.00',
                'product_category': 'HOME_DECOR',
            },
            format='multipart',
        )
        self.assertEqual(create_response.status_code, 201, create_response.data)
        post = Post.objects.get()
        product = Product.objects.get(post=post)

        order = Order.objects.create(
            customer=customer,
            full_name='Buyer',
            contact_number='9876543210',
            delivery_address='1 Craft St',
            city='Jaipur',
            state='Rajasthan',
            pin_code='302001',
            total_amount=Decimal('45.00'),
        )
        OrderItem.objects.create(
            order=order,
            product=product,
            quantity=1,
            price_at_purchase=Decimal('45.00'),
        )

        delete_response = self.client.delete(f'/api/posts/{post.id}/')
        self.assertEqual(delete_response.status_code, 200, delete_response.data)
        self.assertFalse(Post.objects.filter(pk=post.id).exists())

        product.refresh_from_db()
        self.assertIsNone(product.post)
        self.assertTrue(product.image.storage.exists(product.image.name))
        self.assertTrue(OrderItem.objects.filter(order=order, product=product).exists())

    def test_deleting_post_without_orders_cleans_up_unordered_linked_product(self):
        create_response = self.client.post(
            '/api/posts/',
            {
                'image': make_post_image(),
                'caption': 'Unordered vase',
                'for_sale': 'true',
                'product_name': 'Unordered Vase',
                'product_price': '25.00',
                'product_category': 'HOME_DECOR',
            },
            format='multipart',
        )
        self.assertEqual(create_response.status_code, 201)
        post = Post.objects.get()
        product = Product.objects.get(post=post)
        product_image_name = product.image.name

        delete_response = self.client.delete(f'/api/posts/{post.id}/')
        self.assertEqual(delete_response.status_code, 200)
        self.assertFalse(Post.objects.filter(pk=post.id).exists())
        self.assertFalse(Product.objects.filter(pk=product.id).exists())
        self.assertFalse(product.image.storage.exists(product_image_name))

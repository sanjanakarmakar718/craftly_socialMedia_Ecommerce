import io
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from .models import CustomUser


def make_profile_image(name='profile.png'):
    image_buffer = io.BytesIO()
    Image.new('RGB', (24, 24), color=(235, 190, 210)).save(image_buffer, format='PNG')
    return SimpleUploadedFile(
        name,
        image_buffer.getvalue(),
        content_type='image/png',
    )


class ProfilePictureAPITests(TestCase):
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
            username='picture_artist',
            email='picture_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        self.customer = CustomUser.objects.create_user(
            username='picture_customer',
            email='picture_customer@example.com',
            password='CraftlyTest123!',
            role='CUSTOMER',
        )
        self.client = APIClient()

    def test_artist_can_upload_refresh_and_reset_profile_picture(self):
        self.client.force_authenticate(user=self.artist)
        upload_response = self.client.post(
            '/api/accounts/profile/picture/',
            {'profile_picture': make_profile_image()},
            format='multipart',
        )

        self.assertEqual(upload_response.status_code, 200, upload_response.data)
        self.assertTrue(upload_response.data['success'])
        picture_url = upload_response.data['user']['profile_picture_url']
        self.assertIn('profile_pictures/', picture_url)
        self.artist.refresh_from_db()
        old_picture_name = self.artist.profile_picture.name
        self.assertTrue(
            self.artist.profile_picture.storage.exists(self.artist.profile_picture.name)
        )

        replacement_response = self.client.post(
            '/api/accounts/profile/picture/',
            {'profile_picture': make_profile_image('replacement.png')},
            format='multipart',
        )
        self.assertEqual(replacement_response.status_code, 200, replacement_response.data)
        replacement_url = replacement_response.data['user']['profile_picture_url']
        self.assertNotEqual(replacement_url, picture_url)
        self.artist.refresh_from_db()
        self.assertFalse(self.artist.profile_picture.storage.exists(old_picture_name))
        current_picture_name = self.artist.profile_picture.name

        profile_response = self.client.get('/api/accounts/profile/')
        self.assertEqual(profile_response.status_code, 200)
        self.assertEqual(
            profile_response.data['user']['profile_picture_url'],
            replacement_url,
        )

        reset_response = self.client.delete('/api/accounts/profile/picture/')
        self.assertEqual(reset_response.status_code, 200)
        self.assertIsNone(reset_response.data['user']['profile_picture'])
        self.assertIsNone(reset_response.data['user']['profile_picture_url'])
        self.artist.refresh_from_db()
        self.assertFalse(self.artist.profile_picture)
        self.assertFalse(
            self.artist.profile_picture.storage.exists(current_picture_name)
        )

        reset_profile_response = self.client.get('/api/accounts/profile/')
        self.assertEqual(reset_profile_response.status_code, 200)
        self.assertIsNone(reset_profile_response.data['user']['profile_picture_url'])

    def test_customer_can_still_upload_profile_picture(self):
        self.client.force_authenticate(user=self.customer)
        response = self.client.post(
            '/api/accounts/profile/picture/',
            {'profile_picture': make_profile_image('customer.png')},
            format='multipart',
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.assertTrue(response.data['user']['profile_picture_url'])

    def test_existing_image_type_and_size_limits_are_enforced(self):
        self.client.force_authenticate(user=self.artist)
        invalid_type = self.client.post(
            '/api/accounts/profile/picture/',
            {
                'profile_picture': SimpleUploadedFile(
                    'profile.gif',
                    b'not an image',
                    content_type='image/gif',
                )
            },
            format='multipart',
        )
        self.assertEqual(invalid_type.status_code, 400)

        oversized = self.client.post(
            '/api/accounts/profile/picture/',
            {
                'profile_picture': SimpleUploadedFile(
                    'too-large.png',
                    b'x' * (2 * 1024 * 1024 + 1),
                    content_type='image/png',
                )
            },
            format='multipart',
        )
        self.assertEqual(oversized.status_code, 400)


class ProfileLocationAPITests(TestCase):
    def test_registration_saves_location_for_artist_and_customer(self):
        for role, username, location in (
            ('ARTIST', 'location_artist', 'Jaipur, Rajasthan, India'),
            ('CUSTOMER', 'location_customer', 'Kochi, Kerala, India'),
        ):
            with self.subTest(role=role):
                response = APIClient().post(
                    '/api/accounts/register/',
                    {
                        'full_name': f'{role.title()} Location',
                        'username': username,
                        'email': f'{username}@example.com',
                        'password': 'CraftlyTest123!',
                        'confirm_password': 'CraftlyTest123!',
                        'role': role,
                        'location': location,
                    },
                    format='json',
                )

                self.assertEqual(response.status_code, 201, response.data)
                self.assertEqual(response.data['user']['location'], location)

    def test_profile_location_can_be_saved_and_shown_publicly(self):
        artist = CustomUser.objects.create_user(
            username='public_location_artist',
            email='public_location_artist@example.com',
            password='CraftlyTest123!',
            role='ARTIST',
        )
        client = APIClient()
        client.force_authenticate(user=artist)
        location = 'Bengaluru, Karnataka, India'

        update_response = client.patch(
            '/api/accounts/profile/',
            {'location': location},
            format='json',
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.data['user']['location'], location)

        public_response = client.get(
            f'/api/accounts/profile/?username={artist.username}',
        )
        self.assertEqual(public_response.status_code, 200)
        self.assertEqual(public_response.data['user']['location'], location)

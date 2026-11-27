"""
Automated Test Suite for Craftly Phase 3: Profile Management.
Tests viewing, editing, permissions, public profiles, and image uploads.
"""
import os
import sys
import io
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIRequestFactory, force_authenticate
from accounts.models import CustomUser
from accounts.views import UserProfileView, ProfileImageView

factory = APIRequestFactory()

def create_dummy_image(name="test.png", size=(100, 100), color=(255, 180, 190)):
    """Helper to generate an in-memory dummy image."""
    file_obj = io.BytesIO()
    image = Image.new("RGB", size, color)
    image.save(file_obj, format="PNG")
    file_obj.seek(0)
    return SimpleUploadedFile(name, file_obj.read(), content_type="image/png")

def run_tests():
    print("=" * 65)
    print("CRAFTLY PHASE 3: PROFILE MANAGEMENT TEST SUITE")
    print("=" * 65)

    # Clean up test users
    CustomUser.objects.filter(username__in=['luna_potter', 'oliver_buyer']).delete()

    # Create test artist and customer
    artist = CustomUser.objects.create_user(
        username='luna_potter',
        email='luna@craftly.test',
        password='Password123!',
        full_name='Luna Lovecraft',
        role='ARTIST',
        bio='Handmade ceramic cups and floral clay jewelry.',
        location='Kyoto, Japan'
    )
    customer = CustomUser.objects.create_user(
        username='oliver_buyer',
        email='oliver@craftly.test',
        password='Password123!',
        full_name='Oliver Brown',
        role='CUSTOMER',
        bio='Collector of lovely handmade crafts.',
        location='Bristol, UK'
    )

    # 1. Artist can view their own profile
    print("\n[TEST 1] Artist viewing own profile...")
    req = factory.get('/api/accounts/profile/')
    force_authenticate(req, user=artist)
    res = UserProfileView.as_view()(req)
    assert res.status_code == 200
    assert res.data['is_own_profile'] is True
    assert res.data['user']['username'] == 'luna_potter'
    assert res.data['user']['role'] == 'ARTIST'
    assert res.data['user']['member_since'] is not None
    print(f"  [PASS] Artist profile loaded. Member since: {res.data['user']['member_since']}")

    # 2. Customer can view their own profile
    print("\n[TEST 2] Customer viewing own profile...")
    req = factory.get('/api/accounts/profile/')
    force_authenticate(req, user=customer)
    res = UserProfileView.as_view()(req)
    assert res.status_code == 200
    assert res.data['is_own_profile'] is True
    assert res.data['user']['role'] == 'CUSTOMER'
    print("  [PASS] Customer profile loaded successfully!")

    # 3. User can edit their own profile
    print("\n[TEST 3] User editing own profile...")
    patch_data = {
        'full_name': 'Luna Potter Studio',
        'bio': 'Award-winning ceramic artist creating whimsical pastel tableware.',
        'location': 'Kyoto & Tokyo, Japan'
    }
    req = factory.patch('/api/accounts/profile/', patch_data, format='json')
    force_authenticate(req, user=artist)
    res = UserProfileView.as_view()(req)
    assert res.status_code == 200
    assert res.data['user']['full_name'] == 'Luna Potter Studio'
    assert res.data['user']['location'] == 'Kyoto & Tokyo, Japan'
    print("  [PASS] Profile updated successfully! Message:", res.data['message'])

    # 4. User CANNOT modify protected fields (username, email, role)
    print("\n[TEST 4] Attempting to modify protected fields (username, email, role)...")
    hack_data = {
        'username': 'super_admin_hacker',
        'email': 'hacked@craftly.test',
        'role': 'CUSTOMER'
    }
    req = factory.patch('/api/accounts/profile/', hack_data, format='json')
    force_authenticate(req, user=artist)
    res = UserProfileView.as_view()(req)
    assert res.status_code == 200
    artist.refresh_from_db()
    assert artist.username == 'luna_potter', "Username was improperly modified!"
    assert artist.email == 'luna@craftly.test', "Email was improperly modified!"
    assert artist.role == 'ARTIST', "Role was improperly modified!"
    print("  [PASS] Protected fields (username, email, role) remained strictly immutable.")

    # 5. User cannot edit another user's profile
    print("\n[TEST 5] User trying to edit another user's profile...")
    req = factory.patch('/api/accounts/profile/oliver_buyer/', {'bio': 'Tampered bio'}, format='json')
    force_authenticate(req, user=artist)
    res = UserProfileView.as_view()(req, username='oliver_buyer')
    assert res.status_code == 403
    print("  [PASS] Correctly blocked unauthorized edit attempt! Message:", res.data['message'])

    # 6. Public profile viewing
    print("\n[TEST 6] Public visitor viewing artist profile by username...")
    req = factory.get('/api/accounts/profile/?username=luna_potter')
    # Unauthenticated visitor
    res = UserProfileView.as_view()(req)
    assert res.status_code == 200
    assert res.data['is_own_profile'] is False
    assert res.data['user']['username'] == 'luna_potter'
    assert res.data['user']['role'] == 'ARTIST'
    print("  [PASS] Public visitor successfully viewed artist profile!")

    # 7. Profile picture upload
    print("\n[TEST 7] Uploading valid profile picture...")
    dummy_img = create_dummy_image("luna_avatar.png")
    req = factory.post('/api/accounts/profile/picture/', {'profile_picture': dummy_img}, format='multipart')
    force_authenticate(req, user=artist)
    res = ProfileImageView.as_view()(req)
    assert res.status_code == 200
    assert res.data['user']['profile_picture_url'] is not None
    assert 'media/profile_pictures' in res.data['user']['profile_picture_url']
    print("  [PASS] Profile picture uploaded! URL:", res.data['user']['profile_picture_url'])

    # 8. Profile picture rejection: oversized file (> 2 MB)
    print("\n[TEST 8] Rejecting oversized image file (> 2MB)...")
    large_bytes = b"0" * (2 * 1024 * 1024 + 1024)
    oversized_file = SimpleUploadedFile("big.png", large_bytes, content_type="image/png")
    req = factory.post('/api/accounts/profile/picture/', {'profile_picture': oversized_file}, format='multipart')
    force_authenticate(req, user=artist)
    res = ProfileImageView.as_view()(req)
    assert res.status_code == 400
    assert "too large" in res.data['message']
    print("  [PASS] Oversized file blocked! Message:", res.data['message'])

    # 9. Profile picture rejection: invalid file type
    print("\n[TEST 9] Rejecting non-image file type (text/plain)...")
    text_file = SimpleUploadedFile("fake.txt", b"Hello text file", content_type="text/plain")
    req = factory.post('/api/accounts/profile/picture/', {'profile_picture': text_file}, format='multipart')
    force_authenticate(req, user=artist)
    res = ProfileImageView.as_view()(req)
    assert res.status_code == 400
    assert "valid image file" in res.data['message']
    print("  [PASS] Non-image file blocked! Message:", res.data['message'])

    # 10. Profile picture removal (reset to default mascot)
    print("\n[TEST 10] Removing profile picture...")
    req = factory.delete('/api/accounts/profile/picture/')
    force_authenticate(req, user=artist)
    res = ProfileImageView.as_view()(req)
    assert res.status_code == 200
    assert res.data['user']['profile_picture'] is None
    assert res.data['user']['profile_picture_url'] is None
    print("  [PASS] Profile picture removed! Default mascot avatar restored.")

    # Clean up test users
    CustomUser.objects.filter(username__in=['luna_potter', 'oliver_buyer']).delete()
    print("\n" + "=" * 65)
    print("ALL PHASE 3 PROFILE MANAGEMENT TESTS PASSED!")
    print("=" * 65)

if __name__ == '__main__':
    run_tests()

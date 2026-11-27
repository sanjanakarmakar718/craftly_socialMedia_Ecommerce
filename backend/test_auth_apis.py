"""
Test Script for Craftly Phase 2 Authentication APIs.
Tests Register, Login, Logout, Validations, and PostgreSQL persistence.
"""
import os
import sys
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from rest_framework.test import APIRequestFactory
from rest_framework.authtoken.models import Token
from accounts.models import CustomUser
from accounts.views import RegisterView, LoginView, LogoutView

factory = APIRequestFactory()

def run_tests():
    print("=" * 65)
    print("CRAFTLY PHASE 2: AUTHENTICATION API TEST SUITE")
    print("=" * 65)

    # Clean up test users first
    CustomUser.objects.filter(username__in=['claire_pottery', 'max_buyer']).delete()

    # 1. Register an Artist
    print("\n[TEST 1] Registering an Artist...")
    artist_data = {
        'full_name': 'Claire Delacour',
        'username': 'claire_pottery',
        'email': 'claire@craftly.test',
        'password': 'ArtisanSecret123!',
        'confirm_password': 'ArtisanSecret123!',
        'role': 'ARTIST'
    }
    request = factory.post('/api/accounts/register/', artist_data, format='json')
    response = RegisterView.as_view()(request)
    assert response.status_code == 201, f"Failed: {response.data}"
    assert response.data['success'] is True
    assert response.data['user']['role'] == 'ARTIST'
    assert 'token' in response.data
    print("  [PASS] Artist registered successfully! Token generated:", response.data['token'][:10] + "...")

    # 2. Register a Customer
    print("\n[TEST 2] Registering a Customer...")
    customer_data = {
        'full_name': 'Max Sterling',
        'username': 'max_buyer',
        'email': 'max@craftly.test',
        'password': 'ShopperSecret123!',
        'confirm_password': 'ShopperSecret123!',
        'role': 'CUSTOMER'
    }
    request = factory.post('/api/accounts/register/', customer_data, format='json')
    response = RegisterView.as_view()(request)
    assert response.status_code == 201, f"Failed: {response.data}"
    assert response.data['success'] is True
    assert response.data['user']['role'] == 'CUSTOMER'
    print("  [PASS] Customer registered successfully!")

    # 3. Try registering with existing username
    print("\n[TEST 3] Duplicate username validation...")
    dup_user_data = {
        'full_name': 'Fake Claire',
        'username': 'claire_pottery',
        'email': 'different_email@craftly.test',
        'password': 'Password123!',
        'confirm_password': 'Password123!',
        'role': 'ARTIST'
    }
    request = factory.post('/api/accounts/register/', dup_user_data, format='json')
    response = RegisterView.as_view()(request)
    assert response.status_code == 400
    assert 'already taken' in str(response.data)
    print("  [PASS] Correctly blocked duplicate username. Message:", response.data['message'])

    # 4. Try registering with existing email
    print("\n[TEST 4] Duplicate email validation...")
    dup_email_data = {
        'full_name': 'Another User',
        'username': 'new_unique_name',
        'email': 'claire@craftly.test',
        'password': 'Password123!',
        'confirm_password': 'Password123!',
        'role': 'CUSTOMER'
    }
    request = factory.post('/api/accounts/register/', dup_email_data, format='json')
    response = RegisterView.as_view()(request)
    assert response.status_code == 400
    assert 'already exists' in str(response.data)
    print("  [PASS] Correctly blocked duplicate email. Message:", response.data['message'])

    # 5. Try registering with mismatched passwords
    print("\n[TEST 5] Mismatched password validation...")
    mismatch_data = {
        'full_name': 'Test User',
        'username': 'test_mismatch',
        'email': 'mismatch@craftly.test',
        'password': 'ValidPassword123!',
        'confirm_password': 'DifferentPassword456!',
        'role': 'CUSTOMER'
    }
    request = factory.post('/api/accounts/register/', mismatch_data, format='json')
    response = RegisterView.as_view()(request)
    assert response.status_code == 400
    assert "don't match" in str(response.data)
    print("  [PASS] Correctly blocked mismatched passwords. Message:", response.data['message'])

    # 6. Login using valid credentials (test with username)
    print("\n[TEST 6A] Login with valid username...")
    login_req = factory.post('/api/accounts/login/', {
        'username_or_email': 'claire_pottery',
        'password': 'ArtisanSecret123!'
    }, format='json')
    login_res = LoginView.as_view()(login_req)
    assert login_res.status_code == 200, f"Failed: {login_res.data}"
    assert login_res.data['success'] is True
    assert login_res.data['user']['role'] == 'ARTIST'
    auth_token = login_res.data['token']
    print("  [PASS] Login with username successful! Message:", login_res.data['message'])

    # 6B. Login with email
    print("\n[TEST 6B] Login with valid email...")
    login_req2 = factory.post('/api/accounts/login/', {
        'username_or_email': 'claire@craftly.test',
        'password': 'ArtisanSecret123!'
    }, format='json')
    login_res2 = LoginView.as_view()(login_req2)
    assert login_res2.status_code == 200
    print("  [PASS] Login with email successful!")

    # 7. Login using incorrect credentials
    print("\n[TEST 7] Login with incorrect password...")
    bad_login_req = factory.post('/api/accounts/login/', {
        'username_or_email': 'claire_pottery',
        'password': 'WrongPassword999!'
    }, format='json')
    bad_login_res = LoginView.as_view()(bad_login_req)
    assert bad_login_res.status_code == 401
    assert "Pip couldn't recognize" in bad_login_res.data['message']
    print("  [PASS] Rejected bad login. Friendly message:", bad_login_res.data['message'])

    # 8. Logout successfully
    print("\n[TEST 8] Logout and Token invalidation...")
    user_claire = CustomUser.objects.get(username='claire_pottery')
    logout_req = factory.post('/api/accounts/logout/')
    logout_req.user = user_claire
    logout_res = LogoutView.as_view()(logout_req)
    assert logout_res.status_code == 200
    assert not Token.objects.filter(user=user_claire).exists()
    print("  [PASS] Logout successful! Auth token deleted.")

    # 9. Verify PostgreSQL records
    print("\n[TEST 9] Verifying user records in PostgreSQL craftly_db...")
    users = CustomUser.objects.filter(username__in=['claire_pottery', 'max_buyer'])
    assert users.count() == 2
    for u in users:
        print(f"  [DB RECORD] User: {u.username} | Role: {u.role} | Email: {u.email} | Staff: {u.is_staff}")

    # 10. Verify passwords are hashed
    print("\n[TEST 10] Verifying passwords are securely hashed...")
    for u in users:
        assert u.password.startswith('pbkdf2_sha256$'), "Password is NOT securely hashed!"
        print(f"  [HASHED] User '{u.username}' password hash: {u.password[:30]}...")

    # Clean up test records
    users.delete()
    print("\n" + "=" * 65)
    print("ALL 10 AUTHENTICATION & VALIDATION TESTS PASSED!")
    print("=" * 65)

if __name__ == '__main__':
    run_tests()

"""
URL patterns for Craftly Accounts API.
Supports Registration, Authentication, Profile Management,
Profile Picture Upload, and Public Profile Viewing.
"""
from django.urls import path
from .views import (
    RegisterView,
    LoginView,
    LogoutView,
    CheckAuthView,
    UserProfileView,
    ProfileImageView,
)

urlpatterns = [
    # Registration & Authentication
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', CheckAuthView.as_view(), name='check-auth'),

    # Profile Management (Viewing & Editing)
    path('profile/', UserProfileView.as_view(), name='profile-detail'),
    path('profile/picture/', ProfileImageView.as_view(), name='profile-picture'),
    path('profile/<str:username>/', UserProfileView.as_view(), name='profile-user-detail'),
]

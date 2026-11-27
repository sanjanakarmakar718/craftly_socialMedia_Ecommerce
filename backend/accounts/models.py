from django.db import models
from django.contrib.auth.models import AbstractUser

class CustomUser(AbstractUser):
    """
    Custom User Model for Craftly.
    Inherits from Django's AbstractUser to preserve secure authentication,
    password hashing, permissions, and session management.

    Supports two distinct user roles:
      - ARTIST: Small artisans, handmade creators, and independent artists.
      - CUSTOMER: Handmade enthusiasts, shoppers, and supporters of small crafts.
    """
    ROLE_CHOICES = (
        ('ARTIST', 'Artist'),
        ('CUSTOMER', 'Customer'),
    )

    # Unique email address for every user
    email = models.EmailField(unique=True, verbose_name="Email Address")

    # Full display name of the creator or customer
    full_name = models.CharField(max_length=150, blank=True, verbose_name="Full Name")

    # Account role: ARTIST or CUSTOMER
    role = models.CharField(
        max_length=10,
        choices=ROLE_CHOICES,
        default='CUSTOMER',
        verbose_name="Role"
    )

    # Creative bio / story of the artisan or customer
    bio = models.TextField(blank=True, default='', verbose_name="Bio")

    # Artisan / Customer location (e.g. "Portland, Oregon" or "Kyoto, Japan")
    location = models.CharField(max_length=100, blank=True, default='', verbose_name="Location")

    # Profile picture stored in MEDIA_ROOT/profile_pictures/
    profile_picture = models.ImageField(
        upload_to='profile_pictures/',
        blank=True,
        null=True,
        verbose_name="Profile Picture"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def is_artist(self):
        return self.role == 'ARTIST'

    @property
    def is_customer(self):
        return self.role == 'CUSTOMER'

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"

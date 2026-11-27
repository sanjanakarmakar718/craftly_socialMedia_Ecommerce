from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class Product(models.Model):
    CATEGORY_CHOICES = (
        ('ART', 'Art'),
        ('HOME_DECOR', 'Home Decor'),
        ('JEWELRY', 'Jewelry'),
        ('CLOTHING', 'Clothing'),
        ('ACCESSORIES', 'Accessories'),
        ('TOYS', 'Toys'),
        ('OTHER', 'Other'),
    )

    artist = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='products',
    )
    post = models.OneToOneField(
        'posts.Post',
        on_delete=models.CASCADE,
        related_name='product',
        blank=True,
        null=True,
    )
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True, default='')
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
    )
    image = models.ImageField(upload_to='products/')
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    is_available = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} by @{self.artist.username}"

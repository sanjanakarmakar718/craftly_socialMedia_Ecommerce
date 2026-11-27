from PIL import Image
from rest_framework import serializers

from accounts.models import CustomUser
from .models import Product


class ProductArtistSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ('id', 'username', 'full_name', 'location')


class ProductSerializer(serializers.ModelSerializer):
    artist = ProductArtistSerializer(read_only=True)
    image_url = serializers.SerializerMethodField()
    category_display = serializers.CharField(source='get_category_display', read_only=True)

    ALLOWED_IMAGE_TYPES = ('image/jpeg', 'image/jpg', 'image/png', 'image/webp')
    MAX_IMAGE_SIZE = 5 * 1024 * 1024

    class Meta:
        model = Product
        fields = (
            'id',
            'artist',
            'name',
            'description',
            'price',
            'image',
            'image_url',
            'category',
            'category_display',
            'created_at',
            'is_available',
        )
        read_only_fields = ('id', 'artist', 'image_url', 'created_at')
        extra_kwargs = {
            'image': {'required': False},
        }

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url

    def validate(self, attrs):
        if self.instance is None and not attrs.get('image'):
            raise serializers.ValidationError({'image': 'Please choose a product image.'})

        image_file = attrs.get('image')
        if image_file:
            if image_file.content_type not in self.ALLOWED_IMAGE_TYPES:
                raise serializers.ValidationError({
                    'image': 'Upload a JPG, PNG, or WEBP image.'
                })
            if image_file.size > self.MAX_IMAGE_SIZE:
                raise serializers.ValidationError({
                    'image': 'Product images must be 5 MB or smaller.'
                })
            try:
                image = Image.open(image_file)
                image.verify()
                image_file.seek(0)
            except Exception:
                raise serializers.ValidationError({
                    'image': 'Please upload a valid, uncorrupted image.'
                })

        return attrs

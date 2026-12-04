"""
Serializers for Craftly Social Media Features:
- AuthorSummarySerializer: Light author representation for cards
- CommentSerializer: Comments on posts
- PostSerializer: Craft posts with like/comment counts & interaction flags
- PostCreateSerializer: Post creation & caption update with image validation
- FollowSerializer: Following list representation
"""
from decimal import Decimal
from rest_framework import serializers
from PIL import Image
from accounts.models import CustomUser
from .models import Post, Follow, Like, Comment
from products.models import Product
from products.serializers import ProductSerializer

class AuthorSummarySerializer(serializers.ModelSerializer):
    """Lightweight author profile summary for posts, comments, and following lists."""
    profile_picture_url = serializers.SerializerMethodField()
    is_artist = serializers.BooleanField(read_only=True)

    class Meta:
        model = CustomUser
        fields = (
            'id',
            'username',
            'full_name',
            'role',
            'profile_picture_url',
            'location',
            'is_artist',
        )

    def get_profile_picture_url(self, obj):
        if obj.profile_picture:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.profile_picture.url)
            return obj.profile_picture.url
        return None


class CommentSerializer(serializers.ModelSerializer):
    """Serializer for comments on creation posts."""
    author = AuthorSummarySerializer(read_only=True)
    is_own_comment = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = (
            'id',
            'post',
            'author',
            'text',
            'created_at',
            'is_own_comment',
        )
        read_only_fields = ('id', 'author', 'created_at', 'is_own_comment')
        extra_kwargs = {
            'text': {
                'error_messages': {
                    'required': 'Please write a comment before posting.',
                    'blank': 'Comment cannot be empty.',
                }
            }
        }

    def validate_text(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Comment cannot be empty.")
        if len(cleaned) > 1000:
            raise serializers.ValidationError("Comment cannot exceed 1000 characters.")
        return cleaned

    def get_is_own_comment(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return request.user.id == obj.author_id
        return False


class PostSerializer(serializers.ModelSerializer):
    """
    Detailed serializer for Craft Posts.
    Includes author summary, like/comment counts, and current user interaction flags.
    """
    author = AuthorSummarySerializer(read_only=True)
    product = ProductSerializer(read_only=True)
    image_url = serializers.SerializerMethodField()
    likes_count = serializers.IntegerField(read_only=True)
    comments_count = serializers.IntegerField(read_only=True)
    is_liked = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    is_own_post = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = (
            'id',
            'author',
            'image',
            'image_url',
            'caption',
            'product',
            'created_at',
            'updated_at',
            'likes_count',
            'comments_count',
            'is_liked',
            'is_saved',
            'is_own_post',
        )
        read_only_fields = (
            'id',
            'author',
            'image_url',
            'created_at',
            'updated_at',
            'likes_count',
            'comments_count',
            'is_liked',
            'is_saved',
            'is_own_post',
        )

    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return None

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            # Prefetched or cached lookup
            if hasattr(obj, '_is_liked'):
                return obj._is_liked
            return obj.likes.filter(user=request.user).exists()
        return False

    def get_is_own_post(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return request.user.id == obj.author_id
        return False

    def get_is_saved(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            if hasattr(obj, '_is_saved'):
                return obj._is_saved
            return obj.saved_by.filter(user=request.user).exists()
        return False


class PostCreateUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating and updating Posts.
    Enforces that only ARTISTS can create posts and validates images.
    """
    ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB
    for_sale = serializers.BooleanField(write_only=True, required=False, default=False)
    product_name = serializers.CharField(max_length=150, required=False)
    product_description = serializers.CharField(required=False, allow_blank=True, default='')
    product_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal('0.01'),
        required=False,
    )
    product_category = serializers.ChoiceField(
        choices=Product.CATEGORY_CHOICES,
        required=False,
    )

    class Meta:
        model = Post
        fields = (
            'id',
            'image',
            'caption',
            'for_sale',
            'product_name',
            'product_description',
            'product_price',
            'product_category',
        )
        extra_kwargs = {
            'image': {
                'required': False,  # required on create, optional on patch
            }
        }

    def validate(self, attrs):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            raise serializers.ValidationError("Authentication required.")

        # On creation, check role and image presence
        if self.instance is None:
            if request.user.role != 'ARTIST':
                raise serializers.ValidationError(
                    "Only registered Artisans can publish craft posts. Customers can explore and like creations!"
                )
            if 'image' not in attrs or not attrs['image']:
                raise serializers.ValidationError({"image": "Please select an image for your craft post."})

        # Validate image if provided
        image_file = attrs.get('image')
        if image_file:
            if image_file.content_type not in self.ALLOWED_IMAGE_TYPES:
                raise serializers.ValidationError({
                    "image": "Please upload a valid image file (JPG, JPEG, PNG, or WEBP)."
                })
            if image_file.size > self.MAX_FILE_SIZE:
                raise serializers.ValidationError({
                    "image": "Image is too large! Maximum image size is 5 MB."
                })
            try:
                img = Image.open(image_file)
                img.verify()
                image_file.seek(0)
            except Exception:
                raise serializers.ValidationError({
                    "image": "Please upload a valid, uncorrupted image."
                })

        if attrs.get('for_sale', False):
            product_serializer = ProductSerializer(
                data={
                    'name': attrs.get('product_name'),
                    'description': attrs.get('product_description', ''),
                    'price': attrs.get('product_price'),
                    'category': attrs.get('product_category'),
                    'image': image_file,
                },
                context=self.context,
            )
            if not product_serializer.is_valid():
                raise serializers.ValidationError({
                    'product_details': product_serializer.errors,
                })
            self.product_serializer = product_serializer

        return attrs

    def create(self, validated_data):
        self._remove_product_input_fields(validated_data)
        author = self.context['request'].user
        post = Post.objects.create(author=author, **validated_data)
        if hasattr(self, 'product_serializer'):
            product_image = self.product_serializer.validated_data.get('image')
            if product_image:
                product_image.seek(0)
            self.product_serializer.save(artist=author, post=post)
        return post

    def update(self, instance, validated_data):
        self._remove_product_input_fields(validated_data)
        return super().update(instance, validated_data)

    @staticmethod
    def _remove_product_input_fields(validated_data):
        for field in (
            'for_sale',
            'product_name',
            'product_description',
            'product_price',
            'product_category',
        ):
            validated_data.pop(field, None)


class FollowSerializer(serializers.ModelSerializer):
    """Serializer for followed artist relationships."""
    artist = AuthorSummarySerializer(read_only=True)
    follower = AuthorSummarySerializer(read_only=True)

    class Meta:
        model = Follow
        fields = ('id', 'follower', 'artist', 'created_at')
        read_only_fields = ('id', 'follower', 'artist', 'created_at')

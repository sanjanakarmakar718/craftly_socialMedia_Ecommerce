"""
Serializers for Craftly User Accounts & Authentication.
Includes friendly, human validation messages, Django password rules,
and strict profile security (email, username, and role are immutable on edit).
"""
from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from .models import CustomUser

class UserRegistrationSerializer(serializers.ModelSerializer):
    """
    Serializer for new user registration (ARTIST or CUSTOMER).
    Includes friendly validations, Django password checks, and password hashing.
    """
    username = serializers.CharField(
        required=True,
        max_length=150,
        validators=[
            UniqueValidator(
                queryset=CustomUser.objects.all(),
                message="Oops! This username is already taken."
            )
        ],
        error_messages={
            'required': 'Please choose a username.',
            'blank': 'Please choose a username.',
        }
    )
    email = serializers.EmailField(
        required=True,
        validators=[
            UniqueValidator(
                queryset=CustomUser.objects.all(),
                message="Oops! An account with this email already exists."
            )
        ],
        error_messages={
            'required': 'Please enter a valid email address.',
            'blank': 'Please enter a valid email address.',
            'invalid': 'Please enter a valid email address.',
        }
    )
    password = serializers.CharField(
        write_only=True,
        required=True,
        min_length=6,
        error_messages={
            'required': 'Please choose a password for your account.',
            'blank': 'Please choose a password for your account.',
            'min_length': 'Password must be at least 6 characters long.',
        }
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True,
        error_messages={
            'required': 'Please confirm your password.',
            'blank': 'Please confirm your password.',
        }
    )
    role = serializers.ChoiceField(
        choices=CustomUser.ROLE_CHOICES,
        default='CUSTOMER',
        error_messages={
            'invalid_choice': 'Please select either Artist or Customer.',
        }
    )

    class Meta:
        model = CustomUser
        fields = (
            'id',
            'full_name',
            'username',
            'email',
            'location',
            'password',
            'confirm_password',
            'role',
        )
        extra_kwargs = {
            'full_name': {
                'error_messages': {
                    'required': 'Please provide your full name.',
                }
            }
        }

    def validate_username(self, value):
        cleaned_username = value.strip()
        if not cleaned_username:
            raise serializers.ValidationError("Please choose a username.")
        return cleaned_username

    def validate_email(self, value):
        cleaned_email = value.strip().lower()
        if not cleaned_email:
            raise serializers.ValidationError("Please provide your email address.")
        return cleaned_email

    def validate(self, attrs):
        """Cross-field validation: check password matching & Django password rules."""
        password = attrs.get('password')
        confirm_password = attrs.get('confirm_password')

        if password != confirm_password:
            raise serializers.ValidationError({
                'confirm_password': "Your passwords don't match!"
            })

        # Run Django's standard password validators
        temp_user = CustomUser(
            username=attrs.get('username'),
            email=attrs.get('email')
        )
        try:
            validate_password(password, user=temp_user)
        except DjangoValidationError as e:
            raise serializers.ValidationError({
                'password': e.messages[0] if e.messages else 'Password is not strong enough.'
            })

        return attrs

    def create(self, validated_data):
        """
        Create user securely using Django's hashed create_user method.
        Never allow users to assign staff or superuser permissions.
        """
        validated_data.pop('confirm_password')
        password = validated_data.pop('password')

        user = CustomUser.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=password,
            full_name=validated_data.get('full_name', ''),
            location=validated_data.get('location', ''),
            role=validated_data.get('role', 'CUSTOMER')
        )
        user.is_staff = False
        user.is_superuser = False
        user.save(update_fields=['is_staff', 'is_superuser'])
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for viewing and editing user profiles.
    Allows editing ONLY full_name, bio, and location.
    Username, email, and role are strictly read-only to prevent unauthorized modification.
    Sensitive data (passwords, staff status) are never exposed.
    """
    profile_picture_url = serializers.SerializerMethodField()
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    member_since = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = (
            'id',
            'username',
            'email',
            'full_name',
            'role',
            'role_display',
            'bio',
            'location',
            'profile_picture',
            'profile_picture_url',
            'member_since',
            'followers_count',
            'following_count',
            'posts_count',
            'is_following',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'username',
            'email',
            'role',
            'role_display',
            'profile_picture',
            'member_since',
            'followers_count',
            'following_count',
            'posts_count',
            'is_following',
            'created_at',
            'updated_at',
        )

    def get_profile_picture_url(self, obj):
        """Return full absolute or relative URL to the profile image."""
        if obj.profile_picture:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.profile_picture.url)
            return obj.profile_picture.url
        return None

    def get_member_since(self, obj):
        """Format creation date into a friendly string, e.g. 'November 2026'."""
        if obj.created_at:
            return obj.created_at.strftime('%B %Y')
        return None

    def get_followers_count(self, obj):
        return getattr(obj, 'followers_set', None).count() if hasattr(obj, 'followers_set') else 0

    def get_following_count(self, obj):
        return getattr(obj, 'following_set', None).count() if hasattr(obj, 'following_set') else 0

    def get_posts_count(self, obj):
        return getattr(obj, 'posts', None).count() if hasattr(obj, 'posts') else 0

    def get_is_following(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated and request.user.id != obj.id:
            from posts.models import Follow
            return Follow.objects.filter(follower=request.user, artist=obj).exists()
        return False

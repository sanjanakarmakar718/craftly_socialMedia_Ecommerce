"""
Views for Craftly Accounts:
- User Registration
- User Login (supports username or email)
- User Logout
- Current User Info Check
- User Profile View (Public & Private) & Edit (Self only)
- Profile Image Upload, Replace & Remove (with JPG/PNG and 2MB validation)
"""
import os
from django.conf import settings
from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from PIL import Image

from .models import CustomUser
from .serializers import UserRegistrationSerializer, UserProfileSerializer


class RegisterView(APIView):
    """
    POST /api/accounts/register/
    Registers a new Artist or Customer.
    """
    permission_classes = [AllowAny]
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def post(self, request):
        serializer = UserRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            token, _ = Token.objects.get_or_create(user=user)
            profile_data = UserProfileSerializer(user, context={'request': request}).data

            return Response({
                'success': True,
                'message': 'Yay! Your account has been created!',
                'token': token.key,
                'user': profile_data
            }, status=status.HTTP_201_CREATED)

        first_error_msg = "Please check your input."
        for field, errors in serializer.errors.items():
            if isinstance(errors, list) and len(errors) > 0:
                first_error_msg = str(errors[0])
                break
            elif isinstance(errors, dict):
                first_error_msg = str(next(iter(errors.values()))[0])
                break

        return Response({
            'success': False,
            'message': first_error_msg,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    """
    POST /api/accounts/login/
    Authenticates user with username OR email and password.
    """
    permission_classes = [AllowAny]
    parser_classes = [JSONParser, FormParser]

    def post(self, request):
        username_or_email = request.data.get('username_or_email', '').strip()
        password = request.data.get('password', '')

        if not username_or_email or not password:
            return Response({
                'success': False,
                'message': 'Please enter both your username/email and password.'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Allow user to log in with either email or username
        user_obj = None
        if '@' in username_or_email:
            try:
                user_match = CustomUser.objects.filter(email__iexact=username_or_email).first()
                if user_match:
                    user_obj = authenticate(username=user_match.username, password=password)
            except Exception:
                user_obj = None
        else:
            user_obj = authenticate(username=username_or_email, password=password)

        if user_obj is not None:
            if not user_obj.is_active:
                return Response({
                    'success': False,
                    'message': 'This account has been disabled. Please contact Craftly support.'
                }, status=status.HTTP_403_FORBIDDEN)

            token, _ = Token.objects.get_or_create(user=user_obj)
            profile_data = UserProfileSerializer(user_obj, context={'request': request}).data

            return Response({
                'success': True,
                'message': f'Welcome back, {user_obj.full_name or user_obj.username}! Ready to create?',
                'token': token.key,
                'user': profile_data
            }, status=status.HTTP_200_OK)

        return Response({
            'success': False,
            'message': "Pip couldn't recognize those login details. Try again!"
        }, status=status.HTTP_401_UNAUTHORIZED)


class LogoutView(APIView):
    """
    POST /api/accounts/logout/
    Logs out the authenticated user and deletes their auth token.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            Token.objects.filter(user=request.user).delete()
        except Exception:
            pass

        return Response({
            'success': True,
            'message': 'See you soon, crafty creator!'
        }, status=status.HTTP_200_OK)


class CheckAuthView(APIView):
    """
    GET /api/accounts/me/
    Returns current authenticated user details to preserve React session on refresh.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user, context={'request': request})
        return Response({
            'success': True,
            'user': serializer.data
        }, status=status.HTTP_200_OK)


class UserProfileView(APIView):
    """
    GET /api/accounts/profile/?username=<optional>
    GET /api/accounts/profile/<username>/
    PATCH /api/accounts/profile/
    Allows public viewing of artisan and customer profiles,
    and editing ONLY your own profile when authenticated.
    """
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def get_permissions(self):
        # Allow any visitor to view profiles; editing requires authentication
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request, username=None):
        target_username = username or request.query_params.get('username')

        if target_username:
            user = CustomUser.objects.filter(username__iexact=target_username).first()
            if not user:
                return Response({
                    'success': False,
                    'message': f"Oops! We couldn't find an artisan or user with username '@{target_username}'."
                }, status=status.HTTP_404_NOT_FOUND)
        else:
            if not request.user.is_authenticated:
                return Response({
                    'success': False,
                    'message': 'Please log in to view your profile, or specify an artisan username.'
                }, status=status.HTTP_401_UNAUTHORIZED)
            user = request.user

        serializer = UserProfileSerializer(user, context={'request': request})
        is_own_profile = bool(request.user.is_authenticated and request.user.id == user.id)

        return Response({
            'success': True,
            'is_own_profile': is_own_profile,
            'user': serializer.data
        }, status=status.HTTP_200_OK)

    def patch(self, request, username=None):
        """
        Edit current authenticated user's own profile.
        Users CANNOT edit another user's profile.
        """
        # If a username is specified in URL, prevent editing if it's not the user's own username
        if username and username.lower() != request.user.username.lower():
            return Response({
                'success': False,
                'message': 'Unauthorized. You can only edit your own Craftly profile.'
            }, status=status.HTTP_403_FORBIDDEN)

        user = request.user
        serializer = UserProfileSerializer(
            user,
            data=request.data,
            partial=True,
            context={'request': request}
        )
        if serializer.is_valid():
            updated_user = serializer.save()
            return Response({
                'success': True,
                'message': 'Yay! Your profile details have been saved!',
                'user': UserProfileSerializer(updated_user, context={'request': request}).data
            }, status=status.HTTP_200_OK)

        first_error = "Could not update profile."
        for field, errs in serializer.errors.items():
            if isinstance(errs, list) and len(errs) > 0:
                first_error = str(errs[0])
                break

        return Response({
            'success': False,
            'message': first_error,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class ProfileImageView(APIView):
    """
    POST /api/accounts/profile/picture/ - Upload or replace profile image (JPG, JPEG, PNG, max 2MB)
    DELETE /api/accounts/profile/picture/ - Remove profile image (reverts to default mascot avatar)
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    MAX_FILE_SIZE = 2 * 1024 * 1024  # 2 MB

    def post(self, request):
        image_file = request.FILES.get('profile_picture')

        if not image_file:
            return Response({
                'success': False,
                'message': 'Please select an image file to upload.'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 1. Content type check
        if image_file.content_type not in self.ALLOWED_IMAGE_TYPES:
            return Response({
                'success': False,
                'message': 'Please upload a valid image file (JPG, JPEG, or PNG).'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 2. File size check (Max 2MB)
        if image_file.size > self.MAX_FILE_SIZE:
            return Response({
                'success': False,
                'message': 'Image is too large! Maximum allowed image size is 2 MB.'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 3. Integrity check using Pillow to ensure it's not a renamed malicious file
        try:
            img = Image.open(image_file)
            img.verify()
            # Rewind file pointer after verify
            image_file.seek(0)
        except Exception:
            return Response({
                'success': False,
                'message': 'Please upload a valid, uncorrupted image file.'
            }, status=status.HTTP_400_BAD_REQUEST)

        user = request.user

        # Delete existing old profile picture from disk if it exists
        if user.profile_picture:
            try:
                old_path = user.profile_picture.path
                if os.path.exists(old_path):
                    os.remove(old_path)
            except Exception:
                pass

        user.profile_picture = image_file
        user.save()

        updated_data = UserProfileSerializer(user, context={'request': request}).data
        return Response({
            'success': True,
            'message': 'Adorable! Your new profile picture has been updated!',
            'user': updated_data
        }, status=status.HTTP_200_OK)

    def delete(self, request):
        user = request.user
        if user.profile_picture:
            try:
                old_path = user.profile_picture.path
                if os.path.exists(old_path):
                    os.remove(old_path)
            except Exception:
                pass
            user.profile_picture = None
            user.save()

        updated_data = UserProfileSerializer(user, context={'request': request}).data
        return Response({
            'success': True,
            'message': 'Profile picture removed. Mascot avatar restored!',
            'user': updated_data
        }, status=status.HTTP_200_OK)

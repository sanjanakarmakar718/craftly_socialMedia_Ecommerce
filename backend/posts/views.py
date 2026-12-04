"""
Views for Craftly Social Media Features:
- Posts CRUD (Artist creation, public viewing, owner edit/delete)
- Creations Gallery by artist
- Social Feed (followed artists)
- Explore (trending & recent public posts)
- Likes (like/unlike toggle)
- Saved posts (save/unsave toggle and personal list)
- Comments (list, add, delete own)
- Following (follow/unfollow artist, followers/following lists)
"""
import os
from django.db.models import Prefetch, Q
from django.db.models.deletion import ProtectedError
from django.db import transaction
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.pagination import PageNumberPagination

from accounts.models import CustomUser
from orders.models import OrderItem
from products.models import Product
from .models import Post, Follow, Like, SavedPost, Comment
from .serializers import (
    PostSerializer,
    PostCreateUpdateSerializer,
    CommentSerializer,
    FollowSerializer,
    AuthorSummarySerializer,
)


class StandardResultsSetPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = 'page_size'
    max_page_size = 50


class PostListCreateView(APIView):
    """
    GET /api/posts/ - List recent craft posts
    POST /api/posts/ - Create a new craft post (ARTISTS only)
    """
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    pagination_class = StandardResultsSetPagination

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request):
        posts = Post.objects.select_related(
            'author',
            'product',
            'product__artist',
        ).prefetch_related('likes', 'comments').all()
        paginator = self.pagination_class()
        page = paginator.paginate_queryset(posts, request)
        serializer = PostSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        if request.user.role != 'ARTIST':
            return Response({
                'success': False,
                'message': 'Only registered Artisans can publish craft posts. Customers can explore and like creations!'
            }, status=status.HTTP_403_FORBIDDEN)

        serializer = PostCreateUpdateSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            with transaction.atomic():
                post = serializer.save()
            detailed_data = PostSerializer(post, context={'request': request}).data
            return Response({
                'success': True,
                'message': 'Yay! Your handmade creation is now live on Craftly! ✨',
                'post': detailed_data
            }, status=status.HTTP_201_CREATED)

        first_err = "Could not publish post."
        for field, errs in serializer.errors.items():
            if isinstance(errs, list) and len(errs) > 0:
                first_err = str(errs[0])
                break

        return Response({
            'success': False,
            'message': first_err,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class PostDetailView(APIView):
    """
    GET /api/posts/<id>/ - View post details
    PATCH /api/posts/<id>/ - Edit post caption (Owner only)
    DELETE /api/posts/<id>/ - Delete post (Owner only)
    """
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_object(self, pk):
        try:
            return Post.objects.select_related(
                'author',
                'product',
                'product__artist',
            ).prefetch_related('likes', 'comments').get(pk=pk)
        except Post.DoesNotExist:
            return None

    def get(self, request, pk):
        post = self.get_object(pk)
        if not post:
            return Response({
                'success': False,
                'message': 'Post not found.'
            }, status=status.HTTP_404_NOT_FOUND)
        serializer = PostSerializer(post, context={'request': request})
        return Response({
            'success': True,
            'post': serializer.data
        }, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        post = self.get_object(pk)
        if not post:
            return Response({
                'success': False,
                'message': 'Post not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        if post.author_id != request.user.id:
            return Response({
                'success': False,
                'message': 'Unauthorized. You can only edit your own creations.'
            }, status=status.HTTP_403_FORBIDDEN)

        serializer = PostCreateUpdateSerializer(
            post,
            data=request.data,
            partial=True,
            context={'request': request}
        )
        if serializer.is_valid():
            updated_post = serializer.save()
            return Response({
                'success': True,
                'message': 'Your creation caption has been updated! ✨',
                'post': PostSerializer(updated_post, context={'request': request}).data
            }, status=status.HTTP_200_OK)

        return Response({
            'success': False,
            'message': 'Could not update post.',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        post_image_name = None
        post_storage = None
        product_image_name = None
        product_storage = None

        with transaction.atomic():
            post = Post.objects.select_for_update().filter(pk=pk).first()
            if not post:
                return Response({
                    'success': False,
                    'message': 'Post not found.'
                }, status=status.HTTP_404_NOT_FOUND)

            if post.author_id != request.user.id:
                return Response({
                    'success': False,
                    'message': 'Unauthorized. You can only delete your own creations.'
                }, status=status.HTTP_403_FORBIDDEN)

            # Check for a linked product before deleting the post.
            # If the product is referenced by existing orders, unlink it (post=None)
            # so order history and product records stay completely intact.
            product = Product.objects.select_for_update().filter(post=post).first()
            if product:
                has_orders = OrderItem.objects.filter(product=product).exists()
                if has_orders:
                    product.post = None
                    product.save(update_fields=['post'])
                elif product.image:
                    product_image_name = product.image.name
                    product_storage = product.image.storage

            if post.image:
                post_image_name = post.image.name
                post_storage = post.image.storage

            try:
                post.delete()
            except ProtectedError:
                return Response({
                    'success': False,
                    'message': 'This post cannot be deleted because a linked product is part of an existing order.'
                }, status=status.HTTP_409_CONFLICT)

        # Clean up stored image files only after the database transaction succeeds.
        for storage, image_name in (
            (post_storage, post_image_name),
            (product_storage, product_image_name if product_image_name != post_image_name else None),
        ):
            if storage and image_name:
                try:
                    storage.delete(image_name)
                except Exception:
                    pass

        return Response({
            'success': True,
            'message': 'Post deleted successfully.'
        }, status=status.HTTP_200_OK)


class UserCreationsView(APIView):
    """
    GET /api/posts/user/<username>/ - List all creations by a specific artisan
    """
    permission_classes = [AllowAny]

    def get(self, request, username):
        target_user = CustomUser.objects.filter(username__iexact=username).first()
        if not target_user:
            return Response({
                'success': False,
                'message': 'Artisan not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        posts = Post.objects.filter(author=target_user).select_related(
            'author',
            'product',
            'product__artist',
        ).prefetch_related('likes', 'comments')
        serializer = PostSerializer(posts, many=True, context={'request': request})
        return Response({
            'success': True,
            'count': posts.count(),
            'posts': serializer.data
        }, status=status.HTTP_200_OK)


class FeedView(APIView):
    """
    GET /api/posts/feed/ - Display posts from artists followed by the logged-in user
    """
    permission_classes = [IsAuthenticated]
    pagination_class = StandardResultsSetPagination

    def get(self, request):
        # Artists followed by current user
        followed_artist_ids = Follow.objects.filter(
            follower=request.user
        ).values_list('artist_id', flat=True)

        posts = Post.objects.filter(
            author_id__in=followed_artist_ids
        ).select_related(
            'author',
            'product',
            'product__artist',
        ).prefetch_related('likes', 'comments').all()

        paginator = self.pagination_class()
        page = paginator.paginate_queryset(posts, request)
        serializer = PostSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)


class ExploreView(APIView):
    """
    GET /api/posts/explore/?search=<query> - Public explore page
    """
    permission_classes = [AllowAny]
    pagination_class = StandardResultsSetPagination

    def get(self, request):
        query = request.query_params.get('search', '').strip()
        posts = Post.objects.select_related(
            'author',
            'product',
            'product__artist',
        ).prefetch_related('likes', 'comments').all()

        if query:
            posts = posts.filter(
                Q(caption__icontains=query) |
                Q(author__username__icontains=query) |
                Q(author__full_name__icontains=query)
            )

        paginator = self.pagination_class()
        page = paginator.paginate_queryset(posts, request)
        serializer = PostSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)


class LikeToggleView(APIView):
    """
    POST /api/posts/<id>/like/ - Toggle like/unlike on a post
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            post = Post.objects.get(pk=pk)
        except Post.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Post not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        like_instance = Like.objects.filter(user=request.user, post=post).first()
        if like_instance:
            like_instance.delete()
            return Response({
                'success': True,
                'liked': False,
                'likes_count': post.likes_count,
                'message': 'Unliked'
            }, status=status.HTTP_200_OK)
        else:
            Like.objects.create(user=request.user, post=post)
            return Response({
                'success': True,
                'liked': True,
                'likes_count': post.likes_count,
                'message': 'Liked! 💖'
            }, status=status.HTTP_200_OK)


class SavePostToggleView(APIView):
    """
    POST /api/posts/<id>/save/ - Toggle save/unsave on a post
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            post = Post.objects.get(pk=pk)
        except Post.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Post not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        saved_post = SavedPost.objects.filter(user=request.user, post=post).first()
        if saved_post:
            saved_post.delete()
            is_saved = False
            message = 'Post removed from your saved posts.'
        else:
            SavedPost.objects.get_or_create(user=request.user, post=post)
            is_saved = True
            message = 'Post added to your saved posts!'

        return Response({
            'success': True,
            'is_saved': is_saved,
            'message': message
        }, status=status.HTTP_200_OK)


class SavedPostsView(APIView):
    """
    GET /api/posts/saved/ - List posts saved by the authenticated user
    """
    permission_classes = [IsAuthenticated]
    pagination_class = StandardResultsSetPagination

    def get(self, request):
        posts = Post.objects.filter(
            saved_by__user=request.user
        ).select_related(
            'author',
            'product',
            'product__artist',
        ).prefetch_related(
            'likes',
            'comments'
        ).order_by('-saved_by__created_at')

        paginator = self.pagination_class()
        page = paginator.paginate_queryset(posts, request)
        serializer = PostSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)


class CommentListCreateView(APIView):
    """
    GET /api/posts/<id>/comments/ - List comments on a post
    POST /api/posts/<id>/comments/ - Add a comment to a post
    """
    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request, pk):
        try:
            post = Post.objects.get(pk=pk)
        except Post.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Post not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        comments = post.comments.select_related('author').all()
        serializer = CommentSerializer(comments, many=True, context={'request': request})
        return Response({
            'success': True,
            'count': comments.count(),
            'comments': serializer.data
        }, status=status.HTTP_200_OK)

    def post(self, request, pk):
        try:
            post = Post.objects.get(pk=pk)
        except Post.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Post not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        text = request.data.get('text', '').strip()
        if not text:
            return Response({
                'success': False,
                'message': 'Comment text cannot be empty.'
            }, status=status.HTTP_400_BAD_REQUEST)

        if len(text) > 1000:
            return Response({
                'success': False,
                'message': 'Comment is too long (maximum 1000 characters).'
            }, status=status.HTTP_400_BAD_REQUEST)

        comment = Comment.objects.create(
            post=post,
            author=request.user,
            text=text
        )
        return Response({
            'success': True,
            'message': 'Comment added! 💬',
            'comment': CommentSerializer(comment, context={'request': request}).data,
            'comments_count': post.comments_count
        }, status=status.HTTP_201_CREATED)


class CommentDetailView(APIView):
    """
    DELETE /api/posts/comments/<id>/ - Delete own comment
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        try:
            comment = Comment.objects.get(pk=pk)
        except Comment.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Comment not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        if comment.author_id != request.user.id:
            return Response({
                'success': False,
                'message': 'Unauthorized. You can only delete your own comments.'
            }, status=status.HTTP_403_FORBIDDEN)

        post = comment.post
        comment.delete()
        return Response({
            'success': True,
            'message': 'Comment deleted successfully.',
            'comments_count': post.comments_count
        }, status=status.HTTP_200_OK)


class FollowToggleView(APIView):
    """
    POST /api/posts/follow/<username>/ - Toggle follow/unfollow on an Artist
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, username):
        target_artist = CustomUser.objects.filter(username__iexact=username).first()
        if not target_artist:
            return Response({
                'success': False,
                'message': 'Artisan not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        if target_artist.id == request.user.id:
            return Response({
                'success': False,
                'message': 'You cannot follow yourself!'
            }, status=status.HTTP_400_BAD_REQUEST)

        if target_artist.role != 'ARTIST':
            return Response({
                'success': False,
                'message': 'Only registered Artisans can be followed.'
            }, status=status.HTTP_400_BAD_REQUEST)

        follow_instance = Follow.objects.filter(
            follower=request.user,
            artist=target_artist
        ).first()

        if follow_instance:
            follow_instance.delete()
            return Response({
                'success': True,
                'is_following': False,
                'followers_count': target_artist.followers_set.count(),
                'message': f'You unfollowed @{target_artist.username}.'
            }, status=status.HTTP_200_OK)
        else:
            Follow.objects.create(follower=request.user, artist=target_artist)
            return Response({
                'success': True,
                'is_following': True,
                'followers_count': target_artist.followers_set.count(),
                'message': f'You are now following @{target_artist.username}! 🌸'
            }, status=status.HTTP_200_OK)


class FollowingListView(APIView):
    """
    GET /api/posts/following/ - List all artists followed by current user
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        follows = Follow.objects.filter(follower=request.user).select_related('artist')
        artists = [f.artist for f in follows]
        serializer = AuthorSummarySerializer(artists, many=True, context={'request': request})
        return Response({
            'success': True,
            'count': len(artists),
            'following': serializer.data
        }, status=status.HTTP_200_OK)

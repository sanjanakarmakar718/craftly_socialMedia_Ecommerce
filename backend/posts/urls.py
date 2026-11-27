"""
URL configuration for Craftly Posts & Social Features API.
"""
from django.urls import path
from .views import (
    PostListCreateView,
    PostDetailView,
    UserCreationsView,
    FeedView,
    ExploreView,
    LikeToggleView,
    SavePostToggleView,
    SavedPostsView,
    CommentListCreateView,
    CommentDetailView,
    FollowToggleView,
    FollowingListView,
)

urlpatterns = [
    # Feed & Explore
    path('feed/', FeedView.as_view(), name='posts-feed'),
    path('explore/', ExploreView.as_view(), name='posts-explore'),
    path('following/', FollowingListView.as_view(), name='following-list'),
    path('saved/', SavedPostsView.as_view(), name='saved-posts'),

    # Posts CRUD
    path('', PostListCreateView.as_view(), name='post-list-create'),
    path('<int:pk>/', PostDetailView.as_view(), name='post-detail'),
    path('user/<str:username>/', UserCreationsView.as_view(), name='user-creations'),

    # Likes & Comments
    path('<int:pk>/like/', LikeToggleView.as_view(), name='post-like-toggle'),
    path('<int:pk>/save/', SavePostToggleView.as_view(), name='post-save-toggle'),
    path('<int:pk>/comments/', CommentListCreateView.as_view(), name='post-comments'),
    path('comments/<int:pk>/', CommentDetailView.as_view(), name='comment-detail'),

    # Following
    path('follow/<str:username>/', FollowToggleView.as_view(), name='follow-toggle'),
]

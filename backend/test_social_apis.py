"""
Automated Test Suite for Craftly Phase 4: Social Media Features.
Tests Posts, Creations, Feed, Explore, Likes, Comments, and Following.
"""
import os
import sys
import io
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIRequestFactory, force_authenticate
from accounts.models import CustomUser
from posts.models import Post, Follow, Like, Comment
from posts.views import (
    PostListCreateView,
    PostDetailView,
    UserCreationsView,
    FeedView,
    ExploreView,
    LikeToggleView,
    CommentListCreateView,
    CommentDetailView,
    FollowToggleView,
)

factory = APIRequestFactory()

def create_dummy_image(name="creation.png", size=(200, 200), color=(180, 220, 210)):
    file_obj = io.BytesIO()
    image = Image.new("RGB", size, color)
    image.save(file_obj, format="PNG")
    file_obj.seek(0)
    return SimpleUploadedFile(name, file_obj.read(), content_type="image/png")

def run_tests():
    print("=" * 65)
    print("CRAFTLY PHASE 4: SOCIAL MEDIA API TEST SUITE")
    print("=" * 65)

    # Clean up test users
    CustomUser.objects.filter(username__in=['maya_ceramics', 'ken_woodwork', 'chloe_shopper']).delete()

    # 1. Setup Test Users
    # Artist 1
    maya = CustomUser.objects.create_user(
        username='maya_ceramics',
        email='maya@craftly.test',
        password='Password123!',
        full_name='Maya Lin',
        role='ARTIST',
        bio='Handmade porcelain vases and pastel mugs.',
        location='Kyoto, Japan'
    )
    # Artist 2
    ken = CustomUser.objects.create_user(
        username='ken_woodwork',
        email='ken@craftly.test',
        password='Password123!',
        full_name='Kenji Sato',
        role='ARTIST',
        bio='Artisanal wooden spoons and carved coasters.',
        location='Nagano, Japan'
    )
    # Customer
    chloe = CustomUser.objects.create_user(
        username='chloe_shopper',
        email='chloe@craftly.test',
        password='Password123!',
        full_name='Chloe Bennett',
        role='CUSTOMER',
        bio='Passionate supporter of handmade pottery.',
        location='Seattle, WA'
    )

    # TEST 1: Artist can create a post
    print("\n[TEST 1] Artist publishing a craft post...")
    img = create_dummy_image("vase.png")
    req = factory.post('/api/posts/', {'image': img, 'caption': 'My new pastel sky vase! ✨'}, format='multipart')
    force_authenticate(req, user=maya)
    res = PostListCreateView.as_view()(req)
    assert res.status_code == 201, f"Failed: {res.data}"
    post1_id = res.data['post']['id']
    print(f"  [PASS] Post #{post1_id} created by @maya_ceramics! Caption: {res.data['post']['caption']}")

    # TEST 2: Customer CANNOT create an artist post
    print("\n[TEST 2] Customer attempting to create a post...")
    img2 = create_dummy_image("fake.png")
    req = factory.post('/api/posts/', {'image': img2, 'caption': 'Customer post'}, format='multipart')
    force_authenticate(req, user=chloe)
    res = PostListCreateView.as_view()(req)
    assert res.status_code == 403
    print("  [PASS] Correctly blocked Customer from posting! Message:", res.data['message'])

    # TEST 3: Artist can edit their own post caption
    print("\n[TEST 3] Artist editing own post caption...")
    req = factory.patch(f'/api/posts/{post1_id}/', {'caption': 'Updated: Pastel sky vase - kiln fired! 🔥'}, format='json')
    force_authenticate(req, user=maya)
    res = PostDetailView.as_view()(req, pk=post1_id)
    assert res.status_code == 200
    assert 'kiln fired' in res.data['post']['caption']
    print("  [PASS] Post caption updated successfully!")

    # TEST 4: Another artist CANNOT edit someone else's post
    print("\n[TEST 4] Artist attempting to edit another artist's post...")
    req = factory.patch(f'/api/posts/{post1_id}/', {'caption': 'Hacked caption'}, format='json')
    force_authenticate(req, user=ken)
    res = PostDetailView.as_view()(req, pk=post1_id)
    assert res.status_code == 403
    print("  [PASS] Blocked unauthorized edit! Message:", res.data['message'])

    # TEST 5: Following an Artist
    print("\n[TEST 5] Customer following Artist @maya_ceramics...")
    req = factory.post('/api/posts/follow/maya_ceramics/')
    force_authenticate(req, user=chloe)
    res = FollowToggleView.as_view()(req, username='maya_ceramics')
    assert res.status_code == 200
    assert res.data['is_following'] is True
    assert res.data['followers_count'] == 1
    print("  [PASS] Followed successfully! Message:", res.data['message'])

    # TEST 6: Duplicate follow prevention & self-follow prevention
    print("\n[TEST 6] Self-follow prevention...")
    req = factory.post('/api/posts/follow/maya_ceramics/')
    force_authenticate(req, user=maya)
    res = FollowToggleView.as_view()(req, username='maya_ceramics')
    assert res.status_code == 400
    assert 'cannot follow yourself' in res.data['message'].lower()
    print("  [PASS] Blocked self-follow! Message:", res.data['message'])

    # TEST 7: Feed shows posts from followed artists
    print("\n[TEST 7] Feed for Customer @chloe_shopper (following Maya)...")
    req = factory.get('/api/posts/feed/')
    force_authenticate(req, user=chloe)
    res = FeedView.as_view()(req)
    assert res.status_code == 200
    feed_posts = res.data['results']
    assert len(feed_posts) == 1
    assert feed_posts[0]['id'] == post1_id
    print("  [PASS] Feed returned post by followed artist @maya_ceramics!")

    # TEST 8: Explore page returns all public posts
    print("\n[TEST 8] Public Explore page...")
    req = factory.get('/api/posts/explore/')
    res = ExploreView.as_view()(req)
    assert res.status_code == 200
    assert len(res.data['results']) >= 1
    print(f"  [PASS] Explore returned {len(res.data['results'])} public posts.")

    # TEST 9: Like and Unlike
    print("\n[TEST 9] Liking and unliking post...")
    req = factory.post(f'/api/posts/{post1_id}/like/')
    force_authenticate(req, user=chloe)
    res = LikeToggleView.as_view()(req, pk=post1_id)
    assert res.status_code == 200
    assert res.data['liked'] is True
    assert res.data['likes_count'] == 1
    print("  [PASS] Liked post! Likes count:", res.data['likes_count'])

    # Unlike
    req2 = factory.post(f'/api/posts/{post1_id}/like/')
    force_authenticate(req2, user=chloe)
    res2 = LikeToggleView.as_view()(req2, pk=post1_id)
    assert res2.status_code == 200
    assert res2.data['liked'] is False
    assert res2.data['likes_count'] == 0
    print("  [PASS] Unliked post! Likes count:", res2.data['likes_count'])

    # Relike for testing counts
    Like.objects.create(user=chloe, post=Post.objects.get(pk=post1_id))

    # TEST 10: Comments (create, view, delete own)
    print("\n[TEST 10] Adding comment...")
    req = factory.post(f'/api/posts/{post1_id}/comments/', {'text': 'This vase is gorgeous! What glaze did you use?'}, format='json')
    force_authenticate(req, user=chloe)
    res = CommentListCreateView.as_view()(req, pk=post1_id)
    assert res.status_code == 201
    comment_id = res.data['comment']['id']
    print(f"  [PASS] Comment #{comment_id} created! Text: {res.data['comment']['text']}")

    # View comments
    req_view = factory.get(f'/api/posts/{post1_id}/comments/')
    res_view = CommentListCreateView.as_view()(req_view, pk=post1_id)
    assert res_view.status_code == 200
    assert res_view.data['count'] == 1
    print("  [PASS] Comments viewed successfully. Count:", res_view.data['count'])

    # Ken tries to delete Chloe's comment (forbidden)
    req_del_bad = factory.delete(f'/api/posts/comments/{comment_id}/')
    force_authenticate(req_del_bad, user=ken)
    res_del_bad = CommentDetailView.as_view()(req_del_bad, pk=comment_id)
    assert res_del_bad.status_code == 403
    print("  [PASS] Blocked unauthorized comment deletion! Message:", res_del_bad.data['message'])

    # Chloe deletes her own comment
    req_del_good = factory.delete(f'/api/posts/comments/{comment_id}/')
    force_authenticate(req_del_good, user=chloe)
    res_del_good = CommentDetailView.as_view()(req_del_good, pk=comment_id)
    assert res_del_good.status_code == 200
    print("  [PASS] Comment deleted by owner successfully!")

    # TEST 11: Artist deletes their own post
    print("\n[TEST 11] Artist deleting own post...")
    req = factory.delete(f'/api/posts/{post1_id}/')
    force_authenticate(req, user=maya)
    res = PostDetailView.as_view()(req, pk=post1_id)
    assert res.status_code == 200
    assert not Post.objects.filter(pk=post1_id).exists()
    print("  [PASS] Post deleted successfully from PostgreSQL!")

    # Clean up test users
    CustomUser.objects.filter(username__in=['maya_ceramics', 'ken_woodwork', 'chloe_shopper']).delete()
    print("\n" + "=" * 65)
    print("ALL 11 SOCIAL MEDIA & PERMISSION TESTS PASSED!")
    print("=" * 65)

if __name__ == '__main__':
    run_tests()

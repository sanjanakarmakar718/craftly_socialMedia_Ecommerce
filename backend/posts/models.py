"""
Models for Craftly Social Media Features:
- Post: Handmade creations shared by Artists
- Follow: Following relationships between users and artists
- Like: Post likes
- SavedPost: Posts bookmarked by users
- Comment: Post comments
"""
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError

class Post(models.Model):
    """
    Handmade craft post shared by an Artist.
    Contains creation image, caption, and timestamp.
    """
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='posts',
        verbose_name="Artisan / Author"
    )
    image = models.ImageField(
        upload_to='posts/',
        verbose_name="Creation Image"
    )
    caption = models.TextField(
        max_length=2200,
        blank=True,
        default='',
        verbose_name="Caption / Story"
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Craft Post"
        verbose_name_plural = "Craft Posts"

    @property
    def likes_count(self):
        return self.likes.count()

    @property
    def comments_count(self):
        return self.comments.count()

    def __str__(self):
        return f"Post by @{self.author.username} on {self.created_at.strftime('%Y-%m-%d')}"


class Follow(models.Model):
    """
    Follow relationship: A user (Customer or Artist) follows an Artist.
    """
    follower = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='following_set',
        verbose_name="Follower"
    )
    artist = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='followers_set',
        verbose_name="Followed Artist"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['follower', 'artist'],
                name='unique_follower_artist'
            )
        ]
        verbose_name = "Follow Relationship"
        verbose_name_plural = "Follow Relationships"

    def clean(self):
        if self.follower_id == self.artist_id:
            raise ValidationError("You cannot follow yourself.")
        if self.artist and self.artist.role != 'ARTIST':
            raise ValidationError("Only Artist accounts can be followed.")

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"@{self.follower.username} follows @{self.artist.username}"


class Like(models.Model):
    """
    Like on an artist's creation post.
    Enforces that a user can like a post only once.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='post_likes',
        verbose_name="User"
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='likes',
        verbose_name="Post"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'post'],
                name='unique_user_post_like'
            )
        ]
        verbose_name = "Post Like"
        verbose_name_plural = "Post Likes"

    def __str__(self):
        return f"@{self.user.username} liked Post #{self.post_id}"


class SavedPost(models.Model):
    """
    A bookmark connecting a user to a post they want to revisit.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='saved_posts',
        verbose_name="User"
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='saved_by',
        verbose_name="Post"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'post'],
                name='unique_user_saved_post'
            )
        ]
        verbose_name = "Saved Post"
        verbose_name_plural = "Saved Posts"

    def __str__(self):
        return f"@{self.user.username} saved Post #{self.post_id}"


class Comment(models.Model):
    """
    Comment on an artisan's post.
    """
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='comments',
        verbose_name="Post"
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='post_comments',
        verbose_name="Comment Author"
    )
    text = models.TextField(
        max_length=1000,
        verbose_name="Comment Text"
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']
        verbose_name = "Comment"
        verbose_name_plural = "Comments"

    def __str__(self):
        return f"Comment by @{self.author.username} on Post #{self.post_id}"

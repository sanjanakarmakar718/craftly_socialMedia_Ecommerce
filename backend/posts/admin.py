from django.contrib import admin
from .models import Post, Follow, Like, SavedPost, Comment

@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ('id', 'author', 'caption_preview', 'created_at', 'likes_count', 'comments_count')
    list_filter = ('created_at',)
    search_fields = ('author__username', 'caption')

    def caption_preview(self, obj):
        return (obj.caption[:45] + '...') if len(obj.caption) > 45 else obj.caption

@admin.register(Follow)
class FollowAdmin(admin.ModelAdmin):
    list_display = ('id', 'follower', 'artist', 'created_at')
    search_fields = ('follower__username', 'artist__username')

@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'post', 'created_at')
    search_fields = ('user__username',)


@admin.register(SavedPost)
class SavedPostAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'post', 'created_at')
    search_fields = ('user__username', 'post__author__username')


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('id', 'author', 'post', 'text_preview', 'created_at')
    search_fields = ('author__username', 'text')

    def text_preview(self, obj):
        return (obj.text[:45] + '...') if len(obj.text) > 45 else obj.text

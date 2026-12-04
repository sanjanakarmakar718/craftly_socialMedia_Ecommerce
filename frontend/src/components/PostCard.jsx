import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import ModalOverlay from './ModalOverlay';
import { deletePost, toggleLike, toggleSavedPost } from '../services/api';

/**
 * PostCard Component
 * Reusable card for displaying a craft post in Feed, Explore, and Profile galleries.
 * Shows: author info, creation image, caption, like/comment counts, and date.
 *
 * Props:
 * - post: Post object from backend
 * - currentUser: Currently logged-in user (or null)
 * - onOpenDetail: Function called when clicking the post to view full detail
 * - onAuthorClick: Function called when clicking the author's name/avatar
 * - compact: Boolean for smaller grid display (Explore/Gallery mode)
 */
export default function PostCard({
  post,
  currentUser,
  onOpenDetail,
  onAuthorClick,
  onViewProduct,
  onSavedChange,
  onPostDeleted,
  compact = false,
}) {
  const [liked, setLiked] = useState(post.is_liked || false);
  const [likesCount, setLikesCount] = useState(post.likes_count || 0);
  const [likeLoading, setLikeLoading] = useState(false);
  const [saved, setSaved] = useState(post.is_saved || false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const isOwner = Boolean(
    currentUser && post.author && currentUser.username === post.author.username
  );

  useEffect(() => {
    setSaved(Boolean(post.is_saved));
  }, [post.is_saved]);

  // Format the post date in a friendly way
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Handle like/unlike toggle
  const handleLike = async (e) => {
    e.stopPropagation();
    if (!currentUser || likeLoading) return;
    setLikeLoading(true);

    const result = await toggleLike(post.id);
    if (result.ok && result.data.success) {
      setLiked(result.data.liked);
      setLikesCount(result.data.likes_count);
    }
    setLikeLoading(false);
  };

  const handleSave = async (e) => {
    e.stopPropagation();
    if (!currentUser || saveLoading) return;
    setSaveLoading(true);

    const result = await toggleSavedPost(post.id);
    if (result.ok && result.data.success) {
      setSaved(result.data.is_saved);
      onSavedChange && onSavedChange(post.id, result.data.is_saved);
    }
    setSaveLoading(false);
  };

  const handleConfirmDelete = async () => {
    if (!isOwner || deleteLoading) return;
    setDeleteLoading(true);
    setDeleteError('');
    const result = await deletePost(post.id);
    setDeleteLoading(false);

    if (result.ok && result.data.success) {
      setShowDeleteConfirm(false);
      onPostDeleted && onPostDeleted(post.id, result.data.message || 'Post deleted successfully.');
    } else {
      setDeleteError(result.data?.message || 'Could not delete this post.');
    }
  };

  return (
    <div
      className={`post-card ${compact ? 'post-card-compact' : ''}`}
      onClick={() => onOpenDetail && onOpenDetail(post)}
    >
      {/* Author Header (hidden in compact mode) */}
      {!compact && (
        <div className="post-card-header">
          <div
            className="post-author-info"
            onClick={(e) => {
              e.stopPropagation();
              onAuthorClick && onAuthorClick(post.author.username);
            }}
          >
            <div className="post-author-avatar">
              {post.author.profile_picture_url ? (
                <img src={post.author.profile_picture_url} alt={post.author.username} />
              ) : (
                <PipMascot pose="frame" size={36} />
              )}
            </div>
            <div>
              <div className="post-author-name">
                {post.author.full_name || post.author.username}
              </div>
              <div className="post-author-handle">@{post.author.username}</div>
              {post.author.location && (
                <div className="post-author-location">{post.author.location}</div>
              )}
            </div>
          </div>
          <div className="post-header-meta">
            <div className="post-date">{formatDate(post.created_at)}</div>
            {isOwner && (
              <button
                type="button"
                className="post-card-delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteError('');
                  setShowDeleteConfirm(true);
                }}
                title="Delete post"
                aria-label="Delete post"
              >
                🗑️ Delete
              </button>
            )}
          </div>
        </div>
      )}

      {/* Post Image */}
      <div className="post-card-image-wrapper">
        <img
          src={post.image_url}
          alt={post.caption || 'Handmade creation'}
          className="post-card-image"
          loading="lazy"
        />

        <div className={`post-kind-badge ${post.product ? 'post-kind-sale' : 'post-kind-sharing'}`}>
          <span>{post.product ? 'For sale' : 'Just sharing'}</span>
          {post.product && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onViewProduct && onViewProduct(post.product.id);
              }}
            >
              View product
            </button>
          )}
        </div>

        {currentUser && (
          <button
            type="button"
            className={`post-save-btn ${saved ? 'post-save-btn-active' : ''}`}
            onClick={handleSave}
            disabled={saveLoading}
            aria-label={saved ? 'Remove from saved posts' : 'Save post'}
            title={saved ? 'Remove from saved posts' : 'Save post'}
          >
            {saved ? '🔖' : '🏷️'}
          </button>
        )}

        {/* Compact overlay with like count and owner delete */}
        {compact && (
          <div className="post-compact-overlay">
            <span className="compact-stat">
              {liked ? '💖' : '🤍'} {likesCount}
            </span>
            <span className="compact-stat">
              💬 {post.comments_count || 0}
            </span>
            {isOwner && (
              <button
                type="button"
                className="post-compact-delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteError('');
                  setShowDeleteConfirm(true);
                }}
                title="Delete post"
                aria-label="Delete post"
              >
                🗑️
              </button>
            )}
          </div>
        )}
      </div>

      {/* Post Actions & Caption (hidden in compact mode) */}
      {!compact && (
        <div className="post-card-body">
          {/* Like, Comment, Date Row */}
          <div className="post-actions-row">
            <div className="post-action-buttons">
              <button
                className={`post-action-btn like-btn ${liked ? 'liked' : ''}`}
                onClick={handleLike}
                disabled={!currentUser || likeLoading}
                title={currentUser ? (liked ? 'Unlike' : 'Like') : 'Log in to like'}
              >
                {liked ? '💖' : '🤍'} {likesCount}
              </button>
              <button
                className="post-action-btn comment-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDetail && onOpenDetail(post);
                }}
                title="View comments"
              >
                💬 {post.comments_count || 0}
              </button>
            </div>
          </div>

          {/* Caption */}
          {post.caption && (
            <div className="post-caption">
              <span
                className="post-caption-author"
                onClick={(e) => {
                  e.stopPropagation();
                  onAuthorClick && onAuthorClick(post.author.username);
                }}
              >
                @{post.author.username}
              </span>{' '}
              {post.caption.length > 150
                ? post.caption.substring(0, 150) + '...'
                : post.caption}
            </div>
          )}
        </div>
      )}

      {showDeleteConfirm && (
        <div onClick={(e) => e.stopPropagation()}>
          <ModalOverlay onClose={() => !deleteLoading && setShowDeleteConfirm(false)}>
            <div
              className="modal-dialog-card confirm-dialog-card"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`delete-post-title-${post.id}`}
            >
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => !deleteLoading && setShowDeleteConfirm(false)}
                aria-label="Close"
              >
                ✕
              </button>
              <div className="confirm-dialog-content">
                <PipMascot pose="confused" size={88} />
                <h2 id={`delete-post-title-${post.id}`}>Delete this post?</h2>
                <p>
                  This will remove the post from Craftly along with its likes, comments, and bookmarks.
                  {post.product ? ' Any product linked to existing customer orders will stay safe.' : ''}
                </p>
                {deleteError && <div className="alert-box alert-error">{deleteError}</div>}
                <div className="confirm-dialog-actions">
                  <button
                    type="button"
                    className="nav-btn nav-btn-ghost"
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={deleteLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="nav-btn order-cancel-confirm-button"
                    onClick={handleConfirmDelete}
                    disabled={deleteLoading}
                  >
                    {deleteLoading ? 'Deleting...' : 'Yes, Delete Post'}
                  </button>
                </div>
              </div>
            </div>
          </ModalOverlay>
        </div>
      )}
    </div>
  );
}

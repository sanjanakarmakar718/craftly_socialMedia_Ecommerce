import React, { useState, useEffect } from 'react';
import PipMascot from '../assets/PipMascot';
import ModalOverlay from './ModalOverlay';
import {
  getPostDetail,
  getComments,
  addComment,
  deleteComment,
  toggleLike,
  toggleSavedPost,
  updatePost,
  deletePost,
} from '../services/api';

/**
 * PostDetailModal Component
 * Full post view with image, comments list, add comment form, like button, author info.
 * Supports editing caption and deleting post for the owner.
 *
 * Props:
 * - postId: ID of the post to display
 * - currentUser: Currently logged-in user (or null)
 * - onClose: Close the modal
 * - onAuthorClick: Navigate to an author's profile
 * - onPostDeleted: Callback when a post is deleted
 * - onPostUpdated: Callback when a post is updated
 */
export default function PostDetailModal({
  postId,
  currentUser,
  onClose,
  onAuthorClick,
  onPostDeleted,
  onPostUpdated,
  onSavedChange,
}) {
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Like state
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Comment input
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);

  // Edit caption state
  const [isEditing, setIsEditing] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  // Delete state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Format date in a friendly way
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Fetch post and comments
  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      setLoading(true);
      setError('');

      const [postResult, commentsResult] = await Promise.all([
        getPostDetail(postId),
        getComments(postId),
      ]);

      if (!isMounted) return;
      setLoading(false);

      if (postResult.ok && postResult.data.success) {
        setPost(postResult.data.post);
        setLiked(postResult.data.post.is_liked || false);
        setLikesCount(postResult.data.post.likes_count || 0);
        setSaved(postResult.data.post.is_saved || false);
        setEditCaption(postResult.data.post.caption || '');
      } else {
        setError(postResult.data?.message || 'Could not load post.');
      }

      if (commentsResult.ok && commentsResult.data.success) {
        setComments(commentsResult.data.comments || []);
      }
    }

    fetchData();
    return () => { isMounted = false; };
  }, [postId]);

  // Handle like toggle
  const handleLike = async () => {
    if (!currentUser) return;
    const result = await toggleLike(postId);
    if (result.ok && result.data.success) {
      setLiked(result.data.liked);
      setLikesCount(result.data.likes_count);
    }
  };

  const handleSave = async () => {
    if (!currentUser || saveLoading) return;
    setSaveLoading(true);
    const result = await toggleSavedPost(postId);
    setSaveLoading(false);

    if (result.ok && result.data.success) {
      setSaved(result.data.is_saved);
      onSavedChange && onSavedChange(postId, result.data.is_saved);
    }
  };

  // Handle add comment
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !currentUser || commentLoading) return;

    setCommentLoading(true);
    const result = await addComment(postId, commentText.trim());
    setCommentLoading(false);

    if (result.ok && result.data.success) {
      setComments((prev) => [...prev, result.data.comment]);
      setCommentText('');
    }
  };

  // Handle delete comment
  const handleDeleteComment = async (commentId) => {
    const result = await deleteComment(commentId);
    if (result.ok && result.data.success) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  };

  // Handle save edited caption
  const handleSaveCaption = async () => {
    setEditLoading(true);
    const result = await updatePost(postId, { caption: editCaption });
    setEditLoading(false);

    if (result.ok && result.data.success) {
      setPost((prev) => ({ ...prev, caption: result.data.post.caption }));
      setIsEditing(false);
      onPostUpdated && onPostUpdated(result.data.post);
    }
  };

  // Handle delete post
  const handleDeletePost = async () => {
    setDeleteLoading(true);
    setDeleteError('');
    const result = await deletePost(postId);
    setDeleteLoading(false);

    if (result.ok && result.data.success) {
      onPostDeleted && onPostDeleted(postId, result.data.message || 'Post deleted successfully.');
      onClose();
    } else {
      setDeleteError(result.data?.message || 'Could not delete this post.');
    }
  };

  if (loading) {
    return (
      <ModalOverlay onClose={onClose}>
        <div className="modal-dialog-card" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center', padding: '48px' }}>
          <PipMascot pose="sitting" size={100} />
          <h3 style={{ fontFamily: 'var(--font-heading)', color: '#7A7585', marginTop: '12px' }}>
            Loading creation...
          </h3>
          <div className="spinner" style={{ margin: '12px auto', borderColor: '#B388FF', borderTopColor: '#FF758F' }}></div>
        </div>
      </ModalOverlay>
    );
  }

  if (error || !post) {
    return (
      <ModalOverlay onClose={onClose}>
        <div className="modal-dialog-card" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center', padding: '40px' }}>
          <PipMascot pose="confused" size={110} />
          <h3 className="auth-title" style={{ marginTop: '12px' }}>{error || 'Post not found'}</h3>
          <button className="nav-btn nav-btn-ghost" onClick={onClose} style={{ marginTop: '16px' }}>Close</button>
        </div>
      </ModalOverlay>
    );
  }

  const isOwner = currentUser && post.author && currentUser.username === post.author.username;

  return (
    <ModalOverlay onClose={onClose}>
      <div
        className="post-detail-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button className="modal-close-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <div className="post-detail-layout">
          {/* Left: Image */}
          <div className="post-detail-image-section">
            <img
              src={post.image_url}
              alt={post.caption || 'Handmade creation'}
              className="post-detail-image"
            />
          </div>

          {/* Right: Info & Comments */}
          <div className="post-detail-info-section">
            {/* Author Header */}
            <div className="post-detail-author-row">
              <div
                className="post-author-info"
                onClick={() => {
                  onAuthorClick && onAuthorClick(post.author.username);
                  onClose();
                }}
                style={{ cursor: 'pointer' }}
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
                </div>
              </div>

              {/* Owner Actions */}
              {isOwner && (
                <div className="post-owner-actions">
                  <button
                    className="post-owner-btn"
                    onClick={() => setIsEditing(!isEditing)}
                    title="Edit caption"
                  >
                    ✏️
                  </button>
                  <button
                    className="post-owner-btn delete-btn"
                    onClick={() => setShowDeleteConfirm(true)}
                    title="Delete post"
                  >
                    🗑️
                  </button>
                </div>
              )}
            </div>

            {/* Delete Confirmation */}
            {showDeleteConfirm && (
              <div className="delete-confirm-bar">
                <span>Delete this creation? This cannot be undone.</span>
                {deleteError && <div className="alert-box alert-error" style={{ margin: '8px 0 0' }}>{deleteError}</div>}
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                  <button
                    className="nav-btn nav-btn-ghost"
                    style={{ padding: '4px 12px', fontSize: '12px' }}
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setDeleteError('');
                    }}
                    disabled={deleteLoading}
                  >
                    Cancel
                  </button>
                  <button
                    className="nav-btn"
                    style={{ padding: '4px 12px', fontSize: '12px', background: '#FFE0E0', color: '#D90429', borderColor: '#FFB3B3' }}
                    onClick={handleDeletePost}
                    disabled={deleteLoading}
                  >
                    {deleteLoading ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            )}

            {/* Caption (editable) */}
            <div className="post-detail-caption-area">
              {isEditing ? (
                <div>
                  <textarea
                    className="craft-textarea"
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    maxLength={2200}
                    style={{ minHeight: '60px' }}
                  />
                  <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                    <button
                      className="nav-btn nav-btn-ghost"
                      style={{ padding: '4px 14px', fontSize: '12px' }}
                      onClick={() => { setIsEditing(false); setEditCaption(post.caption || ''); }}
                    >
                      Cancel
                    </button>
                    <button
                      className="nav-btn nav-btn-primary"
                      style={{ padding: '4px 14px', fontSize: '12px' }}
                      onClick={handleSaveCaption}
                      disabled={editLoading}
                    >
                      {editLoading ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              ) : (
                post.caption && (
                  <p className="post-detail-caption-text">
                    <strong>@{post.author.username}</strong> {post.caption}
                  </p>
                )
              )}
            </div>

            {/* Like & Date Row */}
            <div className="post-detail-stats-row">
              <div className="post-action-buttons">
                <button
                  className={`post-action-btn like-btn ${liked ? 'liked' : ''}`}
                  onClick={handleLike}
                  disabled={!currentUser}
                >
                  {liked ? '💖' : '🤍'} {likesCount}
                </button>
                <span className="post-action-btn comment-btn" style={{ cursor: 'default' }}>
                  💬 {comments.length}
                </span>
                {currentUser && (
                  <button
                    className={`post-action-btn save-action-btn ${saved ? 'saved' : ''}`}
                    onClick={handleSave}
                    disabled={saveLoading}
                    aria-label={saved ? 'Remove from saved posts' : 'Save post'}
                  >
                    {saved ? '🔖 Saved' : '🏷️ Save'}
                  </button>
                )}
              </div>
              <div className="post-date">{formatDate(post.created_at)}</div>
            </div>

            {/* Comments List */}
            <div className="post-detail-comments-section">
              {comments.length === 0 ? (
                <div className="comments-empty-state">
                  <PipMascot pose="sitting" size={50} />
                  <p>No comments yet. Be the first to share your thoughts!</p>
                </div>
              ) : (
                <div className="comments-list">
                  {comments.map((comment) => (
                    <div key={comment.id} className="comment-item">
                      <div className="comment-author-avatar">
                        {comment.author.profile_picture_url ? (
                          <img src={comment.author.profile_picture_url} alt={comment.author.username} />
                        ) : (
                          <PipMascot pose="frame" size={28} />
                        )}
                      </div>
                      <div className="comment-body">
                        <span className="comment-author-name">
                          @{comment.author.username}
                        </span>{' '}
                        <span className="comment-text">{comment.text}</span>
                        <div className="comment-meta">
                          <span>{new Date(comment.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                          {comment.is_own_comment && (
                            <button
                              className="comment-delete-btn"
                              onClick={() => handleDeleteComment(comment.id)}
                              title="Delete your comment"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Comment Form */}
            {currentUser && (
              <form className="add-comment-form" onSubmit={handleAddComment}>
                <input
                  type="text"
                  className="craft-input"
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  maxLength={1000}
                  style={{ flex: 1, padding: '10px 14px', fontSize: '13.5px' }}
                />
                <button
                  type="submit"
                  className="nav-btn nav-btn-primary"
                  style={{ padding: '10px 16px', fontSize: '13px' }}
                  disabled={!commentText.trim() || commentLoading}
                >
                  {commentLoading ? '...' : 'Post'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}

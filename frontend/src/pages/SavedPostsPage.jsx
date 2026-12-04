import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import PostCard from '../components/PostCard';
import PostDetailModal from '../components/PostDetailModal';
import { getSavedPosts } from '../services/api';

export default function SavedPostsPage({
  currentUser,
  onNavigateToExplore,
  onNavigateToProfile,
  onNavigateToProduct,
}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [nextPage, setNextPage] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);

  const fetchPosts = async (page = 1, append = false) => {
    if (page === 1) setLoading(true);
    else setLoadingMore(true);

    const result = await getSavedPosts(page);

    if (page === 1) setLoading(false);
    else setLoadingMore(false);

    if (result.ok) {
      const newPosts = result.data.results || [];
      setPosts(append ? (previous) => [...previous, ...newPosts] : newPosts);
      setNextPage(result.data.next ? page + 1 : null);
      setError('');
    } else {
      setError(result.data?.message || 'Could not load your saved posts.');
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleSavedChange = (postId, isSaved) => {
    if (!isSaved) {
      setPosts((previous) => previous.filter((post) => post.id !== postId));
    }
  };

  const handlePostDeleted = (postId, message = 'Post deleted successfully.') => {
    setPosts((previous) => previous.filter((post) => post.id !== postId));
    setSuccessMessage(message);
  };

  const handlePostUpdated = (updatedPost) => {
    setPosts((previous) =>
      previous.map((post) => (post.id === updatedPost.id ? { ...post, ...updatedPost } : post))
    );
  };

  if (loading) {
    return (
      <div className="social-page-wrapper social-status">
        <PipMascot pose="sitting" size={120} />
        <h2 className="social-page-title">Loading your saved creations...</h2>
        <div className="spinner social-spinner" />
      </div>
    );
  }

  return (
    <div className="social-page-wrapper">
      <header className="social-page-header">
        <div>
          <h1 className="social-page-title">Saved Posts 🔖</h1>
          <p className="social-page-subtitle">
            Your personal collection of handmade inspiration, {currentUser?.full_name || currentUser?.username}.
          </p>
        </div>
      </header>

      {successMessage && (
        <div className="alert-box alert-success" role="status">
          <span>✨</span>
          <span>{successMessage}</span>
        </div>
      )}
      {error && <div className="alert-box alert-error">{error}</div>}

      {!error && posts.length === 0 ? (
        <div className="social-empty-state">
          <PipMascot pose="confused" size={130} />
          <h2 className="auth-title">No saved posts yet</h2>
          <p className="auth-subtitle">
            Bookmark creations you love and they’ll be waiting for you here.
          </p>
          <button className="btn-submit social-empty-button" onClick={onNavigateToExplore}>
            Explore Creations 🔍
          </button>
        </div>
      ) : (
        <>
          <div className="saved-posts-grid">
            {posts.map((post) => (
              <div className="saved-post-item" key={post.id}>
                <PostCard
                  post={post}
                  currentUser={currentUser}
                  compact
                  onOpenDetail={(selectedPost) => setSelectedPostId(selectedPost.id)}
                  onAuthorClick={onNavigateToProfile}
                  onViewProduct={onNavigateToProduct}
                  onSavedChange={handleSavedChange}
                  onPostDeleted={handlePostDeleted}
                />
                {post.caption && <p className="saved-post-caption">{post.caption}</p>}
              </div>
            ))}
          </div>

          {nextPage && (
            <div className="social-load-more">
              <button
                className="nav-btn nav-btn-ghost"
                onClick={() => fetchPosts(nextPage, true)}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading...' : 'Load More Saved Posts'}
              </button>
            </div>
          )}
        </>
      )}

      {selectedPostId && (
        <PostDetailModal
          postId={selectedPostId}
          currentUser={currentUser}
          onClose={() => setSelectedPostId(null)}
          onAuthorClick={onNavigateToProfile}
          onPostDeleted={handlePostDeleted}
          onPostUpdated={handlePostUpdated}
          onSavedChange={handleSavedChange}
        />
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import PipMascot from '../assets/PipMascot';
import PostCard from '../components/PostCard';
import PostDetailModal from '../components/PostDetailModal';
import CreatePostModal from '../components/CreatePostModal';
import { getFeed } from '../services/api';

/**
 * FeedPage Component
 * Displays a social feed of posts from followed artists.
 * Includes empty state with link to Explore, and Create Post button for artists.
 *
 * Props:
 * - currentUser: Currently logged-in user
 * - onNavigateToExplore: Navigate to the explore page
 * - onNavigateToProfile: Navigate to a user's profile
 */
export default function FeedPage({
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

  // Modal states
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Fetch feed posts
  const fetchFeed = async (page = 1, append = false) => {
    if (page === 1) setLoading(true);
    else setLoadingMore(true);

    const result = await getFeed(page);

    if (page === 1) setLoading(false);
    else setLoadingMore(false);

    if (result.ok) {
      const newPosts = result.data.results || [];
      setPosts(append ? (prev) => [...prev, ...newPosts] : newPosts);
      setNextPage(result.data.next ? page + 1 : null);
      setError('');
    } else {
      setError(result.data?.message || 'Could not load feed.');
    }
  };

  useEffect(() => {
    fetchFeed();
  }, []);

  // Load more posts
  const handleLoadMore = () => {
    if (nextPage && !loadingMore) {
      fetchFeed(nextPage, true);
    }
  };

  // Handle new post created
  const handlePostCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev]);
  };

  // Handle post deleted
  const handlePostDeleted = (postId, message = 'Post deleted successfully.') => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setSuccessMessage(message);
  };

  // Handle post updated
  const handlePostUpdated = (updatedPost) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === updatedPost.id ? { ...p, ...updatedPost } : p))
    );
  };

  const handleSavedChange = (postId, isSaved) => {
    setPosts((prev) =>
      prev.map((post) => (post.id === postId ? { ...post, is_saved: isSaved } : post))
    );
  };

  if (loading) {
    return (
      <div className="feed-page-wrapper" style={{ textAlign: 'center', paddingTop: '60px' }}>
        <PipMascot pose="sitting" size={120} />
        <h2 style={{ fontFamily: 'var(--font-heading)', color: '#7A7585', marginTop: '16px' }}>
          Loading your feed...
        </h2>
        <div className="spinner" style={{ margin: '14px auto', borderColor: '#B388FF', borderTopColor: '#FF758F' }}></div>
      </div>
    );
  }

  return (
    <div className="feed-page-wrapper">
      {/* Feed Header */}
      <div className="feed-header">
        <div>
          <h1 className="feed-title">Your Creative Feed 🌸</h1>
          <p className="feed-subtitle">
            Latest creations from artisans you follow
          </p>
        </div>
        {currentUser?.role === 'ARTIST' && (
          <button
            className="btn-submit"
            style={{ padding: '10px 24px', fontSize: '14px', marginTop: 0, width: 'auto' }}
            onClick={() => setShowCreateModal(true)}
          >
            Share Creation 🎨
          </button>
        )}
      </div>

      {/* Feed Content */}
      {successMessage && (
        <div className="alert-box alert-success" role="status">
          <span>✨</span>
          <span>{successMessage}</span>
        </div>
      )}
      {error && <div className="alert-box alert-error">{error}</div>}
      {posts.length === 0 && !error ? (
        <div className="feed-empty-state">
          <PipMascot pose="confused" size={140} />
          <h2 className="auth-title" style={{ marginTop: '14px', fontSize: '22px' }}>
            Your feed is empty!
          </h2>
          <p className="auth-subtitle" style={{ maxWidth: '420px', margin: '8px auto 20px' }}>
            Your feed shows creations from artists you follow. Follow artists or check back when they’ve shared a post.
            Discover amazing craftspeople on the Explore page!
          </p>
          <button
            className="btn-submit"
            style={{ width: 'auto', padding: '12px 28px' }}
            onClick={onNavigateToExplore}
          >
            Explore Artisans 🔍
          </button>
        </div>
      ) : (
        <div className="feed-posts-list">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              onOpenDetail={(p) => setSelectedPostId(p.id)}
              onAuthorClick={(username) => onNavigateToProfile(username)}
              onViewProduct={onNavigateToProduct}
              onSavedChange={handleSavedChange}
              onPostDeleted={handlePostDeleted}
            />
          ))}

          {/* Load More */}
          {nextPage && (
            <div style={{ textAlign: 'center', margin: '24px 0' }}>
              <button
                className="nav-btn nav-btn-ghost"
                onClick={handleLoadMore}
                disabled={loadingMore}
                style={{ padding: '10px 28px' }}
              >
                {loadingMore ? (
                  <>
                    <div className="spinner" style={{ width: '14px', height: '14px' }}></div>
                    Loading...
                  </>
                ) : (
                  'Load More Creations'
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Post Detail Modal */}
      {selectedPostId && (
        <PostDetailModal
          postId={selectedPostId}
          currentUser={currentUser}
          onClose={() => setSelectedPostId(null)}
          onAuthorClick={(username) => {
            setSelectedPostId(null);
            onNavigateToProfile(username);
          }}
          onPostDeleted={handlePostDeleted}
          onPostUpdated={handlePostUpdated}
          onSavedChange={handleSavedChange}
        />
      )}

      {/* Create Post Modal */}
      {showCreateModal && (
        <CreatePostModal
          onClose={() => setShowCreateModal(false)}
          onPostCreated={handlePostCreated}
        />
      )}
    </div>
  );
}

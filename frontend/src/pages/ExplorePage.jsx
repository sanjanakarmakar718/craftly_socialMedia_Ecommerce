import React, { useState, useEffect } from 'react';
import PipMascot from '../assets/PipMascot';
import PostCard from '../components/PostCard';
import PostDetailModal from '../components/PostDetailModal';
import { getExplore } from '../services/api';

/**
 * ExplorePage Component
 * Public discovery page with Pinterest-style responsive grid of recent posts.
 * Includes search functionality and paginated loading.
 *
 * Props:
 * - currentUser: Currently logged-in user (or null for visitors)
 * - onNavigateToProfile: Navigate to a user's profile
 */
export default function ExplorePage({ currentUser, onNavigateToProfile, onNavigateToProduct }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [nextPage, setNextPage] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);

  // Fetch explore posts
  const fetchExplore = async (search = '', page = 1, append = false) => {
    if (page === 1) setLoading(true);
    else setLoadingMore(true);

    const result = await getExplore(search, page);

    if (page === 1) setLoading(false);
    else setLoadingMore(false);

    if (result.ok) {
      const newPosts = result.data.results || [];
      setPosts(append ? (prev) => [...prev, ...newPosts] : newPosts);
      setNextPage(result.data.next ? page + 1 : null);
      setError('');
    } else {
      setError(result.data?.message || 'Could not load handmade creations.');
    }
  };

  useEffect(() => {
    fetchExplore();
  }, []);

  // Handle search submission
  const handleSearch = (e) => {
    e.preventDefault();
    setActiveSearch(searchQuery.trim());
    fetchExplore(searchQuery.trim(), 1, false);
  };

  // Clear search
  const clearSearch = () => {
    setSearchQuery('');
    setActiveSearch('');
    fetchExplore('', 1, false);
  };

  // Load more posts
  const handleLoadMore = () => {
    if (nextPage && !loadingMore) {
      fetchExplore(activeSearch, nextPage, true);
    }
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

  return (
    <div className="explore-page-wrapper">
      {/* Explore Header */}
      <div className="explore-header">
        <div className="explore-header-text">
          <h1 className="explore-title">Explore Handmade Creations 🔍</h1>
          <p className="explore-subtitle">
            Discover beautiful crafts from artisans around the world
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="explore-search-form">
          <span className="explore-search-icon">🔍</span>
          <input
            type="text"
            className="craft-input explore-search-input"
            placeholder="Search crafts, artisans..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {activeSearch && (
            <button
              type="button"
              className="explore-search-clear"
              onClick={clearSearch}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </form>
      </div>

      {successMessage && (
        <div className="alert-box alert-success" role="status">
          <span>✨</span>
          <span>{successMessage}</span>
        </div>
      )}
      {error && <div className="alert-box alert-error">{error}</div>}

      {/* Active Search Tag */}
      {activeSearch && (
        <div className="explore-active-search">
          <span>Showing results for: <strong>"{activeSearch}"</strong></span>
          <button className="explore-search-clear-tag" onClick={clearSearch}>
            Clear ✕
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div style={{ textAlign: 'center', paddingTop: '48px' }}>
          <PipMascot pose="sitting" size={120} />
          <h3 style={{ fontFamily: 'var(--font-heading)', color: '#7A7585', marginTop: '12px' }}>
            Discovering amazing crafts...
          </h3>
          <div className="spinner" style={{ margin: '12px auto', borderColor: '#B388FF', borderTopColor: '#FF758F' }}></div>
        </div>
      ) : posts.length === 0 && !error ? (
        /* Empty State */
        <div className="explore-empty-state">
          <PipMascot pose="confused" size={130} />
          <h2 className="auth-title" style={{ marginTop: '14px', fontSize: '22px' }}>
            {activeSearch ? 'No crafts found' : 'No creations yet!'}
          </h2>
          <p className="auth-subtitle" style={{ maxWidth: '400px', margin: '8px auto' }}>
            {activeSearch
              ? `Pip couldn't find any crafts matching "${activeSearch}". Try a different search term!`
              : 'Be the first artisan to share a handmade creation on Craftly!'}
          </p>
          {activeSearch && (
            <button
              className="nav-btn nav-btn-ghost"
              onClick={clearSearch}
              style={{ marginTop: '12px' }}
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        /* Posts Grid (Pinterest-style masonry) */
        <>
          <div className="explore-grid">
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
                compact={true}
              />
            ))}
          </div>

          {/* Load More */}
          {nextPage && (
            <div style={{ textAlign: 'center', margin: '28px 0' }}>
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
        </>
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
    </div>
  );
}

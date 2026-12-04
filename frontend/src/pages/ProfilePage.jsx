import React, { useState, useEffect } from 'react';
import PipMascot from '../assets/PipMascot';
import EditProfileModal from '../components/EditProfileModal';
import PostCard from '../components/PostCard';
import PostDetailModal from '../components/PostDetailModal';
import {
  getFollowingList,
  getProfile,
  getSavedPosts,
  getUserCreations,
  toggleFollow,
} from '../services/api';

/**
 * ProfilePage Component
 * Supports viewing own profile or public profile of other artisans.
 * Distinct aesthetic for Artists (Creative Studio) vs Customers (Craft Corner).
 */
export default function ProfilePage({
  targetUsername = null,
  currentUser,
  onProfileUpdated,
  onBackToOwnProfile,
  onNavigateToProfile,
  onNavigateToProduct,
}) {
  const [profileData, setProfileData] = useState(null);
  const [creations, setCreations] = useState([]);
  const [creationsLoading, setCreationsLoading] = useState(false);
  const [creationsError, setCreationsError] = useState('');
  const [postSuccessMessage, setPostSuccessMessage] = useState('');
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [followError, setFollowError] = useState('');
  const [savedCreations, setSavedCreations] = useState([]);
  const [savedNextPage, setSavedNextPage] = useState(null);
  const [supportedArtists, setSupportedArtists] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [savedLoadingMore, setSavedLoadingMore] = useState(false);
  const [savedError, setSavedError] = useState('');
  const [followingError, setFollowingError] = useState('');
  const showCustomerFavorites = Boolean(
    isOwnProfile &&
    profileData?.role === 'CUSTOMER' &&
    currentUser?.id === profileData.id
  );

  // Fetch profile on mount or when targetUsername changes
  useEffect(() => {
    let isMounted = true;

    async function fetchUserProfile() {
      setLoading(true);
      setErrorMessage('');

      const result = await getProfile(targetUsername);

      if (!isMounted) return;
      setLoading(false);

      if (result.ok && result.data.success) {
        setProfileData(result.data.user);
        setIsOwnProfile(Boolean(result.data.is_own_profile));
      } else {
        setErrorMessage(result.data?.message || 'Could not load profile.');
      }
    }

    fetchUserProfile();

    return () => {
      isMounted = false;
    };
  }, [targetUsername, currentUser]);

  useEffect(() => {
    let isMounted = true;

    async function fetchCreations() {
      if (!profileData || profileData.role !== 'ARTIST') {
        setCreations([]);
        setCreationsError('');
        return;
      }

      setCreationsLoading(true);
      setCreationsError('');
      const result = await getUserCreations(profileData.username);

      if (!isMounted) return;
      setCreationsLoading(false);

      if (result.ok && result.data.success) {
        setCreations(result.data.posts || []);
      } else {
        setCreationsError(result.data?.message || 'Could not load this artist’s creations.');
      }
    }

    fetchCreations();
    return () => {
      isMounted = false;
    };
  }, [profileData]);

  useEffect(() => {
    let isMounted = true;

    if (!showCustomerFavorites) {
      setSavedCreations([]);
      setSavedNextPage(null);
      setSupportedArtists([]);
      setFavoritesLoading(false);
      setSavedError('');
      setFollowingError('');
      return () => {
        isMounted = false;
      };
    }

    async function fetchCustomerFavorites() {
      setFavoritesLoading(true);
      setSavedError('');
      setFollowingError('');
      const [savedResult, followingResult] = await Promise.all([
        getSavedPosts(),
        getFollowingList(),
      ]);

      if (!isMounted) return;
      setFavoritesLoading(false);

      if (savedResult.ok) {
        setSavedCreations(savedResult.data.results || []);
        setSavedNextPage(savedResult.data.next ? 2 : null);
      } else {
        setSavedError(savedResult.data?.message || 'Could not load saved creations.');
      }

      if (followingResult.ok && followingResult.data.success) {
        setSupportedArtists(followingResult.data.following || []);
      } else {
        setFollowingError(followingResult.data?.message || 'Could not load artists you follow.');
      }
    }

    fetchCustomerFavorites();
    return () => {
      isMounted = false;
    };
  }, [showCustomerFavorites, profileData?.id]);

  const handleModalUpdated = (updatedUser) => {
    setProfileData(updatedUser);
    if (onProfileUpdated) {
      onProfileUpdated(updatedUser);
    }
  };

  const handlePostUpdated = (updatedPost) => {
    setCreations((previous) =>
      previous.map((post) => (post.id === updatedPost.id ? { ...post, ...updatedPost } : post))
    );
  };

  const handlePostDeleted = (postId, message = 'Post deleted successfully.') => {
    setCreations((previous) => previous.filter((post) => post.id !== postId));
    setSavedCreations((previous) => previous.filter((post) => post.id !== postId));
    setProfileData((previous) => (
      previous
        ? { ...previous, posts_count: Math.max(0, (previous.posts_count || 1) - 1) }
        : previous
    ));
    setPostSuccessMessage(message);
  };

  const handleSavedChange = (postId, isSaved) => {
    setCreations((previous) =>
      previous.map((post) => (post.id === postId ? { ...post, is_saved: isSaved } : post))
    );
    if (!isSaved) {
      setSavedCreations((previous) => previous.filter((post) => post.id !== postId));
    }
  };

  const handleLoadMoreSaved = async () => {
    if (!savedNextPage || savedLoadingMore) return;

    setSavedLoadingMore(true);
    setSavedError('');
    const result = await getSavedPosts(savedNextPage);
    setSavedLoadingMore(false);

    if (result.ok) {
      setSavedCreations((previous) => [...previous, ...(result.data.results || [])]);
      setSavedNextPage(result.data.next ? savedNextPage + 1 : null);
    } else {
      setSavedError(result.data?.message || 'Could not load more saved creations.');
    }
  };

  const handleFollowToggle = async () => {
    if (!currentUser || !isArtist || isOwnProfile || profileData.id === currentUser.id || followLoading) return;

    setFollowLoading(true);
    setFollowError('');
    const result = await toggleFollow(profileData.username);
    setFollowLoading(false);

    if (result.ok && result.data.success) {
      setProfileData((previous) => ({
        ...previous,
        is_following: result.data.is_following,
        followers_count: result.data.followers_count,
      }));
    } else {
      setFollowError(result.data?.message || 'Could not update your following status.');
    }
  };

  if (loading) {
    return (
      <div className="profile-page-wrapper" style={{ textAlign: 'center', paddingTop: '60px' }}>
        <PipMascot pose="sitting" size={140} />
        <h2 style={{ fontFamily: 'var(--font-heading)', color: '#7A7585', marginTop: '16px' }}>
          Loading Creator Space...
        </h2>
        <div className="spinner" style={{ margin: '14px auto', borderColor: '#B388FF', borderTopColor: '#FF758F' }}></div>
      </div>
    );
  }

  if (errorMessage || !profileData) {
    return (
      <div className="profile-page-wrapper">
        <div className="profile-main-card" style={{ padding: '48px', textAlign: 'center' }}>
          <PipMascot pose="confused" size={150} />
          <h2 className="auth-title" style={{ marginTop: '16px' }}>
            {errorMessage || "Profile Not Found"}
          </h2>
          <p className="auth-subtitle" style={{ maxWidth: '450px', margin: '8px auto 24px' }}>
            Pip couldn't find an artisan or craft enthusiast with that username.
          </p>
          {onBackToOwnProfile && (
            <button className="nav-btn nav-btn-primary" onClick={onBackToOwnProfile}>
              Back to My Profile 🌸
            </button>
          )}
        </div>
      </div>
    );
  }

  const isArtist = profileData.role === 'ARTIST';

  return (
    <div className="profile-page-wrapper">
      {/* Public profile notice if viewing someone else */}
      {!isOwnProfile && (
        <div
          style={{
            background: '#F5EEFF',
            border: '1.5px solid #D8B4F8',
            borderRadius: '12px',
            padding: '10px 18px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '13.5px',
            color: '#6B4B9A',
          }}
        >
          <span>
            👁️ You are viewing <strong>@{profileData.username}</strong>'s public artisan profile.
          </span>
          {currentUser && onBackToOwnProfile && (
            <button
              className="nav-btn nav-btn-ghost"
              style={{ padding: '4px 12px', fontSize: '12px', borderColor: '#B388FF' }}
              onClick={onBackToOwnProfile}
            >
              My Profile 🌸
            </button>
          )}
        </div>
      )}

      {/* Main Profile Card */}
      <div className="profile-main-card">
        {/* Banner with Craft Theme */}
        <div className="profile-banner">
          <div className="profile-banner-art">
            <PipMascot pose={isArtist ? 'artist' : 'customer'} size={120} />
          </div>
        </div>

        {/* Profile Header & Avatar */}
        <div className="profile-header-section">
          <div className="profile-avatar-row">
            {/* Avatar Frame */}
            <div className="avatar-wrapper-outer">
              <div className="profile-avatar-frame">
                {profileData.profile_picture_url ? (
                  <img
                    src={profileData.profile_picture_url}
                    alt={profileData.full_name || profileData.username}
                    className="profile-avatar-img"
                  />
                ) : (
                  <PipMascot pose="frame" size={110} />
                )}
              </div>

              {/* Instant Camera Edit Overlay Button (Own profile only) */}
              {isOwnProfile && (
                <button
                  className="avatar-edit-overlay-btn"
                  title="Change Profile Picture"
                  onClick={() => setIsEditModalOpen(true)}
                  aria-label="Upload photo"
                >
                  📷
                </button>
              )}
            </div>

            {/* Action Buttons */}
            <div className="profile-actions-bar">
              {isOwnProfile ? (
                <button
                  className="nav-btn nav-btn-primary"
                  onClick={() => setIsEditModalOpen(true)}
                  style={{ padding: '10px 22px' }}
                >
                  ✏️ Edit Profile
                </button>
              ) : currentUser && isArtist && profileData.id !== currentUser.id ? (
                <div className="profile-follow-actions">
                  <button
                    className={`nav-btn ${profileData.is_following ? 'nav-btn-ghost' : 'nav-btn-primary'}`}
                    onClick={handleFollowToggle}
                    disabled={followLoading}
                  >
                    {followLoading ? 'Updating...' : profileData.is_following ? 'Following ✓' : 'Follow Artist 🌸'}
                  </button>
                  <span className="profile-followers-count">
                    {profileData.followers_count || 0} {profileData.followers_count === 1 ? 'follower' : 'followers'}
                  </span>
                  {followError && <div className="alert-box alert-error">{followError}</div>}
                </div>
              ) : (
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: '700',
                    color: '#8C7A70',
                    background: '#F0EBE5',
                    padding: '6px 14px',
                    borderRadius: '999px',
                  }}
                >
                  Public Profile
                </span>
              )}
            </div>
          </div>

          {/* Name & Role */}
          <div>
            <h1 className="profile-name-title">
              {profileData.full_name || profileData.username}
              <span className={`role-badge-pill ${isArtist ? 'role-badge-artist' : 'role-badge-customer'}`}>
                {isArtist ? '🎨 Certified Artisan & Creator' : '🛍️ Craft Lover & Customer'}
              </span>
            </h1>
            <div className="profile-username-tag">@{profileData.username}</div>
          </div>

          {/* Meta Details: Location, Email, Member Since */}
          <div className="profile-meta-pills">
            {profileData.location ? (
              <span className="meta-pill-item">
                📍 {profileData.location}
              </span>
            ) : (
              isOwnProfile && (
                <span className="meta-pill-item" style={{ color: '#A098A8', fontStyle: 'italic' }}>
                  📍 No location set
                </span>
              )
            )}

            {isOwnProfile && profileData.email && (
              <span className="meta-pill-item">
                ✉️ {profileData.email}
              </span>
            )}

            <span className="meta-pill-item">
              📅 Member since {profileData.member_since || 'November 2026'}
            </span>
          </div>

          {/* Bio Story Section */}
          <div className="profile-bio-card">
            <div className="bio-card-label">
              {isArtist ? "🎨 Creator's Story & Craft Philosophy" : "🛍️ Craft Lover Biography"}
            </div>
            {profileData.bio ? (
              <div className="bio-card-text">{profileData.bio}</div>
            ) : (
              <div className="bio-empty-prompt">
                {isOwnProfile
                  ? "You haven't written a biography yet! Click 'Edit Profile' to introduce your creative craft to the Craftly community."
                  : "This creator hasn't written a biography yet."}
              </div>
            )}
          </div>

          {/* Role-Specific Showcase */}
          <div className="artist-showcase-box">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '8px' }}>
              <PipMascot pose={isArtist ? 'artist' : 'customer'} size={60} />
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: '700', color: '#3D3A45' }}>
                {isArtist ? "Handmade Creations & Studio Gallery" : "Favorite Handmade Collections"}
              </div>
            </div>
            {isArtist ? (
              <>
                <p className="profile-creations-count">
                  {creations.length} shared {creations.length === 1 ? 'creation' : 'creations'}
                </p>
                {postSuccessMessage && (
                  <div className="alert-box alert-success" role="status" style={{ textAlign: 'left' }}>
                    <span>✨</span>
                    <span>{postSuccessMessage}</span>
                  </div>
                )}
                {creationsLoading ? (
                  <div className="profile-gallery-status">
                    <PipMascot pose="sitting" size={70} />
                    <span>Loading handmade creations...</span>
                  </div>
                ) : creationsError ? (
                  <div className="alert-box alert-error">{creationsError}</div>
                ) : creations.length ? (
                  <div className="profile-creations-grid">
                    {creations.map((post) => (
                      <div className="profile-creation-item" key={post.id}>
                        <PostCard
                          post={post}
                          currentUser={currentUser}
                          compact
                          onOpenDetail={(selectedPost) => setSelectedPostId(selectedPost.id)}
                          onViewProduct={onNavigateToProduct}
                          onSavedChange={handleSavedChange}
                          onPostDeleted={handlePostDeleted}
                        />
                        {post.caption && <p className="profile-creation-caption">{post.caption}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="profile-gallery-status">
                    <PipMascot pose="camera" size={76} />
                    <span>This artist hasn’t shared any creations yet.</span>
                  </div>
                )}
              </>
            ) : showCustomerFavorites ? (
              <div className="customer-favorites">
                <section className="customer-favorite-section">
                  <h3>Saved handmade creations</h3>
                  {favoritesLoading ? (
                    <div className="profile-gallery-status">Loading saved creations...</div>
                  ) : savedError ? (
                    <div className="alert-box alert-error">{savedError}</div>
                  ) : savedCreations.length ? (
                    <>
                      <div className="profile-creations-grid">
                        {savedCreations.map((post) => (
                          <div className="profile-creation-item" key={post.id}>
                            <PostCard
                              post={post}
                              currentUser={currentUser}
                              compact
                              onOpenDetail={(selectedPost) => setSelectedPostId(selectedPost.id)}
                              onViewProduct={onNavigateToProduct}
                              onSavedChange={handleSavedChange}
                              onPostDeleted={handlePostDeleted}
                            />
                            <button
                              type="button"
                              className="favorite-artist-link"
                              onClick={() => onNavigateToProfile && onNavigateToProfile(post.author.username)}
                            >
                              By {post.author.full_name || `@${post.author.username}`}
                            </button>
                            {post.caption && <p className="profile-creation-caption">{post.caption}</p>}
                          </div>
                        ))}
                      </div>
                      {savedNextPage && (
                        <button
                          type="button"
                          className="nav-btn nav-btn-ghost favorite-load-more"
                          onClick={handleLoadMoreSaved}
                          disabled={savedLoadingMore}
                        >
                          {savedLoadingMore ? 'Loading...' : 'Load more saved creations'}
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="profile-gallery-status">
                      <span>No saved creations yet. Bookmark posts to collect them here.</span>
                    </div>
                  )}
                </section>

                <section className="customer-favorite-section">
                  <h3>Artists you support</h3>
                  {favoritesLoading ? (
                    <div className="profile-gallery-status">Loading artists you follow...</div>
                  ) : followingError ? (
                    <div className="alert-box alert-error">{followingError}</div>
                  ) : supportedArtists.length ? (
                    <div className="favorite-artists-list">
                      {supportedArtists.map((artist) => (
                        <button
                          type="button"
                          className="favorite-artist-card"
                          key={artist.id}
                          onClick={() => onNavigateToProfile && onNavigateToProfile(artist.username)}
                        >
                          <span className="following-artist-avatar">
                            {artist.profile_picture_url ? (
                              <img src={artist.profile_picture_url} alt="" />
                            ) : (
                              <PipMascot pose="frame" size={48} />
                            )}
                          </span>
                          <span className="following-artist-name">
                            <strong>{artist.full_name || artist.username}</strong>
                            <span>@{artist.username}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="profile-gallery-status">
                      <span>You aren’t following any artists yet.</span>
                    </div>
                  )}
                </section>
              </div>
            ) : (
              <p style={{ fontSize: '13.5px', color: '#7A7585', maxWidth: '520px', margin: '0 auto' }}>
                Favorite creations and followed artists are visible only to the account owner.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Edit Profile Modal Dialog */}
      {isEditModalOpen && (
        <EditProfileModal
          user={profileData}
          onClose={() => setIsEditModalOpen(false)}
          onProfileUpdated={handleModalUpdated}
        />
      )}

      {selectedPostId && (
        <PostDetailModal
          postId={selectedPostId}
          currentUser={currentUser}
          onClose={() => setSelectedPostId(null)}
          onAuthorClick={(username) => onNavigateToProfile && onNavigateToProfile(username)}
          onPostDeleted={handlePostDeleted}
          onPostUpdated={handlePostUpdated}
          onSavedChange={handleSavedChange}
        />
      )}
    </div>
  );
}

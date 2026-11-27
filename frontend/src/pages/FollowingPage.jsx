import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import { getFollowingList, toggleFollow } from '../services/api';

export default function FollowingPage({ onNavigateToProfile, onNavigateToExplore }) {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unfollowingUsername, setUnfollowingUsername] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchFollowing() {
      const result = await getFollowingList();
      if (!isMounted) return;

      setLoading(false);
      if (result.ok && result.data.success) {
        setArtists(result.data.following || []);
      } else {
        setError(result.data?.message || 'Could not load your following list.');
      }
    }

    fetchFollowing();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleUnfollow = async (artist) => {
    if (unfollowingUsername) return;

    setUnfollowingUsername(artist.username);
    setError('');
    const result = await toggleFollow(artist.username);
    setUnfollowingUsername(null);

    if (result.ok && result.data.success && result.data.is_following === false) {
      setArtists((previous) => previous.filter((item) => item.username !== artist.username));
    } else {
      setError(result.data?.message || 'Could not unfollow this artist.');
    }
  };

  if (loading) {
    return (
      <div className="following-page-wrapper following-status">
        <PipMascot pose="sitting" size={110} />
        <h2>Loading artists you follow...</h2>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="following-page-wrapper">
      <header className="following-header">
        <div>
          <h1 className="feed-title">Artists You Follow 🌸</h1>
          <p className="feed-subtitle">Keep up with the makers behind your favorite creations.</p>
        </div>
        <button className="nav-btn nav-btn-ghost" onClick={onNavigateToExplore}>
          Explore Artists
        </button>
      </header>

      {error && <div className="alert-box alert-error">{error}</div>}

      {artists.length === 0 && !error ? (
        <div className="feed-empty-state">
          <PipMascot pose="confused" size={130} />
          <h2 className="auth-title" style={{ marginTop: '14px', fontSize: '22px' }}>
            You aren’t following any artists yet.
          </h2>
          <p className="auth-subtitle" style={{ margin: '8px auto 20px' }}>
            Explore the community and follow makers to see their creations in your feed.
          </p>
          <button className="btn-submit" style={{ width: 'auto', padding: '12px 28px' }} onClick={onNavigateToExplore}>
            Explore Artisans 🔍
          </button>
        </div>
      ) : (
        <div className="following-list">
          {artists.map((artist) => (
            <article className="following-artist-card" key={artist.id}>
              <button
                className="following-artist-profile"
                onClick={() => onNavigateToProfile(artist.username)}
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
              <button
                className="nav-btn nav-btn-ghost"
                onClick={() => handleUnfollow(artist)}
                disabled={Boolean(unfollowingUsername)}
              >
                {unfollowingUsername === artist.username ? 'Updating...' : 'Unfollow'}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

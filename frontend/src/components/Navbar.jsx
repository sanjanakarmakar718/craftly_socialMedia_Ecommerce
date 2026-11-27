import React, { useState } from 'react';
import PipMascot from '../assets/PipMascot';

export default function Navbar({ currentView, setCurrentView, currentUser, onLogout, onSearchArtist }) {
  const [searchInput, setSearchInput] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      onSearchArtist(searchInput.trim().replace(/^@/, ''));
      setSearchInput('');
    }
  };

  return (
    <header className="craftly-nav">
      <div className="nav-container">
        {/* Brand Logo with cute Pip */}
        <div
          className="brand-logo"
          onClick={() => setCurrentView(currentUser ? 'profile' : 'login')}
          title="Craftly Home"
        >
          <PipMascot pose="sitting" size={38} />
          <div>
            <div className="brand-name">
              Craftly <span style={{ fontSize: '18px' }}>✨</span>
            </div>
          </div>
          <span className="brand-tag">Handmade Crafts</span>
        </div>

        {/* Public Artisan Search Bar */}
        <form onSubmit={handleSearchSubmit} className="public-lookup-bar">
          <span>🔍</span>
          <input
            type="text"
            className="public-lookup-input"
            placeholder="Search @artisan..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </form>

        {/* Navigation Actions */}
        <nav className="nav-actions">
          <button
            className={`nav-btn ${currentView === 'marketplace' || currentView === 'product-detail' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
            onClick={() => setCurrentView('marketplace')}
          >
            🛍️ Shop
          </button>
          {currentUser?.role === 'CUSTOMER' && (
            <>
              <button
                className={`nav-btn ${currentView === 'cart' || currentView === 'checkout' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                onClick={() => setCurrentView('cart')}
              >
                🛒 Cart
              </button>
              <button
                className={`nav-btn ${currentView === 'orders' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                onClick={() => setCurrentView('orders')}
              >
                📦 My Orders
              </button>
            </>
          )}
          {currentUser?.role === 'ARTIST' && (
            <button
              className={`nav-btn ${currentView === 'artist-orders' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
              onClick={() => setCurrentView('artist-orders')}
            >
              📦 Orders
            </button>
          )}
          <button
            className={`nav-btn ${currentView === 'explore' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
            onClick={() => setCurrentView('explore')}
          >
            🔍 Explore
          </button>
          {currentUser ? (
            <>
              <button
                className={`nav-btn ${currentView === 'feed' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                onClick={() => setCurrentView('feed')}
              >
                🌸 Feed
              </button>
              <button
                className={`nav-btn ${currentView === 'following' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                onClick={() => setCurrentView('following')}
              >
                Following
              </button>
              <button
                className={`nav-btn ${currentView === 'saved' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                onClick={() => setCurrentView('saved')}
              >
                🔖 Saved
              </button>
              <button
                className={`nav-btn ${currentView === 'profile' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                onClick={() => setCurrentView('profile')}
              >
                🌸 My Profile
              </button>
              <button
                className={`nav-btn ${currentView === 'dashboard' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                onClick={() => setCurrentView('dashboard')}
              >
                🎨 Creative Space
              </button>
              <button
                className="nav-btn nav-btn-ghost"
                onClick={onLogout}
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <button
                className={`nav-btn ${currentView === 'login' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                onClick={() => setCurrentView('login')}
              >
                Log In
              </button>
              <button
                className="nav-btn nav-btn-primary"
                onClick={() => setCurrentView('register')}
              >
                Join Community 🎨
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

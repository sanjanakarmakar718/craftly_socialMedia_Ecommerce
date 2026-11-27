import React, { useState } from 'react';
import PipMascot from '../assets/PipMascot';

export default function Navbar({ currentView, setCurrentView, currentUser, onLogout, onSearchArtist }) {
  const [searchInput, setSearchInput] = useState('');
  const accountViews = ['following', 'saved', 'cart', 'checkout', 'orders', 'artist-orders', 'dashboard'];
  const accountMenuActive = accountViews.includes(currentView);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (searchInput.trim()) {
      onSearchArtist(searchInput.trim().replace(/^@/, ''));
      setSearchInput('');
    }
  };

  const navigateFromMenu = (view, event) => {
    setCurrentView(view);
    const menu = event.currentTarget.closest('details');
    if (menu) menu.open = false;
  };

  const navButton = (view, label, active = currentView === view) => (
    <button
      type="button"
      className={`nav-btn ${active ? 'nav-btn-active' : 'nav-btn-ghost'}`}
      onClick={() => setCurrentView(view)}
      aria-current={active ? 'page' : undefined}
    >
      {label}
    </button>
  );

  return (
    <header className="craftly-nav">
      <div className="nav-container">
        <div
          className="brand-logo"
          onClick={() => setCurrentView(currentUser ? 'profile' : 'login')}
          title="Craftly Home"
        >
          <PipMascot pose="sitting" size={38} />
          <div className="brand-name">
            Craftly <span style={{ fontSize: '18px' }}>✨</span>
          </div>
          <span className="brand-tag">Handmade Crafts</span>
        </div>

        <form onSubmit={handleSearchSubmit} className="public-lookup-bar">
          <span aria-hidden="true">🔍</span>
          <input
            type="text"
            className="public-lookup-input"
            placeholder="Search @artisan..."
            aria-label="Search artisan by username"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </form>

        <nav className="nav-actions" aria-label="Main navigation">
          {navButton('marketplace', '🛍️ Shop', currentView === 'marketplace' || currentView === 'product-detail')}
          {navButton('explore', '🔍 Explore')}

          {currentUser ? (
            <>
              {navButton('feed', '🌸 Feed')}
              {navButton('profile', '🌸 My Profile')}
              <details className="nav-menu">
                <summary
                  className={`nav-btn ${accountMenuActive ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                  aria-label="Account and more"
                  aria-current={accountMenuActive ? 'page' : undefined}
                >
                  More <span aria-hidden="true">⌄</span>
                </summary>
                <div className="nav-menu-panel">
                  <span className="nav-menu-heading">Your Craftly</span>
                  <button type="button" className="nav-menu-item" onClick={(event) => navigateFromMenu('following', event)}>
                    Following
                  </button>
                  <button type="button" className="nav-menu-item" onClick={(event) => navigateFromMenu('saved', event)}>
                    🔖 Saved Posts
                  </button>
                  {currentUser.role === 'CUSTOMER' && (
                    <>
                      <button type="button" className="nav-menu-item" onClick={(event) => navigateFromMenu('cart', event)}>
                        🛒 Cart
                      </button>
                      <button type="button" className="nav-menu-item" onClick={(event) => navigateFromMenu('orders', event)}>
                        📦 My Orders
                      </button>
                    </>
                  )}
                  {currentUser.role === 'ARTIST' && (
                    <button type="button" className="nav-menu-item" onClick={(event) => navigateFromMenu('artist-orders', event)}>
                      📦 Orders
                    </button>
                  )}
                  <button type="button" className="nav-menu-item" onClick={(event) => navigateFromMenu('dashboard', event)}>
                    🎨 Creative Space
                  </button>
                  <span className="nav-menu-divider" />
                  <button
                    type="button"
                    className="nav-menu-item nav-menu-logout"
                    onClick={(event) => {
                      const menu = event.currentTarget.closest('details');
                      if (menu) menu.open = false;
                      onLogout();
                    }}
                  >
                    Log Out
                  </button>
                </div>
              </details>
            </>
          ) : (
            <>
              {navButton('login', 'Log In')}
              <button type="button" className="nav-btn nav-btn-primary" onClick={() => setCurrentView('register')}>
                Join Community 🎨
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

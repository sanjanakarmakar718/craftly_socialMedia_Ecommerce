import React, { useEffect, useRef, useState } from 'react';
import PipMascot from '../assets/PipMascot';

export default function Navbar({
  currentView,
  setCurrentView,
  currentUser,
  onLogout,
  onSearchArtist,
}) {
  const [searchInput, setSearchInput] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuContainerRef = useRef(null);

  const accountDropdownViews = [
    'following',
    'saved',
    'cart',
    'checkout',
    'orders',
    'order-confirmation',
    'artist-orders',
    'dashboard',
  ];
  const isAccountMenuActive = accountDropdownViews.includes(currentView);
  const isShopActive = currentView === 'marketplace' || currentView === 'product-detail';
  const isOrdersActive = currentView === 'orders' || currentView === 'order-confirmation';

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handlePointerDown = (event) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleNavigate = (view) => {
    setCurrentView(view);
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (searchInput.trim()) {
      onSearchArtist(searchInput.trim().replace(/^@/, ''));
      setSearchInput('');
      setAccountMenuOpen(false);
      setMobileMenuOpen(false);
    }
  };

  const navPill = (view, label, active = currentView === view) => (
    <button
      type="button"
      className={`nav-btn ${active ? 'nav-btn-active' : 'nav-btn-ghost'}`}
      onClick={() => handleNavigate(view)}
      aria-current={active ? 'page' : undefined}
    >
      {label}
    </button>
  );

  const dropdownItem = (view, label, active = currentView === view) => (
    <button
      type="button"
      className={`nav-menu-item ${active ? 'nav-menu-item-active' : ''}`}
      onClick={() => handleNavigate(view)}
      aria-current={active ? 'page' : undefined}
    >
      <span>{label}</span>
      {active && <span className="nav-active-dot" aria-hidden="true" />}
    </button>
  );

  return (
    <header className="craftly-nav">
      <div className="nav-container">
        {/* Brand Logo */}
        <button
          type="button"
          className="brand-logo"
          onClick={() => handleNavigate(currentUser ? 'feed' : 'explore')}
          title="Craftly Home"
        >
          <span className="brand-mascot-badge">
            <PipMascot pose="sitting" size={34} />
          </span>
          <span className="brand-wordmark">
            <span className="brand-name">
              Craftly <span aria-hidden="true">✨</span>
            </span>
            <span className="brand-tag">Handmade Studio</span>
          </span>
        </button>

        {/* Artisan Search Bar (Desktop & Tablet) */}
        <form onSubmit={handleSearchSubmit} className="public-lookup-bar nav-desktop-search">
          <span className="lookup-icon" aria-hidden="true">🔍</span>
          <input
            type="text"
            className="public-lookup-input"
            placeholder="Search @artisan..."
            aria-label="Search artisan by username"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </form>

        {/* Primary Desktop Navigation */}
        <nav className="nav-primary-links" aria-label="Main navigation">
          {currentUser && navPill('feed', '🌸 Feed')}
          {navPill('explore', '🔍 Explore')}
          {navPill('marketplace', '🛍️ Shop', isShopActive)}
          {currentUser && navPill('profile', '👤 Profile')}
        </nav>

        {/* Right Side Actions & Dropdown */}
        <div className="nav-right-actions">
          {currentUser ? (
            <>
              {currentUser.role === 'CUSTOMER' && (
                <button
                  type="button"
                  className={`nav-btn nav-quick-btn ${currentView === 'cart' || currentView === 'checkout' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                  onClick={() => handleNavigate('cart')}
                  aria-current={currentView === 'cart' ? 'page' : undefined}
                >
                  🛒 Cart
                </button>
              )}

              {currentUser.role === 'ARTIST' && (
                <button
                  type="button"
                  className={`nav-btn nav-quick-btn ${currentView === 'artist-orders' ? 'nav-btn-active' : 'nav-btn-ghost'}`}
                  onClick={() => handleNavigate('artist-orders')}
                  aria-current={currentView === 'artist-orders' ? 'page' : undefined}
                >
                  📦 Orders
                </button>
              )}

              {/* Account Dropdown */}
              <div className="nav-menu" ref={menuContainerRef}>
                <button
                  type="button"
                  className={`nav-user-trigger ${isAccountMenuActive ? 'nav-user-trigger-active' : ''}`}
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Account and studio menu"
                >
                  <span className="nav-user-avatar">
                    {currentUser.profile_picture_url ? (
                      <img src={currentUser.profile_picture_url} alt={currentUser.username} />
                    ) : (
                      <PipMascot pose="frame" size={24} />
                    )}
                  </span>
                  <span className="nav-user-handle">@{currentUser.username}</span>
                  <span className={`nav-caret ${accountMenuOpen ? 'open' : ''}`} aria-hidden="true">⌄</span>
                </button>

                {accountMenuOpen && (
                  <div className="nav-menu-panel" role="menu">
                    <div className="nav-menu-user-card">
                      <strong>{currentUser.full_name || currentUser.username}</strong>
                      <span>
                        {currentUser.role === 'ARTIST' ? '🎨 Artisan Account' : '🛍️ Customer Account'}
                      </span>
                    </div>

                    <span className="nav-menu-heading">Social & Studio</span>
                    {dropdownItem('profile', '🌸 My Profile')}
                    {dropdownItem('following', '🧶 Following')}
                    {dropdownItem('saved', '🔖 Saved Posts')}
                    {dropdownItem('dashboard', '🎨 Creative Space')}

                    <span className="nav-menu-divider" />
                    <span className="nav-menu-heading">Marketplace</span>
                    {currentUser.role === 'CUSTOMER' ? (
                      <>
                        {dropdownItem('cart', '🛒 Shopping Cart', currentView === 'cart' || currentView === 'checkout')}
                        {dropdownItem('orders', '📦 My Orders', isOrdersActive)}
                      </>
                    ) : (
                      dropdownItem('artist-orders', '📦 Artist Orders', currentView === 'artist-orders')
                    )}

                    <span className="nav-menu-divider" />
                    <button
                      type="button"
                      className="nav-menu-item nav-menu-logout"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onLogout();
                      }}
                    >
                      <span>🚪 Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="nav-guest-actions">
              {navPill('login', 'Log In')}
              <button
                type="button"
                className="nav-btn nav-btn-primary"
                onClick={() => handleNavigate('register')}
              >
                Join Community 🎨
              </button>
            </div>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className={`nav-mobile-toggle ${mobileMenuOpen ? 'open' : ''}`}
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav className="nav-mobile-drawer" aria-label="Mobile navigation">
          <form onSubmit={handleSearchSubmit} className="public-lookup-bar nav-mobile-search">
            <span className="lookup-icon" aria-hidden="true">🔍</span>
            <input
              type="text"
              className="public-lookup-input"
              placeholder="Search @artisan..."
              aria-label="Search artisan by username"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </form>

          <div className="nav-mobile-section">
            <span className="nav-menu-heading">Discover</span>
            <div className="nav-mobile-grid">
              {currentUser && navPill('feed', '🌸 Feed')}
              {navPill('explore', '🔍 Explore')}
              {navPill('marketplace', '🛍️ Shop', isShopActive)}
            </div>
          </div>

          {currentUser ? (
            <>
              <div className="nav-mobile-section">
                <span className="nav-menu-heading">Your Studio (@{currentUser.username})</span>
                <div className="nav-mobile-grid">
                  {navPill('profile', '👤 My Profile')}
                  {navPill('following', '🧶 Following')}
                  {navPill('saved', '🔖 Saved Posts')}
                  {navPill('dashboard', '🎨 Creative Space')}
                </div>
              </div>

              <div className="nav-mobile-section">
                <span className="nav-menu-heading">Marketplace</span>
                <div className="nav-mobile-grid">
                  {currentUser.role === 'CUSTOMER' ? (
                    <>
                      {navPill('cart', '🛒 Cart', currentView === 'cart' || currentView === 'checkout')}
                      {navPill('orders', '📦 My Orders', isOrdersActive)}
                    </>
                  ) : (
                    navPill('artist-orders', '📦 Artist Orders', currentView === 'artist-orders')
                  )}
                </div>
              </div>

              <button
                type="button"
                className="nav-btn nav-btn-ghost nav-mobile-logout"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
              >
                🚪 Log Out
              </button>
            </>
          ) : (
            <div className="nav-mobile-section">
              <span className="nav-menu-heading">Account</span>
              <div className="nav-mobile-grid">
                {navPill('login', 'Log In')}
                <button
                  type="button"
                  className="nav-btn nav-btn-primary"
                  onClick={() => handleNavigate('register')}
                >
                  Join Community 🎨
                </button>
              </div>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}

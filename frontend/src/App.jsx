import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import DashboardPlaceholder from './pages/DashboardPlaceholder';
import FeedPage from './pages/FeedPage';
import FollowingPage from './pages/FollowingPage';
import ExplorePage from './pages/ExplorePage';
import SavedPostsPage from './pages/SavedPostsPage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import OrdersPage from './pages/OrdersPage';
import ArtistOrdersPage from './pages/ArtistOrdersPage';
import { authStorage, logoutUser } from './services/api';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentView, setCurrentView] = useState('login');
  const [targetUsername, setTargetUsername] = useState(null); // null means own profile, or string for public profile
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [placedOrder, setPlacedOrder] = useState(null);

  // Restore authenticated session from localStorage on initial load
  useEffect(() => {
    const savedUser = authStorage.getUser();
    const token = authStorage.getToken();
    if (savedUser && token) {
      setCurrentUser(savedUser);
      setCurrentView('profile');
    }
  }, []);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setTargetUsername(null);
    setCurrentView('profile');
  };

  const handleRegisterSuccess = (user) => {
    setCurrentView('login');
  };

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setTargetUsername(null);
    setCurrentView('login');
  };

  const handleSearchArtist = (username) => {
    setTargetUsername(username);
    setCurrentView('profile');
  };

  const handleNavigateToProfile = (username) => {
    setTargetUsername(username);
    setCurrentView('profile');
  };

  const handleNavigateToOwnProfile = () => {
    setTargetUsername(null);
    setCurrentView('profile');
  };

  const handleViewProduct = (productId) => {
    setSelectedProductId(productId);
    setCurrentView('product-detail');
  };

  const handleProfileUpdated = (updatedUser) => {
    if (!targetUsername || targetUsername === updatedUser.username) {
      setCurrentUser(updatedUser);
    }
  };

  return (
    <div className="craftly-app">
      {/* Floating Decorative Doodles (Yarn, Stars, Hearts, Flowers) */}
      <svg className="craft-doodle doodle-1" width="60" height="60" viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="50" r="40" fill="#FFCAD4" />
        <path d="M30 40 Q50 60 70 40 M35 60 Q50 35 65 60" stroke="#FF758F" strokeWidth="4" />
      </svg>

      <svg className="craft-doodle doodle-2" width="70" height="70" viewBox="0 0 100 100" fill="none">
        <polygon points="50,10 63,38 93,38 68,56 78,85 50,68 22,85 32,56 7,38 37,38" fill="#FCF6BD" />
      </svg>

      <svg className="craft-doodle doodle-3" width="55" height="55" viewBox="0 0 100 100" fill="none">
        <path d="M50 85 C20 60 10 40 10 25 C10 12 22 5 35 5 C43 5 48 10 50 15 C52 10 57 5 65 5 C78 5 90 12 90 25 C90 40 80 60 50 85 Z" fill="#D0F4DE" />
      </svg>

      <svg className="craft-doodle doodle-4" width="65" height="65" viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="50" r="42" fill="#E2D4F0" />
        <circle cx="38" cy="38" r="6" fill="#B388FF" />
        <circle cx="62" cy="38" r="6" fill="#B388FF" />
        <circle cx="38" cy="62" r="6" fill="#B388FF" />
        <circle cx="62" cy="62" r="6" fill="#B388FF" />
      </svg>

      {/* Main Navbar */}
      <Navbar
        currentView={currentView}
        setCurrentView={(view) => {
          if (view === 'profile') setTargetUsername(null);
          setCurrentView(view);
        }}
        currentUser={currentUser}
        onLogout={handleLogout}
        onSearchArtist={handleSearchArtist}
      />

      {/* Content Area */}
      <main>
        {currentView === 'register' && (
          <RegisterPage
            onNavigateToLogin={() => setCurrentView('login')}
            onRegisterSuccess={handleRegisterSuccess}
          />
        )}

        {currentView === 'login' && (
          <LoginPage
            onNavigateToRegister={() => setCurrentView('register')}
            onLoginSuccess={handleLoginSuccess}
          />
        )}

        {currentView === 'profile' && (
          <ProfilePage
            targetUsername={targetUsername}
            currentUser={currentUser}
            onProfileUpdated={handleProfileUpdated}
            onBackToOwnProfile={handleNavigateToOwnProfile}
            onNavigateToProfile={handleNavigateToProfile}
            onNavigateToProduct={handleViewProduct}
          />
        )}

        {currentView === 'feed' && currentUser && (
          <FeedPage
            currentUser={currentUser}
            onNavigateToExplore={() => setCurrentView('explore')}
            onNavigateToProfile={handleNavigateToProfile}
            onNavigateToProduct={handleViewProduct}
          />
        )}

        {currentView === 'following' && currentUser && (
          <FollowingPage
            onNavigateToProfile={handleNavigateToProfile}
            onNavigateToExplore={() => setCurrentView('explore')}
          />
        )}

        {currentView === 'explore' && (
          <ExplorePage
            currentUser={currentUser}
            onNavigateToProfile={handleNavigateToProfile}
            onNavigateToProduct={handleViewProduct}
          />
        )}

        {currentView === 'saved' && currentUser && (
          <SavedPostsPage
            currentUser={currentUser}
            onNavigateToExplore={() => setCurrentView('explore')}
            onNavigateToProfile={handleNavigateToProfile}
            onNavigateToProduct={handleViewProduct}
          />
        )}

        {currentView === 'marketplace' && (
          <ProductsPage
            currentUser={currentUser}
            onViewProduct={handleViewProduct}
          />
        )}

        {currentView === 'product-detail' && selectedProductId && (
          <ProductDetailPage
            productId={selectedProductId}
            currentUser={currentUser}
            onBackToMarketplace={() => setCurrentView('marketplace')}
            onNavigateToProfile={handleNavigateToProfile}
          />
        )}

        {currentUser?.role === 'CUSTOMER' && currentView === 'cart' && (
          <CartPage
            onContinueShopping={() => setCurrentView('marketplace')}
            onCheckout={() => setCurrentView('checkout')}
            onViewProduct={handleViewProduct}
          />
        )}

        {currentUser?.role === 'CUSTOMER' && currentView === 'checkout' && (
          <CheckoutPage
            currentUser={currentUser}
            onBackToCart={() => setCurrentView('cart')}
            onOrderPlaced={(order) => {
              setPlacedOrder(order);
              setCurrentView('order-confirmation');
            }}
          />
        )}

        {currentUser?.role === 'CUSTOMER' && currentView === 'order-confirmation' && (
          <OrderConfirmationPage
            order={placedOrder}
            onViewOrders={() => setCurrentView('orders')}
            onContinueShopping={() => setCurrentView('marketplace')}
          />
        )}

        {currentUser?.role === 'CUSTOMER' && currentView === 'orders' && (
          <OrdersPage onViewProduct={handleViewProduct} />
        )}

        {currentUser?.role === 'ARTIST' && currentView === 'artist-orders' && (
          <ArtistOrdersPage />
        )}

        {currentView === 'dashboard' && currentUser && (
          <DashboardPlaceholder
            user={currentUser}
            onLogout={handleLogout}
          />
        )}
      </main>
    </div>
  );
}

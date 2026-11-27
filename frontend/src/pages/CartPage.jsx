import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import { getCart, removeCartItem, updateCartItem } from '../services/api';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(price));
}

export default function CartPage({ onContinueShopping, onCheckout, onViewProduct }) {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyItemId, setBusyItemId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getCart().then((result) => {
      if (!active) return;
      setLoading(false);
      if (result.ok) setCart(result.data.cart);
      else setError(result.data?.message || 'Could not load your cart.');
    });
    return () => {
      active = false;
    };
  }, []);

  const updateCart = async (item, quantity) => {
    setBusyItemId(item.id);
    setError('');
    const result = quantity === null
      ? await removeCartItem(item.id)
      : await updateCartItem(item.id, quantity);
    setBusyItemId(null);
    if (result.ok) setCart(result.data.cart);
    else setError(result.data?.message || 'Could not update your cart.');
  };

  if (loading) {
    return (
      <div className="shopping-state">
        <PipMascot pose="sitting" size={100} />
        <h1>Loading your cart...</h1>
      </div>
    );
  }

  return (
    <div className="shopping-page">
      <header className="shopping-page-header">
        <div>
          <p className="shopping-eyebrow">Your handmade finds</p>
          <h1>Your Cart</h1>
        </div>
        <button className="nav-btn nav-btn-ghost" onClick={onContinueShopping}>
          ← Continue shopping
        </button>
      </header>

      {error && <div className="alert-box alert-error">{error}</div>}

      {!cart?.items?.length ? (
        <div className="shopping-empty">
          <PipMascot pose="confused" size={110} />
          <h2>Your cart is waiting for something lovely.</h2>
          <p>Explore handmade creations from independent artists.</p>
          <button className="nav-btn nav-btn-primary" onClick={onContinueShopping}>
            Browse the Shop
          </button>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items-list">
            {cart.items.map((item) => (
              <article className="cart-item-card" key={item.id}>
                <button
                  type="button"
                  className="cart-item-image-button"
                  onClick={() => onViewProduct(item.product.id)}
                  aria-label={`View ${item.product.name}`}
                >
                  <img src={item.product.image_url} alt={item.product.name} />
                </button>
                <div className="cart-item-details">
                  <span className="product-category">{item.product.category_display}</span>
                  <button
                    type="button"
                    className="cart-item-name"
                    onClick={() => onViewProduct(item.product.id)}
                  >
                    {item.product.name}
                  </button>
                  <p className="cart-item-artist">
                    By {item.product.artist.full_name || `@${item.product.artist.username}`}
                  </p>
                  <p className="cart-item-unit-price">{formatPrice(item.unit_price)} each</p>
                  {!item.product.is_available && (
                    <p className="cart-unavailable-message">
                      This product is no longer available. Remove it to continue.
                    </p>
                  )}
                  <div className="cart-item-controls">
                    <div className="quantity-control" aria-label="Product quantity">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={busyItemId === item.id || item.quantity <= 1}
                        onClick={() => updateCart(item, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={busyItemId === item.id || !item.product.is_available}
                        onClick={() => updateCart(item, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="cart-remove-button"
                      disabled={busyItemId === item.id}
                      onClick={() => updateCart(item, null)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <strong className="cart-item-subtotal">{formatPrice(item.subtotal)}</strong>
              </article>
            ))}
          </div>

          <aside className="cart-summary-card">
            <h2>Order Summary</h2>
            <div className="cart-summary-row">
              <span>Items ({cart.items.reduce((count, item) => count + item.quantity, 0)})</span>
              <strong>{formatPrice(cart.total)}</strong>
            </div>
            <p className="cart-summary-note">Delivery details are collected at checkout.</p>
            <button
              type="button"
              className="btn-submit"
              onClick={onCheckout}
              disabled={cart.items.some((item) => !item.product.is_available)}
            >
              Continue to Checkout
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}

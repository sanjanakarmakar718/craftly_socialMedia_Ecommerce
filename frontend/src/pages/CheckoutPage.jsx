import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import { getCart, placeOrder } from '../services/api';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(price));
}

const initialDetails = {
  full_name: '',
  contact_number: '',
  delivery_address: '',
  city: '',
  state: '',
  pin_code: '',
};

export default function CheckoutPage({ currentUser, onBackToCart, onOrderPlaced }) {
  const [cart, setCart] = useState(null);
  const [details, setDetails] = useState({
    ...initialDetails,
    full_name: currentUser?.full_name || '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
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

  const handleChange = (event) => {
    setDetails((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    const result = await placeOrder(details);
    setSubmitting(false);
    if (result.ok && result.data.success) {
      onOrderPlaced(result.data.order);
    } else {
      setError(result.data?.message || 'Could not place your order.');
    }
  };

  if (loading) {
    return (
      <div className="shopping-state">
        <PipMascot pose="sitting" size={100} />
        <h1>Preparing checkout...</h1>
      </div>
    );
  }

  if (!cart?.items?.length) {
    return (
      <div className="shopping-page">
        <div className="shopping-empty">
          <h1>Your cart is empty.</h1>
          <p>Add a handmade creation before checking out.</p>
          <button className="nav-btn nav-btn-ghost" onClick={onBackToCart}>
            Back to Cart
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="shopping-page">
      <header className="shopping-page-header">
        <div>
          <p className="shopping-eyebrow">Almost yours</p>
          <h1>Checkout</h1>
        </div>
        <button className="nav-btn nav-btn-ghost" onClick={onBackToCart}>
          ← Back to Cart
        </button>
      </header>

      {error && <div className="alert-box alert-error">{error}</div>}

      <div className="checkout-layout">
        <form className="checkout-form-card" onSubmit={handleSubmit}>
          <h2>Delivery Details</h2>
          <div className="checkout-fields">
            <label>
              Full name
              <input
                className="craft-input"
                name="full_name"
                value={details.full_name}
                onChange={handleChange}
                maxLength={150}
                required
              />
            </label>
            <label>
              Contact number
              <input
                className="craft-input"
                name="contact_number"
                type="tel"
                value={details.contact_number}
                onChange={handleChange}
                maxLength={20}
                required
              />
            </label>
            <label className="checkout-address-field">
              Delivery address
              <textarea
                className="craft-input"
                name="delivery_address"
                value={details.delivery_address}
                onChange={handleChange}
                maxLength={1000}
                rows={3}
                required
              />
            </label>
            <label>
              City
              <input
                className="craft-input"
                name="city"
                value={details.city}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </label>
            <label>
              State
              <input
                className="craft-input"
                name="state"
                value={details.state}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </label>
            <label>
              PIN code
              <input
                className="craft-input"
                name="pin_code"
                value={details.pin_code}
                onChange={handleChange}
                maxLength={10}
                required
              />
            </label>
          </div>
          <p className="checkout-payment-note">Payment on delivery · No payment is collected online.</p>
          <button className="btn-submit checkout-submit" type="submit" disabled={submitting}>
            {submitting ? 'Placing Order...' : 'Place Order'}
          </button>
        </form>

        <aside className="checkout-summary-card">
          <h2>Order Summary</h2>
          {cart.items.map((item) => (
            <div className="checkout-summary-item" key={item.id}>
              <span>{item.product.name} × {item.quantity}</span>
              <strong>{formatPrice(item.subtotal)}</strong>
            </div>
          ))}
          <div className="checkout-total-row">
            <span>Total</span>
            <strong>{formatPrice(cart.total)}</strong>
          </div>
          <p className="cart-summary-note">Your final total is verified securely when you place the order.</p>
        </aside>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import { INDIAN_CITIES_BY_STATE } from '../components/LocationField';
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

const OTHER_CITY = '__other__';
const STATE_NAMES = Object.keys(INDIAN_CITIES_BY_STATE);

function getContactNumberError(value) {
  if (!value) {
    return 'Please enter your 10-digit mobile number.';
  }
  if (/[^0-9]/.test(value)) {
    return 'Contact number must contain digits 0-9 only (no letters, spaces, or special characters).';
  }
  if (value.length !== 10) {
    return 'Enter a valid 10-digit Indian mobile number.';
  }
  return '';
}

export default function CheckoutPage({ currentUser, onBackToCart, onOrderPlaced }) {
  const [cart, setCart] = useState(null);
  const [details, setDetails] = useState({
    ...initialDetails,
    full_name: currentUser?.full_name || '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [cityIsCustom, setCityIsCustom] = useState(false);
  const [contactError, setContactError] = useState('');
  const [pinError, setPinError] = useState('');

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
    const { name, value } = event.target;
    if (name === 'state') {
      setCityIsCustom(false);
      setDetails((previous) => ({ ...previous, state: value, city: '' }));
      return;
    }

    if (name === 'contact_number') {
      setError('');
      setDetails((previous) => ({ ...previous, contact_number: value }));
      if (/[^0-9]/.test(value)) {
        setContactError('Contact number must contain digits 0-9 only (no letters, spaces, or special characters).');
      } else if (value.length > 10) {
        setContactError('Contact number must be exactly 10 digits.');
      } else {
        setContactError('');
      }
      return;
    }

    if (name === 'pin_code') {
      setPinError('');
      setDetails((previous) => ({ ...previous, pin_code: value.replace(/\D/g, '').slice(0, 6) }));
      return;
    }

    setDetails((previous) => ({ ...previous, [name]: value }));
  };

  const handleContactBlur = () => {
    if (details.contact_number) {
      setContactError(getContactNumberError(details.contact_number));
    }
  };

  const handleCityChange = (event) => {
    const { value } = event.target;
    setCityIsCustom(value === OTHER_CITY);
    setDetails((previous) => ({
      ...previous,
      city: value === OTHER_CITY ? '' : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextContactError = getContactNumberError(details.contact_number);
    const nextPinError = /^\d{6}$/.test(details.pin_code) ? '' : 'Enter a valid six-digit PIN code.';

    setContactError(nextContactError);
    setPinError(nextPinError);

    if (nextContactError || nextPinError) {
      setError(nextContactError || nextPinError);
      return;
    }

    setSubmitting(true);
    setError('');
    const result = await placeOrder(details);
    setSubmitting(false);
    if (result.ok && result.data.success) {
      onOrderPlaced(result.data.order);
    } else {
      const apiErrors = result.data?.errors || {};
      if (apiErrors.contact_number?.[0]) {
        setContactError(String(apiErrors.contact_number[0]));
      }
      if (apiErrors.pin_code?.[0]) {
        setPinError(String(apiErrors.pin_code[0]));
      }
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
                className={`craft-input ${contactError ? 'input-error' : ''}`}
                name="contact_number"
                type="tel"
                inputMode="numeric"
                placeholder="10-digit mobile number"
                value={details.contact_number}
                onChange={handleChange}
                onBlur={handleContactBlur}
                maxLength={15}
                autoComplete="tel-national"
                aria-invalid={Boolean(contactError)}
                aria-describedby={contactError ? 'checkout-contact-error' : 'checkout-contact-hint'}
                required
              />
              {contactError ? (
                <span className="checkout-field-error" id="checkout-contact-error">{contactError}</span>
              ) : (
                <span className="checkout-field-hint" id="checkout-contact-hint">
                  Enter a 10-digit Indian mobile number (digits only) so the artist can contact you.
                </span>
              )}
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
              <select
                className="craft-input"
                name="city"
                value={cityIsCustom ? OTHER_CITY : details.city}
                onChange={handleCityChange}
                disabled={!details.state}
                required
              >
                <option value="">
                  {details.state ? 'Choose a city' : 'Choose a state first'}
                </option>
                {(INDIAN_CITIES_BY_STATE[details.state] || []).map((city) => (
                  <option value={city} key={city}>{city}</option>
                ))}
                {details.state && <option value={OTHER_CITY}>My city is not listed</option>}
              </select>
              {cityIsCustom && (
                <input
                  className="craft-input"
                  name="city"
                  value={details.city}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="Enter your city"
                  aria-label="Enter your city"
                  required
                />
              )}
            </label>
            <label>
              State
              <select
                className="craft-input"
                name="state"
                value={details.state}
                onChange={handleChange}
                required
              >
                <option value="">Choose a state or union territory</option>
                {STATE_NAMES.map((state) => (
                  <option value={state} key={state}>{state}</option>
                ))}
              </select>
            </label>
            <label>
              PIN code
              <input
                className="craft-input"
                name="pin_code"
                type="text"
                inputMode="numeric"
                value={details.pin_code}
                onChange={handleChange}
                maxLength={6}
                autoComplete="postal-code"
                aria-invalid={Boolean(pinError)}
                aria-describedby={pinError ? 'checkout-pin-error' : 'checkout-pin-hint'}
                required
              />
              {pinError ? (
                <span className="checkout-field-error" id="checkout-pin-error">{pinError}</span>
              ) : (
                <span className="checkout-field-hint" id="checkout-pin-hint">
                  Use the six-digit postal PIN for this address. We can’t verify city/state matches yet.
                </span>
              )}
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

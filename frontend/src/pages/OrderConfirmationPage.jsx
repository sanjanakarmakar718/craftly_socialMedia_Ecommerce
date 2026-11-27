import React from 'react';
import PipMascot from '../assets/PipMascot';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(price));
}

export default function OrderConfirmationPage({ order, onViewOrders, onContinueShopping }) {
  if (!order) {
    return (
      <div className="shopping-page">
        <div className="shopping-empty">
          <h1>Order confirmation unavailable</h1>
          <p>You can still find placed orders in your order history.</p>
          <button className="nav-btn nav-btn-primary" onClick={onViewOrders}>
            View My Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="shopping-page">
      <section className="order-confirmation-card">
        <PipMascot pose="customer" size={116} />
        <p className="shopping-eyebrow">Made with care, on its way soon</p>
        <h1>Thank you for your order!</h1>
        <p>Order #{order.id} has been placed successfully.</p>
        <div className="confirmation-total">
          <span>Total · Payment on delivery</span>
          <strong>{formatPrice(order.total_amount)}</strong>
        </div>
        <p className="confirmation-address">
          Delivering to {order.full_name}, {order.delivery_address}, {order.city}, {order.state} {order.pin_code}
        </p>
        <div className="order-confirmation-actions">
          <button className="nav-btn nav-btn-ghost" onClick={onViewOrders}>View My Orders</button>
          <button className="nav-btn nav-btn-primary" onClick={onContinueShopping}>Continue Shopping</button>
        </div>
      </section>
    </div>
  );
}

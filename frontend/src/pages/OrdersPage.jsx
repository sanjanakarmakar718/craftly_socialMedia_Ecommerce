import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import ModalOverlay from '../components/ModalOverlay';
import { cancelOrder, getOrder, getOrders } from '../services/api';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(price));
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function canCancelOrder(order) {
  if (!order || !['PENDING', 'CONFIRMED'].includes(order.status)) {
    return false;
  }
  return !(order.items || []).some((item) => ['SHIPPED', 'DELIVERED'].includes(item.status));
}

export default function OrdersPage({ onViewProduct }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [cancelTargetOrder, setCancelTargetOrder] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;
    getOrders().then((result) => {
      if (!active) return;
      setLoading(false);
      if (result.ok) setOrders(result.data.orders || []);
      else setError(result.data?.message || 'Could not load your orders.');
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleOrderDetails = async (orderId) => {
    if (selectedOrderId === orderId) {
      setSelectedOrderId(null);
      setSelectedOrder(null);
      return;
    }
    setSelectedOrderId(orderId);
    setSelectedOrder(null);
    setLoadingDetails(true);
    setError('');
    const result = await getOrder(orderId);
    setLoadingDetails(false);
    if (result.ok) setSelectedOrder(result.data.order);
    else setError(result.data?.message || 'Could not load order details.');
  };

  const handleConfirmCancel = async () => {
    if (!cancelTargetOrder || cancellingId) return;

    const targetId = cancelTargetOrder.id;
    setCancellingId(targetId);
    setError('');
    setSuccessMessage('');

    const result = await cancelOrder(targetId);
    setCancellingId(null);

    if (result.ok && result.data.success) {
      const updatedOrder = result.data.order;
      setOrders((previous) =>
        previous.map((item) => (item.id === targetId ? updatedOrder : item))
      );
      if (selectedOrderId === targetId) {
        setSelectedOrder(updatedOrder);
        const refreshed = await getOrder(targetId);
        if (refreshed.ok && refreshed.data.order) {
          setSelectedOrder(refreshed.data.order);
        }
      }
      setCancelTargetOrder(null);
      setSuccessMessage(result.data.message || `Order #${targetId} has been cancelled.`);
    } else {
      setCancelTargetOrder(null);
      setError(result.data?.message || 'Could not cancel this order.');
    }
  };

  if (loading) {
    return (
      <div className="shopping-state">
        <PipMascot pose="sitting" size={100} />
        <h1>Finding your orders...</h1>
      </div>
    );
  }

  return (
    <div className="shopping-page">
      <header className="shopping-page-header">
        <div>
          <p className="shopping-eyebrow">Your handmade purchases</p>
          <h1>My Orders</h1>
        </div>
      </header>

      {successMessage && (
        <div className="alert-box alert-success" role="status">
          <span>✨</span>
          <span>{successMessage}</span>
        </div>
      )}
      {error && <div className="alert-box alert-error">{error}</div>}

      {orders.length === 0 ? (
        <div className="shopping-empty">
          <PipMascot pose="confused" size={110} />
          <h2>No orders yet.</h2>
          <p>Your purchases will appear here after checkout.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div className="order-card-header">
                <div>
                  <p className="order-number">Order #{order.id}</p>
                  <p className="order-date">{formatDate(order.created_at)}</p>
                </div>
                <span className={`order-status order-status-${order.status.toLowerCase()}`}>
                  {order.status_display}
                </span>
              </div>
              <div className="order-card-footer">
                <p>{order.items.length} {order.items.length === 1 ? 'product' : 'products'} · {formatPrice(order.total_amount)}</p>
                <div className="order-card-actions">
                  {canCancelOrder(order) && (
                    <button
                      type="button"
                      className="nav-btn order-cancel-button"
                      onClick={() => setCancelTargetOrder(order)}
                      disabled={cancellingId === order.id}
                    >
                      {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="nav-btn nav-btn-ghost"
                    onClick={() => toggleOrderDetails(order.id)}
                  >
                    {selectedOrderId === order.id ? 'Hide Details' : 'View Details'}
                  </button>
                </div>
              </div>
              {selectedOrderId === order.id && (
                <div className="order-details">
                  {loadingDetails && <p>Loading order details...</p>}
                  {selectedOrder && (
                    <>
                      <h2>Ordered products</h2>
                      {selectedOrder.items.map((item) => (
                        <div className="order-item-row" key={item.id}>
                          <button
                            type="button"
                            className="order-item-image"
                            onClick={() => onViewProduct(item.product.id)}
                            aria-label={`View ${item.product.name}`}
                          >
                            <img src={item.product.image_url} alt={item.product.name} />
                          </button>
                          <div className="order-item-info">
                            <button
                              type="button"
                              className="cart-item-name"
                              onClick={() => onViewProduct(item.product.id)}
                            >
                              {item.product.name}
                            </button>
                            <p>By {item.product.artist.full_name || `@${item.product.artist.username}`}</p>
                            <p>{item.quantity} × {formatPrice(item.price_at_purchase)}</p>
                            <p>
                              Fulfillment:{' '}
                              <span className={`order-status order-status-${item.status.toLowerCase()}`}>
                                {item.status_display}
                              </span>
                            </p>
                          </div>
                          <strong>{formatPrice(item.subtotal)}</strong>
                        </div>
                      ))}
                      <div className="order-delivery-details">
                        <h2>Delivery address</h2>
                        <p>{selectedOrder.full_name} · {selectedOrder.contact_number}</p>
                        <p>
                          {selectedOrder.delivery_address}, {selectedOrder.city}, {selectedOrder.state} {selectedOrder.pin_code}
                        </p>
                        <p>Payment on delivery · {selectedOrder.payment_status.toLowerCase()}</p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {cancelTargetOrder && (
        <ModalOverlay onClose={() => !cancellingId && setCancelTargetOrder(null)}>
          <div
            className="modal-dialog-card confirm-dialog-card"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => !cancellingId && setCancelTargetOrder(null)}
              aria-label="Close"
            >
              ✕
            </button>
            <div className="confirm-dialog-content">
              <PipMascot pose="confused" size={88} />
              <h2 id="cancel-order-title">Cancel Order #{cancelTargetOrder.id}?</h2>
              <p>
                Are you sure you want to cancel this order of{' '}
                <strong>{formatPrice(cancelTargetOrder.total_amount)}</strong>? This action cannot be undone.
              </p>
              <div className="confirm-dialog-actions">
                <button
                  type="button"
                  className="nav-btn nav-btn-ghost"
                  onClick={() => setCancelTargetOrder(null)}
                  disabled={Boolean(cancellingId)}
                >
                  Keep Order
                </button>
                <button
                  type="button"
                  className="nav-btn order-cancel-confirm-button"
                  onClick={handleConfirmCancel}
                  disabled={Boolean(cancellingId)}
                >
                  {cancellingId ? 'Cancelling...' : 'Yes, Cancel Order'}
                </button>
              </div>
            </div>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import {
  getArtistOrder,
  getArtistOrders,
  updateArtistOrderItemStatus,
} from '../services/api';

const statusLabels = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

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

export default function ArtistOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingDetailsId, setLoadingDetailsId] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [busyItemId, setBusyItemId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getArtistOrders().then((result) => {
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
    setLoadingDetailsId(orderId);
    setError('');
    const result = await getArtistOrder(orderId);
    setLoadingDetailsId(null);
    if (result.ok) setSelectedOrder(result.data.order);
    else setError(result.data?.message || 'Could not load order details.');
  };

  const handleStatusChange = async (itemId, itemStatus) => {
    setBusyItemId(itemId);
    setError('');
    const result = await updateArtistOrderItemStatus(itemId, itemStatus);
    setBusyItemId(null);
    if (!result.ok) {
      setError(result.data?.message || 'Could not update this order item.');
      return;
    }

    const updatedItem = result.data.order_item;
    const updateOrderItems = (order) => ({
      ...order,
      items: order.items.map((item) => item.id === itemId ? updatedItem : item),
    });
    setOrders((previous) => previous.map((order) => (
      order.items.some((item) => item.id === itemId) ? updateOrderItems(order) : order
    )));
    setSelectedOrder((previous) => (
      previous?.items.some((item) => item.id === itemId)
        ? updateOrderItems(previous)
        : previous
    ));
  };

  if (loading) {
    return (
      <div className="shopping-state">
        <PipMascot pose="sitting" size={100} />
        <h1>Loading your orders...</h1>
      </div>
    );
  }

  return (
    <div className="shopping-page">
      <header className="shopping-page-header">
        <div>
          <p className="shopping-eyebrow">Fulfill with care</p>
          <h1>Artist Orders</h1>
        </div>
      </header>

      {error && <div className="alert-box alert-error">{error}</div>}

      {orders.length === 0 ? (
        <div className="shopping-empty">
          <PipMascot pose="confused" size={110} />
          <h2>No orders for your creations yet.</h2>
          <p>Orders containing your products will appear here.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-card artist-order-card" key={order.id}>
              <div className="order-card-header">
                <div>
                  <p className="order-number">Order #{order.id}</p>
                  <p className="order-date">{formatDate(order.created_at)}</p>
                </div>
                <p className="artist-order-customer">
                  Customer: <strong>{order.customer_name}</strong>
                </p>
              </div>

              <div className="artist-order-items">
                {order.items.map((item) => (
                  <div className="artist-order-item" key={item.id}>
                    <img
                      className="artist-order-product-image"
                      src={item.product.image_url}
                      alt={item.product.name}
                    />
                    <div className="artist-order-product">
                      <h2>{item.product.name}</h2>
                      <p>Quantity: {item.quantity}</p>
                      <p>Price at purchase: {formatPrice(item.price_at_purchase)}</p>
                    </div>
                    <div className="artist-order-status">
                      <span className={`order-status order-status-${item.status.toLowerCase()}`}>
                        {item.status_display}
                      </span>
                      <label>
                        Update status
                        <select
                          className="craft-input"
                          value={item.status}
                          onChange={(event) => handleStatusChange(item.id, event.target.value)}
                          disabled={busyItemId === item.id || item.available_statuses.length === 0}
                        >
                          <option value={item.status}>{item.status_display}</option>
                          {item.available_statuses.map((nextStatus) => (
                            <option value={nextStatus} key={nextStatus}>
                              {statusLabels[nextStatus]}
                            </option>
                          ))}
                        </select>
                      </label>
                      {busyItemId === item.id && <small>Saving status...</small>}
                    </div>
                  </div>
                ))}
              </div>

              <div className="artist-order-footer">
                <button
                  type="button"
                  className="nav-btn nav-btn-ghost"
                  onClick={() => toggleOrderDetails(order.id)}
                >
                  {selectedOrderId === order.id ? 'Hide Delivery Details' : 'View Delivery Details'}
                </button>
              </div>

              {selectedOrderId === order.id && (
                <div className="order-delivery-details artist-delivery-details">
                  {loadingDetailsId === order.id && <p>Loading delivery details...</p>}
                  {selectedOrder && selectedOrder.id === order.id && (
                    <>
                      <h2>Delivery details</h2>
                      <p><strong>{selectedOrder.customer_name}</strong> · {selectedOrder.contact_number}</p>
                      <p>
                        {selectedOrder.delivery_address}, {selectedOrder.city}, {selectedOrder.state} {selectedOrder.pin_code}
                      </p>
                      <h2>Your products in this order</h2>
                      <p>{selectedOrder.items.map((item) => item.product.name).join(', ')}</p>
                    </>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

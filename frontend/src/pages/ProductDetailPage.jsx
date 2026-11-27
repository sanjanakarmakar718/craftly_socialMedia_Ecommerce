import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import ProductFormModal from '../components/ProductFormModal';
import { addCartItem, deleteProduct, getProduct } from '../services/api';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(price));
}

export default function ProductDetailPage({
  productId,
  currentUser,
  onBackToMarketplace,
  onNavigateToProfile,
}) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEditForm, setShowEditForm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [cartLoading, setCartLoading] = useState(false);
  const [cartMessage, setCartMessage] = useState('');
  const [cartMessageType, setCartMessageType] = useState('success');

  useEffect(() => {
    let isMounted = true;

    async function loadProduct() {
      setLoading(true);
      setError('');
      const result = await getProduct(productId);
      if (!isMounted) return;
      setLoading(false);

      if (result.ok && result.data.success) {
        setProduct(result.data.product);
      } else {
        setError(result.data?.message || 'Could not load this product.');
      }
    }

    loadProduct();
    return () => {
      isMounted = false;
    };
  }, [productId]);

  const isOwner = Boolean(
    currentUser && product && currentUser.username === product.artist.username
  );

  const handleDelete = async () => {
    if (!window.confirm('Delete this product? This cannot be undone.')) return;

    setDeleteLoading(true);
    setDeleteError('');
    const result = await deleteProduct(product.id);
    setDeleteLoading(false);

    if (result.ok && result.data.success) {
      onBackToMarketplace();
    } else {
      setDeleteError(result.data?.message || 'Could not delete this product.');
    }
  };

  const handleAddToCart = async () => {
    setCartLoading(true);
    setCartMessage('');
    const result = await addCartItem(product.id);
    setCartLoading(false);
    setCartMessage(result.data?.message || (
      result.ok ? 'Product added to your cart.' : 'Could not add this product to your cart.'
    ));
    setCartMessageType(result.ok ? 'success' : 'error');
  };

  if (loading) {
    return (
      <div className="products-state">
        <PipMascot pose="sitting" size={110} />
        <h2>Loading product...</h2>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="products-state products-empty">
        <PipMascot pose="confused" size={120} />
        <h2>{error || 'Product not found.'}</h2>
        <button className="nav-btn nav-btn-ghost" onClick={onBackToMarketplace}>
          ← Back to Marketplace
        </button>
      </div>
    );
  }

  return (
    <div className="product-detail-page">
      <button className="nav-btn nav-btn-ghost product-back-button" onClick={onBackToMarketplace}>
        ← Back to Marketplace
      </button>

      <article className="product-detail-card">
        <div className="product-detail-image-wrap">
          <img src={product.image_url} alt={product.name} className="product-detail-image" />
          {!product.is_available && <span className="product-unavailable-badge">Unavailable</span>}
        </div>

        <div className="product-detail-content">
          <span className="product-category">{product.category_display}</span>
          <h1 className="product-detail-title">{product.name}</h1>
          <p className="product-detail-price">{formatPrice(product.price)}</p>
          <button
            type="button"
            className="product-artist-link"
            onClick={() => onNavigateToProfile(product.artist.username)}
          >
            Handmade by {product.artist.full_name || `@${product.artist.username}`}
            <span>@{product.artist.username}</span>
          </button>

          {currentUser?.role === 'CUSTOMER' && product.is_available && (
            <button
              type="button"
              className="nav-btn nav-btn-primary product-detail-cart-button"
              onClick={handleAddToCart}
              disabled={cartLoading}
            >
              {cartLoading ? 'Adding...' : 'Add to Cart'}
            </button>
          )}
          {cartMessage && (
            <div className={`alert-box ${cartMessageType === 'error' ? 'alert-error' : 'alert-success'}`}>
              {cartMessage}
            </div>
          )}

          <div className="product-description">
            <h2>About this creation</h2>
            <p>{product.description || 'The artist has not added a description yet.'}</p>
          </div>

          {isOwner && (
            <div className="product-owner-actions">
              <button
                className="nav-btn nav-btn-primary"
                onClick={() => setShowEditForm(true)}
              >
                ✏️ Edit Product
              </button>
              <button
                className="nav-btn product-delete-button"
                onClick={handleDelete}
                disabled={deleteLoading}
              >
                {deleteLoading ? 'Deleting...' : '🗑️ Delete Product'}
              </button>
            </div>
          )}
          {deleteError && <div className="alert-box alert-error">{deleteError}</div>}
        </div>
      </article>

      {showEditForm && (
        <ProductFormModal
          product={product}
          onClose={() => setShowEditForm(false)}
          onProductSaved={setProduct}
        />
      )}
    </div>
  );
}

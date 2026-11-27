import React from 'react';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(price));
}

export default function ProductCard({ product, onOpenProduct, currentUser, onAddToCart }) {
  return (
    <article
      className="product-card"
      role="button"
      tabIndex={0}
      onClick={() => onOpenProduct(product.id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpenProduct(product.id);
        }
      }}
    >
      <div className="product-card-image-wrap">
        <img
          className="product-card-image"
          src={product.image_url}
          alt={product.name}
          loading="lazy"
        />
        {!product.is_available && <span className="product-unavailable-badge">Unavailable</span>}
      </div>
      <div className="product-card-content">
        <span className="product-category">{product.category_display}</span>
        <h2 className="product-card-name">{product.name}</h2>
        <p className="product-card-price">{formatPrice(product.price)}</p>
        <p className="product-card-artist">
          By {product.artist.full_name || `@${product.artist.username}`}
        </p>
        {product.artist.location && (
          <p className="product-card-artist-location">📍 {product.artist.location}</p>
        )}
        {currentUser?.role === 'CUSTOMER' && product.is_available && (
          <button
            type="button"
            className="nav-btn nav-btn-primary product-card-cart-button"
            onClick={(event) => {
              event.stopPropagation();
              onAddToCart(product.id);
            }}
            onKeyDown={(event) => event.stopPropagation()}
          >
            Add to Cart
          </button>
        )}
      </div>
    </article>
  );
}

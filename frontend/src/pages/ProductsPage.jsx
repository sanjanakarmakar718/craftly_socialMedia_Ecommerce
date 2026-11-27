import React, { useEffect, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import ProductCard from '../components/ProductCard';
import ProductFormModal from '../components/ProductFormModal';
import { addCartItem, getProducts } from '../services/api';

const categories = [
  ['ART', 'Art'],
  ['HOME_DECOR', 'Home Decor'],
  ['JEWELRY', 'Jewelry'],
  ['CLOTHING', 'Clothing'],
  ['ACCESSORIES', 'Accessories'],
  ['TOYS', 'Toys'],
  ['OTHER', 'Other'],
];

export default function ProductsPage({ currentUser, onViewProduct }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [nextPage, setNextPage] = useState(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [cartMessage, setCartMessage] = useState('');
  const [cartMessageType, setCartMessageType] = useState('success');

  const loadProducts = async (page = 1, append = false, filters = {}) => {
    if (page === 1) setLoading(true);
    else setLoadingMore(true);

    const result = await getProducts(
      page,
      filters.category ?? category,
      filters.search ?? activeSearch,
    );

    if (page === 1) setLoading(false);
    else setLoadingMore(false);

    if (result.ok) {
      const newProducts = result.data.results || [];
      setProducts(append ? (previous) => [...previous, ...newProducts] : newProducts);
      setNextPage(result.data.next ? page + 1 : null);
      setError('');
    } else {
      setError(result.data?.message || 'Could not load products.');
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const searchTerm = search.trim();
    setActiveSearch(searchTerm);
    loadProducts(1, false, { category, search: searchTerm });
  };

  const handleCategoryChange = (event) => {
    const selectedCategory = event.target.value;
    setCategory(selectedCategory);
    loadProducts(1, false, { category: selectedCategory, search: activeSearch });
  };

  const handleProductSaved = (product) => {
    setProducts((previous) => {
      const withoutProduct = previous.filter((item) => item.id !== product.id);
      return product.is_available ? [product, ...withoutProduct] : withoutProduct;
    });
  };

  const handleAddToCart = async (productId) => {
    setCartMessage('');
    const result = await addCartItem(productId);
    setCartMessage(result.data?.message || (
      result.ok ? 'Product added to your cart.' : 'Could not add this product to your cart.'
    ));
    setCartMessageType(result.ok ? 'success' : 'error');
  };

  return (
    <div className="products-page-wrapper">
      <header className="products-page-header">
        <div className="products-heading">
          <PipMascot pose="customer" size={76} />
          <div>
            <h1 className="products-page-title">Handmade Marketplace</h1>
            <p className="products-page-subtitle">Find thoughtful goods made by independent artists.</p>
          </div>
        </div>
        {currentUser?.role === 'ARTIST' && (
          <button className="btn-submit add-product-button" onClick={() => setShowProductForm(true)}>
            ＋ Add Product
          </button>
        )}
      </header>

      <div className="products-filters">
        <form className="products-search" onSubmit={handleSearch}>
          <input
            className="craft-input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products or artists..."
          />
          <button className="nav-btn nav-btn-primary" type="submit">Search</button>
        </form>
        <select
          className="craft-input product-select product-category-filter"
          value={category}
          onChange={handleCategoryChange}
          aria-label="Filter products by category"
        >
          <option value="">All categories</option>
          {categories.map(([value, label]) => (
            <option value={value} key={value}>{label}</option>
          ))}
        </select>
      </div>

      {error && <div className="alert-box alert-error">{error}</div>}
      {cartMessage && (
        <div className={`alert-box ${cartMessageType === 'error' ? 'alert-error' : 'alert-success'}`}>
          {cartMessage}
        </div>
      )}

      {loading ? (
        <div className="products-state">
          <PipMascot pose="sitting" size={110} />
          <h2>Finding handmade treasures...</h2>
        </div>
      ) : products.length === 0 ? (
        <div className="products-state products-empty">
          <PipMascot pose="confused" size={120} />
          <h2>{error ? 'Marketplace is unavailable right now.' : 'No products found yet.'}</h2>
          <p>{!error && 'Try another category or search, or check back as artists add their work.'}</p>
        </div>
      ) : (
        <>
          <div className="products-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpenProduct={onViewProduct}
                currentUser={currentUser}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
          {nextPage && (
            <div className="products-load-more">
              <button
                className="nav-btn nav-btn-ghost"
                onClick={() => loadProducts(nextPage, true)}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading...' : 'Load More Products'}
              </button>
            </div>
          )}
        </>
      )}

      {showProductForm && (
        <ProductFormModal
          onClose={() => setShowProductForm(false)}
          onProductSaved={handleProductSaved}
        />
      )}
    </div>
  );
}

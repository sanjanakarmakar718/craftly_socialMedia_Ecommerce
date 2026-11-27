import React, { useEffect, useRef, useState } from 'react';
import PipMascot from '../assets/PipMascot';
import ModalOverlay from './ModalOverlay';
import { createProduct, updateProduct } from '../services/api';

const categories = [
  ['ART', 'Art'],
  ['HOME_DECOR', 'Home Decor'],
  ['JEWELRY', 'Jewelry'],
  ['CLOTHING', 'Clothing'],
  ['ACCESSORIES', 'Accessories'],
  ['TOYS', 'Toys'],
  ['OTHER', 'Other'],
];

export default function ProductFormModal({ product = null, onClose, onProductSaved }) {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price || '',
    category: product?.category || 'ART',
    is_available: product?.is_available ?? true,
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(product?.image_url || '');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const previewObjectUrl = useRef(null);

  useEffect(() => () => {
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setErrorMessage('');
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setErrorMessage('Choose a JPG, PNG, or WEBP product image.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Product images must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }

    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    previewObjectUrl.current = URL.createObjectURL(file);
    setSelectedImage(file);
    setPreviewUrl(previewObjectUrl.current);
    setErrorMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setLoading(true);

    const data = new FormData();
    data.append('name', formData.name.trim());
    data.append('description', formData.description.trim());
    data.append('price', formData.price);
    data.append('category', formData.category);
    data.append('is_available', String(formData.is_available));
    if (selectedImage) data.append('image', selectedImage);

    const result = product
      ? await updateProduct(product.id, data)
      : await createProduct(data);
    setLoading(false);

    if (result.ok && result.data.success) {
      onProductSaved(result.data.product);
      onClose();
    } else {
      setErrorMessage(result.data?.message || 'Could not save this product.');
    }
  };

  return (
    <ModalOverlay onClose={loading ? undefined : onClose}>
      <div className="modal-dialog-card product-form-modal" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          disabled={loading}
          aria-label="Close product form"
        >
          ✕
        </button>

        <div className="auth-header">
          <div className="mascot-badge"><PipMascot pose="artist" size={82} /></div>
          <h2 className="auth-title">{product ? 'Edit Product' : 'Add a Handmade Product'}</h2>
          <p className="auth-subtitle">Share something lovely with the Craftly community.</p>
        </div>

        {errorMessage && <div className="alert-box alert-error">{errorMessage}</div>}

        <form onSubmit={handleSubmit}>
          <div className="product-image-picker">
            <div className="product-form-preview-area">
              {previewUrl ? (
                <img src={previewUrl} alt="Product preview" className="product-form-preview" />
              ) : (
                <PipMascot pose="camera" size={72} />
              )}
            </div>
            <div className="product-image-controls">
              <label className="nav-btn nav-btn-ghost product-image-label">
                {previewUrl ? 'Change image' : 'Choose product image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  hidden
                />
              </label>
              <span className="product-form-hint">JPG, PNG, or WEBP · max 5 MB</span>
            </div>
          </div>

          <div className="form-group">
            <label className="input-label" htmlFor="product-name">Product name</label>
            <input
              id="product-name"
              name="name"
              className="craft-input"
              value={formData.name}
              onChange={handleChange}
              maxLength={150}
              required
            />
          </div>

          <div className="form-group">
            <label className="input-label" htmlFor="product-description">Description</label>
            <textarea
              id="product-description"
              name="description"
              className="craft-textarea"
              value={formData.description}
              onChange={handleChange}
              rows={4}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="input-label" htmlFor="product-price">Price (₹)</label>
              <input
                id="product-price"
                name="price"
                type="number"
                className="craft-input"
                min="0.01"
                step="0.01"
                value={formData.price}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="input-label" htmlFor="product-category">Category</label>
              <select
                id="product-category"
                name="category"
                className="craft-input product-select"
                value={formData.category}
                onChange={handleChange}
              >
                {categories.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <label className="product-availability">
            <input
              type="checkbox"
              name="is_available"
              checked={formData.is_available}
              onChange={handleChange}
            />
            Available in the marketplace
          </label>

          <div className="product-form-actions">
            <button type="button" className="nav-btn nav-btn-ghost" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? 'Saving...' : product ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}

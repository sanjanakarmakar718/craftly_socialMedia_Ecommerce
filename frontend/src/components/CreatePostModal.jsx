import React, { useEffect, useState, useRef } from 'react';
import PipMascot from '../assets/PipMascot';
import ModalOverlay from './ModalOverlay';
import { createPost } from '../services/api';

const categories = [
  ['ART', 'Art'],
  ['HOME_DECOR', 'Home Decor'],
  ['JEWELRY', 'Jewelry'],
  ['CLOTHING', 'Clothing'],
  ['ACCESSORIES', 'Accessories'],
  ['TOYS', 'Toys'],
  ['OTHER', 'Other'],
];

/**
 * CreatePostModal Component
 * Allows artists to upload a creation image with a caption.
 * Includes image preview, frontend file validation, and loading state.
 *
 * Props:
 * - onClose: Close the modal
 * - onPostCreated: Callback after successful post creation (receives new post data)
 */
export default function CreatePostModal({ onClose, onPostCreated }) {
  const [caption, setCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [forSale, setForSale] = useState(false);
  const [productDetails, setProductDetails] = useState({
    name: '',
    description: '',
    price: '',
    category: 'ART',
  });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const fileInputRef = useRef(null);
  const previewObjectUrl = useRef(null);

  useEffect(() => () => {
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
  }, []);

  // Handle image file selection with frontend validation
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setErrorMessage('Please choose a valid image file (JPG, PNG, or WEBP).');
      return;
    }

    // Validate file size (5 MB max, matching backend)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setErrorMessage('Image is too large! Maximum size is 5 MB.');
      return;
    }

    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    previewObjectUrl.current = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(previewObjectUrl.current);
    setErrorMessage('');
  };

  // Remove selected image
  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    previewObjectUrl.current = null;
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Submit the new post
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!selectedFile) {
      setErrorMessage('Please select an image of your creation to share!');
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append('image', selectedFile);
    if (caption.trim()) formData.append('caption', caption.trim());
    formData.append('for_sale', String(forSale));
    if (forSale) {
      formData.append('product_name', productDetails.name.trim());
      formData.append('product_description', productDetails.description.trim());
      formData.append('product_price', productDetails.price);
      formData.append('product_category', productDetails.category);
    }

    const result = await createPost(formData);
    setLoading(false);

    if (result.ok && result.data.success) {
      setSuccessMessage('Your creation is now live on Craftly!');
      setTimeout(() => {
        onPostCreated && onPostCreated(result.data.post);
        onClose();
      }, 1200);
    } else {
      setErrorMessage(result.data?.message || 'Could not publish your post. Please try again.');
    }
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="modal-dialog-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '560px' }}>
        {/* Close Button */}
        <button className="modal-close-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>

        {/* Header */}
        <div className="auth-header" style={{ marginBottom: '14px' }}>
          <div className="mascot-badge">
            {successMessage ? (
              <PipMascot pose="happy" size={90} />
            ) : (
              <PipMascot pose="camera" size={90} />
            )}
          </div>
          <h2 className="auth-title" style={{ fontSize: '22px' }}>
            Share Your Creation 🎨
          </h2>
          <p className="auth-subtitle">
            Upload a photo of your handmade craft and tell its story!
          </p>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="alert-box alert-success">
            <span>✨</span>
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="alert-box alert-error">
            <span>🧶</span>
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Image Upload Area */}
          {!previewUrl ? (
            <div
              className="photo-uploader-box"
              onClick={() => fileInputRef.current?.click()}
              style={{ padding: '32px 20px', marginBottom: '18px' }}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/jpeg,image/png,image/jpg,image/webp"
                style={{ display: 'none' }}
              />
              <PipMascot pose="camera" size={80} />
              <div style={{
                fontFamily: 'var(--font-heading)',
                fontWeight: '700',
                fontSize: '16px',
                color: '#3D3A45',
                marginTop: '10px'
              }}>
                Click to upload your creation
              </div>
              <div style={{ fontSize: '12.5px', color: '#7A7585', marginTop: '4px' }}>
                JPG, PNG, or WEBP (Max 5 MB)
              </div>
            </div>
          ) : (
            <div className="create-post-preview">
              <img src={previewUrl} alt="Creation preview" className="create-post-preview-img" />
              <button
                type="button"
                className="create-post-remove-btn"
                onClick={handleRemoveImage}
                title="Remove image"
              >
                ✕
              </button>
            </div>
          )}

          <fieldset className="post-sale-options">
            <legend className="input-label">Is this creation for sale?</legend>
            <label>
              <input
                type="radio"
                name="post-sale-option"
                checked={!forSale}
                onChange={() => setForSale(false)}
              />
              Just sharing
            </label>
            <label>
              <input
                type="radio"
                name="post-sale-option"
                checked={forSale}
                onChange={() => setForSale(true)}
              />
              For sale
            </label>
          </fieldset>

          {forSale && (
            <div className="post-product-fields">
              <div className="form-group">
                <label className="input-label" htmlFor="post-product-name">Product name</label>
                <input
                  id="post-product-name"
                  className="craft-input"
                  value={productDetails.name}
                  onChange={(event) => setProductDetails((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))}
                  maxLength={150}
                  required
                />
              </div>
              <div className="form-group">
                <label className="input-label" htmlFor="post-product-description">Product description</label>
                <textarea
                  id="post-product-description"
                  className="craft-textarea"
                  value={productDetails.description}
                  onChange={(event) => setProductDetails((previous) => ({
                    ...previous,
                    description: event.target.value,
                  }))}
                  rows={2}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="input-label" htmlFor="post-product-price">Price (₹)</label>
                  <input
                    id="post-product-price"
                    type="number"
                    className="craft-input"
                    min="0.01"
                    step="0.01"
                    value={productDetails.price}
                    onChange={(event) => setProductDetails((previous) => ({
                      ...previous,
                      price: event.target.value,
                    }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="input-label" htmlFor="post-product-category">Category</label>
                  <select
                    id="post-product-category"
                    className="craft-input"
                    value={productDetails.category}
                    onChange={(event) => setProductDetails((previous) => ({
                      ...previous,
                      category: event.target.value,
                    }))}
                  >
                    {categories.map(([value, label]) => (
                      <option value={value} key={value}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="post-product-image-hint">
                The creation photo above will also be used as the product image.
              </p>
            </div>
          )}

          {/* Caption Textarea */}
          <div className="form-group">
            <label className="input-label" htmlFor="post_caption">
              Caption / Story (Optional)
            </label>
            <textarea
              id="post_caption"
              className="craft-textarea"
              placeholder="Tell the community about this creation... What inspired it? What materials did you use?"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={2200}
              style={{ minHeight: '80px' }}
            />
            <div style={{ textAlign: 'right', fontSize: '11px', color: '#A5A0B0', marginTop: '4px' }}>
              {caption.length} / 2200
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
            <button
              type="button"
              className="nav-btn nav-btn-ghost"
              style={{ flex: 1, padding: '12px', justifyContent: 'center' }}
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-submit"
              style={{ flex: 2, marginTop: 0 }}
              disabled={loading || !selectedFile || !!successMessage}
            >
              {loading ? (
                <>
                  <div className="spinner"></div>
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <span>Publish Creation</span>
                  <span>✨</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}

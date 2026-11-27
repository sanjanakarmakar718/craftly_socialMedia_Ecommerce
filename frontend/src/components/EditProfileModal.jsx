import React, { useState, useRef } from 'react';
import PipMascot from '../assets/PipMascot';
import LocationField from './LocationField';
import ModalOverlay from './ModalOverlay';
import { updateProfile, uploadProfilePicture, deleteProfilePicture } from '../services/api';

/**
 * EditProfileModal Component
 * Allows authenticated user to edit:
 * - Full name
 * - Bio
 * - Location
 * - Profile picture (with preview, max 2MB check, JPG/PNG validation)
 * 
 * Protected fields (username, email, role) are shown as read-only.
 */
export default function EditProfileModal({ user, onClose, onProfileUpdated }) {
  const [formData, setFormData] = useState({
    full_name: user?.full_name || '',
    bio: user?.bio || '',
    location: user?.location || '',
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(user?.profile_picture_url || null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const fileInputRef = useRef(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Frontend validation: file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setErrorMessage('Please choose a valid image file (JPG, JPEG, or PNG).');
      return;
    }

    // Frontend validation: file size (2 MB max)
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      setErrorMessage('Image is too large! Maximum image size is 2 MB.');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setErrorMessage('');
  };

  const handleRemovePhoto = async () => {
    setLoading(true);
    setErrorMessage('');
    const result = await deleteProfilePicture();
    setLoading(false);

    if (result.ok && result.data.success) {
      setSelectedFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSuccessMessage('Profile picture removed! Mascot avatar restored.');
      onProfileUpdated(result.data.user);
    } else {
      setErrorMessage(result.data?.message || 'Could not remove profile picture.');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    let updatedUser = user;

    // 1. If a new image was chosen, upload it first
    if (selectedFile) {
      const picResult = await uploadProfilePicture(selectedFile);
      if (!picResult.ok || !picResult.data.success) {
        setLoading(false);
        setErrorMessage(picResult.data?.message || 'Failed to upload image.');
        return;
      }
      updatedUser = picResult.data.user;
    }

    // 2. Update text fields (full_name, bio, location)
    const textResult = await updateProfile(formData);
    setLoading(false);

    if (textResult.ok && textResult.data.success) {
      updatedUser = textResult.data.user;
      setSuccessMessage('Yay! Your profile details have been saved!');
      setTimeout(() => {
        onProfileUpdated(updatedUser);
        onClose();
      }, 1200);
    } else {
      setErrorMessage(textResult.data?.message || 'Could not save profile changes.');
    }
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="modal-dialog-card" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button className="modal-close-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>

        {/* Header */}
        <div className="auth-header" style={{ marginBottom: '18px' }}>
          <div className="mascot-badge">
            {successMessage ? (
              <PipMascot pose="happy" size={100} />
            ) : errorMessage ? (
              <PipMascot pose="confused" size={100} />
            ) : (
              <PipMascot pose="camera" size={100} />
            )}
          </div>
          <h2 className="auth-title" style={{ fontSize: '24px' }}>
            Edit Your Craftly Profile 🌸
          </h2>
          <p className="auth-subtitle">
            Update your creator story, artisan location, and profile picture.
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

        {/* Profile Picture Uploader Area */}
        <div className="photo-uploader-box" onClick={() => fileInputRef.current?.click()}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/jpeg,image/png,image/jpg,image/webp"
            style={{ display: 'none' }}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
            <div
              style={{
                width: '74px',
                height: '74px',
                borderRadius: '50%',
                overflow: 'hidden',
                border: '3px solid #D8B4F8',
                background: '#FFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Avatar Preview"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <PipMascot pose="frame" size={64} />
              )}
            </div>

            <div style={{ textAlign: 'left' }}>
              <div style={{ fontFamily: 'var(--font-heading)', fontWeight: '700', fontSize: '15px', color: '#3D3A45' }}>
                {previewUrl ? 'Change Profile Picture' : 'Upload Profile Picture'}
              </div>
              <div style={{ fontSize: '12px', color: '#7A7585', marginTop: '2px' }}>
                JPG or PNG (Maximum size: 2 MB)
              </div>
              <span
                className="nav-btn nav-btn-ghost"
                style={{ padding: '4px 12px', fontSize: '12px', marginTop: '6px', display: 'inline-block' }}
              >
                Browse device 📁
              </span>
            </div>
          </div>
        </div>

        {/* Button to remove picture if one exists */}
        {(previewUrl || user?.profile_picture_url) && (
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <button
              type="button"
              onClick={handleRemovePhoto}
              disabled={loading}
              style={{
                background: 'none',
                border: 'none',
                color: '#D90429',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Remove photo & restore default mascot avatar
            </button>
          </div>
        )}

        <form onSubmit={handleSave}>
          {/* Read-Only Account Identifiers */}
          <div className="form-row" style={{ opacity: 0.85, marginBottom: '14px' }}>
            <div className="form-group" style={{ marginBottom: '8px' }}>
              <label className="input-label">Username</label>
              <input
                type="text"
                className="craft-input"
                value={`@${user?.username || ''}`}
                disabled
                style={{ background: '#F8F6F2', cursor: 'not-allowed' }}
              />
              <div className="readonly-field-hint">🔒 Unique username cannot be changed</div>
            </div>

            <div className="form-group" style={{ marginBottom: '8px' }}>
              <label className="input-label">Role</label>
              <input
                type="text"
                className="craft-input"
                value={user?.role_display || (user?.role === 'ARTIST' ? 'Artist' : 'Customer')}
                disabled
                style={{ background: '#F8F6F2', cursor: 'not-allowed' }}
              />
              <div className="readonly-field-hint">🔒 Account role is permanent</div>
            </div>
          </div>

          {/* Full Name */}
          <div className="form-group">
            <label className="input-label" htmlFor="edit_full_name">
              Full Name / Artisan Display Name
            </label>
            <input
              id="edit_full_name"
              name="full_name"
              type="text"
              className="craft-input"
              placeholder="e.g. Luna Lovecraft"
              value={formData.full_name}
              onChange={handleInputChange}
            />
          </div>

          {/* Location */}
          <LocationField
            id="edit-location"
            value={formData.location}
            onChange={(location) => setFormData((previous) => ({
              ...previous,
              location,
            }))}
          />

          {/* Bio */}
          <div className="form-group">
            <label className="input-label" htmlFor="edit_bio">
              Bio / Creator Story
            </label>
            <textarea
              id="edit_bio"
              name="bio"
              className="craft-textarea"
              placeholder={
                user?.role === 'ARTIST'
                  ? 'Tell the community about your handmade craft, techniques, and inspiration...'
                  : 'Tell artisans what handmade items you love collecting...'
              }
              value={formData.bio}
              onChange={handleInputChange}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '12px', marginTop: '14px' }}>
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
              disabled={loading || !!successMessage}
            >
              {loading ? (
                <>
                  <div className="spinner"></div>
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <span>Save Profile</span>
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

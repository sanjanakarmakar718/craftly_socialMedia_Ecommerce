import React, { useState } from 'react';
import PipMascot from '../assets/PipMascot';
import LocationField from '../components/LocationField';
import { registerUser } from '../services/api';

export default function RegisterPage({ onNavigateToLogin, onRegisterSuccess }) {
  const [formData, setFormData] = useState({
    full_name: '',
    username: '',
    email: '',
    location: '',
    password: '',
    confirm_password: '',
    role: 'ARTIST', // Default to Artist
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error on edit
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }));
    }
    setErrorMessage('');
  };

  const handleRoleSelect = (role) => {
    setFormData((prev) => ({
      ...prev,
      role,
    }));
  };

  // Frontend validation
  const validateForm = () => {
    const errors = {};
    if (!formData.full_name.trim()) {
      errors.full_name = 'Please provide your full name.';
    }
    if (!formData.username.trim()) {
      errors.username = 'Please choose a username.';
    } else if (formData.username.length < 3) {
      errors.username = 'Username must be at least 3 characters.';
    }
    if (!formData.email.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Please enter a valid email format (e.g. name@example.com).';
    }
    if (!formData.password) {
      errors.password = 'Please create a password.';
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    if (formData.password !== formData.confirm_password) {
      errors.confirm_password = "Your passwords don't match!";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    const result = await registerUser(formData);
    setLoading(false);

    if (result.ok && result.data.success) {
      setSuccessMessage('Yay! Your account has been created!');
      setTimeout(() => {
        onRegisterSuccess(result.data.user);
      }, 1600);
    } else {
      const msg = result.data?.message || 'Registration failed. Please check your details.';
      setErrorMessage(msg);
      if (result.data?.errors) {
        const backendErrors = {};
        for (const [key, val] of Object.entries(result.data.errors)) {
          backendErrors[key] = Array.isArray(val) ? val[0] : val;
        }
        setFieldErrors(backendErrors);
      }
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-container wide">
        <div className="auth-card">
          {/* Mascot Header */}
          <div className="auth-header">
            <div className="mascot-badge">
              {successMessage ? (
                <PipMascot pose="happy" size={135} />
              ) : errorMessage ? (
                <PipMascot pose="confused" size={135} />
              ) : (
                <PipMascot pose="welcome" size={135} />
              )}
            </div>
            <h1 className="auth-title">Join the Craftly Family! 🎨</h1>
            <p className="auth-subtitle">
              Where independent artisans and handmade craft lovers connect.
            </p>
          </div>

          {/* Success Notification */}
          {successMessage && (
            <div className="alert-box alert-success">
              <span>🎉</span>
              <span>{successMessage} Redirecting to login...</span>
            </div>
          )}

          {/* Error Notification */}
          {errorMessage && (
            <div className="alert-box alert-error">
              <span>🌸</span>
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Account Role Selection */}
            <div className="role-selection-group">
              <label className="role-label">Choose Your Creative Role:</label>
              <div className="role-cards-grid">
                {/* Artist Option */}
                <div
                  className={`role-card-option ${formData.role === 'ARTIST' ? 'selected artist' : ''}`}
                  onClick={() => handleRoleSelect('ARTIST')}
                >
                  {formData.role === 'ARTIST' && <div className="role-check-pill">✓</div>}
                  <PipMascot pose="artist" size={70} />
                  <div className="role-card-title">I am an Artist / Artisan</div>
                  <div className="role-card-desc">
                    I want to showcase handmade creations, build an audience & sell crafts.
                  </div>
                </div>

                {/* Customer Option */}
                <div
                  className={`role-card-option ${formData.role === 'CUSTOMER' ? 'selected customer' : ''}`}
                  onClick={() => handleRoleSelect('CUSTOMER')}
                >
                  {formData.role === 'CUSTOMER' && <div className="role-check-pill">✓</div>}
                  <PipMascot pose="customer" size={70} />
                  <div className="role-card-title">I am a Craft Lover / Customer</div>
                  <div className="role-card-desc">
                    I want to discover talented artists and support independent creators.
                  </div>
                </div>
              </div>
            </div>

            {/* Form Fields: Full Name & Username */}
            <div className="form-row">
              <div className="form-group">
                <label className="input-label" htmlFor="full_name">Full Name</label>
                <div className="input-wrapper">
                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    className={`craft-input ${fieldErrors.full_name ? 'input-error' : ''}`}
                    placeholder="e.g. Luna Lovecraft"
                    value={formData.full_name}
                    onChange={handleChange}
                  />
                </div>
                {fieldErrors.full_name && (
                  <div className="field-error-hint">{fieldErrors.full_name}</div>
                )}
              </div>

              <div className="form-group">
                <label className="input-label" htmlFor="username">Username</label>
                <div className="input-wrapper">
                  <input
                    id="username"
                    name="username"
                    type="text"
                    className={`craft-input ${fieldErrors.username ? 'input-error' : ''}`}
                    placeholder="e.g. luna_ceramics"
                    value={formData.username}
                    onChange={handleChange}
                  />
                </div>
                {fieldErrors.username && (
                  <div className="field-error-hint">{fieldErrors.username}</div>
                )}
              </div>
            </div>

            {/* Email Address */}
            <div className="form-group">
              <label className="input-label" htmlFor="email">Email Address</label>
              <div className="input-wrapper">
                <input
                  id="email"
                  name="email"
                  type="email"
                  className={`craft-input ${fieldErrors.email ? 'input-error' : ''}`}
                  placeholder="e.g. luna@craftly.art"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
              {fieldErrors.email && (
                <div className="field-error-hint">{fieldErrors.email}</div>
              )}
            </div>

            <LocationField
              id="register-location"
              value={formData.location}
              onChange={(location) => setFormData((previous) => ({
                ...previous,
                location,
              }))}
            />

            {/* Password & Confirm Password */}
            <div className="form-row">
              <div className="form-group">
                <label className="input-label" htmlFor="password">Password</label>
                <div className="input-wrapper">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`craft-input password-input ${fieldErrors.password ? 'input-error' : ''}`}
                    placeholder="At least 6 characters"
                    value={formData.password}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {fieldErrors.password && (
                  <div className="field-error-hint">{fieldErrors.password}</div>
                )}
              </div>

              <div className="form-group">
                <label className="input-label" htmlFor="confirm_password">Confirm Password</label>
                <div className="input-wrapper">
                  <input
                    id="confirm_password"
                    name="confirm_password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    className={`craft-input password-input ${fieldErrors.confirm_password ? 'input-error' : ''}`}
                    placeholder="Repeat password"
                    value={formData.confirm_password}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showConfirmPassword}
                  >
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {fieldErrors.confirm_password && (
                  <div className="field-error-hint">{fieldErrors.confirm_password}</div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-submit"
              disabled={loading || !!successMessage}
            >
              {loading ? (
                <>
                  <div className="spinner"></div>
                  <span>Creating your account...</span>
                </>
              ) : (
                <>
                  <span>Create My Craftly Account</span>
                  <span>✨</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Link to Login */}
          <div className="auth-footer">
            Already have an account?
            <span className="auth-footer-link" onClick={onNavigateToLogin}>
              Log in here
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

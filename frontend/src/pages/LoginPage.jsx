import React, { useState } from 'react';
import PipMascot from '../assets/PipMascot';
import { loginUser, authStorage } from '../services/api';

export default function LoginPage({ onNavigateToRegister, onLoginSuccess }) {
  const [formData, setFormData] = useState({
    username_or_email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!formData.username_or_email.trim() || !formData.password) {
      setErrorMessage('Please enter both your username/email and password.');
      return;
    }

    setLoading(true);
    const result = await loginUser(formData);
    setLoading(false);

    if (result.ok && result.data.success) {
      // Store token and user
      authStorage.saveAuth(result.data.token, result.data.user);
      setSuccessMessage(`Welcome back, ${result.data.user.full_name || result.data.user.username}!`);
      setTimeout(() => {
        onLoginSuccess(result.data.user);
      }, 1000);
    } else {
      const msg = result.data?.message || "Pip couldn't recognize those login details. Try again!";
      setErrorMessage(msg);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-container">
        <div className="auth-card">
          {/* Mascot Header */}
          <div className="auth-header">
            <div className="mascot-badge">
              {errorMessage ? (
                <PipMascot pose="confused" size={135} />
              ) : successMessage ? (
                <PipMascot pose="happy" size={135} />
              ) : (
                <PipMascot pose="sitting" size={135} />
              )}
            </div>
            <h1 className="auth-title">Welcome Back, Crafter! 🌸</h1>
            <p className="auth-subtitle">
              Pip is glad to see you again. Log in to your creative haven!
            </p>
          </div>

          {/* Success Notification */}
          {successMessage && (
            <div className="alert-box alert-success">
              <span>✨</span>
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error Notification */}
          {errorMessage && (
            <div className="alert-box alert-error">
              <span>🧶</span>
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Username or Email */}
            <div className="form-group">
              <label className="input-label" htmlFor="username_or_email">
                Username or Email
              </label>
              <div className="input-wrapper">
                <input
                  id="username_or_email"
                  name="username_or_email"
                  type="text"
                  className="craft-input"
                  placeholder="Enter your username or email"
                  value={formData.username_or_email}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="input-label" htmlFor="login_password">
                Password
              </label>
              <div className="input-wrapper">
                <input
                  id="login_password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="craft-input password-input"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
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
            </div>

            {/* Login Submit Button */}
            <button
              type="submit"
              className="btn-submit"
              disabled={loading || !!successMessage}
            >
              {loading ? (
                <>
                  <div className="spinner"></div>
                  <span>Signing in with Pip...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Craftly</span>
                  <span>✨</span>
                </>
              )}
            </button>
          </form>

          {/* Registration Footer Link */}
          <div className="auth-footer">
            New to Craftly?
            <span className="auth-footer-link" onClick={onNavigateToRegister}>
              Join our community here
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import PipMascot from '../assets/PipMascot';

export default function DashboardPlaceholder({ user, onLogout }) {
  const isArtist = user?.role === 'ARTIST';

  return (
    <div className="auth-page-wrapper">
      <div className="auth-container wide">
        <div className="dashboard-card">
          {/* Role-specific Mascot Greeting */}
          <div className="mascot-badge">
            <PipMascot pose={isArtist ? 'artist' : 'customer'} size={150} />
          </div>

          {/* Role Badge */}
          <div>
            <span className={`role-badge-pill ${isArtist ? 'role-badge-artist' : 'role-badge-customer'}`}>
              {isArtist ? '🎨 Certified Artisan & Creator' : '🛍️ Craft Enthusiast & Customer'}
            </span>
          </div>

          <h1 className="auth-title" style={{ fontSize: '30px' }}>
            Hello, {user?.full_name || user?.username}! ✨
          </h1>
          <p className="auth-subtitle" style={{ fontSize: '16px', marginTop: '6px' }}>
            {isArtist
              ? 'Welcome to your Artisan Creative Studio. Your account is verified in PostgreSQL!'
              : 'Welcome to your Customer Corner. Ready to discover beautiful handmade crafts!'}
          </p>

          {/* User Account Details Card */}
          <div
            style={{
              background: '#FFF9F2',
              borderRadius: '16px',
              border: '2px dashed #F0D5C0',
              padding: '20px',
              margin: '28px 0',
              textAlign: 'left',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#8C7A70', textTransform: 'uppercase' }}>
                Username
              </div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: '#3D3A45' }}>
                @{user?.username}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#8C7A70', textTransform: 'uppercase' }}>
                Email Address
              </div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: '#3D3A45' }}>
                {user?.email}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#8C7A70', textTransform: 'uppercase' }}>
                Account Role
              </div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: '#3D3A45' }}>
                {user?.role_display || (isArtist ? 'Artist' : 'Customer')}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#8C7A70', textTransform: 'uppercase' }}>
                Database
              </div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: '#2E7D32' }}>
                ● PostgreSQL (craftly_db)
              </div>
            </div>
          </div>

          {/* Roadmap note */}
          <div
            style={{
              background: '#F0F9FF',
              border: '1.5px solid #BAE6FD',
              borderRadius: '12px',
              padding: '14px 18px',
              fontSize: '13.5px',
              color: '#0369A1',
              marginBottom: '28px',
              lineHeight: '1.5',
            }}
          >
            <strong>Craftly Social:</strong> Share creations, follow artisans, explore posts, and save favorites from the social pages.
          </div>

          {/* Logout Action */}
          <button
            type="button"
            className="nav-btn nav-btn-ghost"
            style={{ padding: '12px 32px', fontSize: '15px', margin: '0 auto' }}
            onClick={onLogout}
          >
            Log Out from Craftly 👋
          </button>
        </div>
      </div>
    </div>
  );
}

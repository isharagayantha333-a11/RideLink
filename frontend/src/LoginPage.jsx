import React, { useState } from 'react';
import './login-page.css';

export default function LoginPage({ onLogin, onRegister, error = '' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [registerMode, setRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('PASSENGER');

  const submit = async e => {
    e.preventDefault();
    setLoading(true);

    try {
      if (registerMode) await onRegister({ name, email, phone, password, role });
      else await onLogin({ email, password });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">

      {/* ANIMATED BACKGROUND */}
      <div className="auth-background">
        <div className="auth-grid" />
        <div className="auth-orb orb-one" />
        <div className="auth-orb orb-two" />
        <div className="auth-orb orb-three" />
      </div>

      {/* LEFT SIDE */}
      <div className="auth-visual">

        <div className="auth-brand">
          <div className="auth-logo">R</div>
          <div>
            <span>RideLink</span>
            <small>SMART MOBILITY PLATFORM</small>
          </div>
        </div>

        <div className="auth-message">

          <span className="auth-tag">
            SMART MOBILITY PLATFORM
          </span>

          <h1>
            Your journey.<br />
            <span>Our technology.</span>
          </h1>

          <p>
            A smarter way to manage rides, drivers,
            vehicles and payments — all in one platform.
          </p>

          <div className="auth-features">

            <div className="auth-feature">
              <span>↗</span>
              <div>
                <b>Smart Ride Management</b>
                <small>Manage journeys efficiently</small>
              </div>
            </div>

            <div className="auth-feature">
              <span>♙</span>
              <div>
                <b>Driver & Fleet Operations</b>
                <small>Keep your mobility network connected</small>
              </div>
            </div>

            <div className="auth-feature">
              <span>＄</span>
              <div>
                <b>Payment Monitoring</b>
                <small>Track transactions in one place</small>
              </div>
            </div>

          </div>
        </div>

        {/* CITY */}
        <div className="auth-city">
          <div className="auth-building building-one" />
          <div className="auth-building building-two" />
          <div className="auth-building building-three" />
          <div className="auth-building building-four" />
          <div className="auth-building building-five" />
        </div>

        {/* ROAD AND VEHICLES */}
        <div className="auth-road">

          <div className="auth-road-lines" />

          <div className="auth-car">🚗</div>
          <div className="auth-bike">🏍️</div>

        </div>

        <div className="auth-footer">
          © 2026 RideLink · Mobility Operations Platform
        </div>

      </div>

      {/* RIGHT SIDE */}
      <div className="auth-form-area">

        <div className="auth-form-card">

          <div className="auth-mobile-brand">
            <div className="auth-logo">R</div>
            <span>RideLink</span>
          </div>

          <div className="auth-card-top">
            <div className="auth-card-icon">✦</div>
            <span className="auth-tag">WELCOME BACK</span>
          </div>

          <h2>
            {registerMode ? 'Create your' : 'Sign in to'} <span>RideLink.</span>
          </h2>

          <p className="auth-subtitle">
            {registerMode ? 'Register as a passenger, driver or vehicle owner.' : 'Enter your account details to continue.'}
          </p>

          {error && (
            <div className="auth-error">
              ⚠ {error}
            </div>
          )}

          <form onSubmit={submit}>
            {registerMode && <>
              <label className="auth-field"><span>Full name</span><div className="auth-input-wrap"><input value={name} onChange={e=>setName(e.target.value)} required placeholder="Your full name" /></div></label>
              <label className="auth-field"><span>Phone</span><div className="auth-input-wrap"><input value={phone} onChange={e=>setPhone(e.target.value)} required placeholder="07XXXXXXXX" /></div></label>
              <label className="auth-field"><span>Account type</span><div className="auth-input-wrap"><select value={role} onChange={e=>setRole(e.target.value)}><option value="PASSENGER">Passenger</option><option value="DRIVER">Driver</option><option value="VEHICLE_OWNER">Vehicle Owner</option></select></div></label>
            </>}

            <label className="auth-field">
              <span>Email address</span>

              <div className="auth-input-wrap">
                <span className="input-icon">✉</span>

                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
            </label>

            <label className="auth-field">
              <span>Password</span>

              <div className="auth-input-wrap">
                <span className="input-icon">♙</span>

                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <div className="auth-options">
              <label>
                <input type="checkbox" />
                Remember me
              </label>

              <span className="auth-secure-label">
                Secure login
              </span>
            </div>

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="auth-spinner" />
                  {registerMode ? 'Creating account...' : 'Signing in...'}
                </>
              ) : (
                <>
                  {registerMode ? 'Create account' : 'Sign in'} <span>→</span>
                </>
              )}
            </button>

          </form>

          <button type="button" className="auth-mode-toggle" onClick={() => setRegisterMode(v => !v)}>{registerMode ? 'Already registered? Sign in' : 'New to RideLink? Create an account'}</button>

          <div className="auth-security">
            <span>🔒</span>
            <p>
              Secure authentication powered by
              <b> RideLink Account Service</b>
            </p>
          </div>

          <div className="auth-bottom-line" />

        </div>

      </div>

    </div>
  );
}
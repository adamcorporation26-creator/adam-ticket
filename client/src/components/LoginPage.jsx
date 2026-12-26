import React, { useState, useEffect, useRef } from 'react';

function AdamLogo({ size = 48 }) {
  return (
    <img
      src="/adam-logo.svg?v=2"
      alt="ADAM Ticket"
      width={size}
      height={size}
      decoding="async"
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        display: 'block',
        borderRadius: Math.round(size * 0.21),
      }}
    />
  );
}

function SpotlightCanvas({ radius = 240, brightness = 0.11, color = '245,245,245' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(min-width: 1024px) and (pointer: fine) and (hover: hover)')
        : null;
    if (!mq || !mq.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }

    function draw(x, y) {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (x < -100 || y < -100) return;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
      grad.addColorStop(0, `rgba(${color},${brightness})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    }

    function onMove(e) {
      draw(e.clientX, e.clientY);
    }

    function onLeave() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [radius, brightness, color]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="xa-spotlight-canvas"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 90,
      }}
    />
  );
}

function SignInIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  );
}

function EyeOnIcon() {
  return (
    <svg className="aa-eye-on" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg className="aa-eye-off" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M10.6 10.6A3.2 3.2 0 0 0 12 15.2a3.2 3.2 0 0 0 3.2-3.2 3.2 3.2 0 0 0-.4-1.55"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M6.7 6.8C4.2 8.3 2.5 10.6 2 12c0 0 3.5 7 10 7 2.1 0 3.9-.6 5.4-1.5M17.3 14.8c1.4-1 2.5-2.3 3.7-2.8 0 0-3.5-7-10-7-.9 0-1.8.1-2.6.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BootLoader({ visible }) {
  if (!visible) return null;
  return (
    <div className="aa-boot-loader" aria-live="assertive" aria-busy="true" aria-label="Signing in">
      <svg
        className="aa-msg-loading"
        width="40"
        height="40"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="4" cy="12" r="2" fill="currentColor">
          <animate
            id="aa_msg_a"
            begin="0;aa_msg_c.end+0.25s"
            attributeName="cy"
            calcMode="spline"
            dur="0.6s"
            values="12;6;12"
            keySplines=".33,.66,.66,1;.33,0,.66,.33"
          />
        </circle>
        <circle cx="12" cy="12" r="2" fill="currentColor">
          <animate
            begin="aa_msg_a.begin+0.1s"
            attributeName="cy"
            calcMode="spline"
            dur="0.6s"
            values="12;6;12"
            keySplines=".33,.66,.66,1;.33,0,.66,.33"
          />
        </circle>
        <circle cx="20" cy="12" r="2" fill="currentColor">
          <animate
            id="aa_msg_c"
            begin="aa_msg_a.begin+0.2s"
            attributeName="cy"
            calcMode="spline"
            dur="0.6s"
            values="12;6;12"
            keySplines=".33,.66,.66,1;.33,0,.66,.33"
          />
        </circle>
      </svg>
    </div>
  );
}

export default function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.removeItem('adam_admin_auth');
        localStorage.removeItem('adam_admin_user');
        localStorage.removeItem('adam_admin_token');
        sessionStorage.removeItem('adam_admin_auth');
        sessionStorage.removeItem('adam_admin_user');
        sessionStorage.removeItem('adam_admin_token');

        const store = rememberMe ? localStorage : sessionStorage;
        store.setItem('adam_admin_auth', 'authenticated');
        store.setItem('adam_admin_user', data.user || username.trim());
        if (data.token) {
          store.setItem('adam_admin_token', data.token);
        }
        onLoginSuccess();
      } else {
        setError(data.message || 'Invalid username or password.');
      }
    } catch {
      setError('Failed to connect to server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="aa-login-root">
      <div className="aa-grid-bg" aria-hidden="true" />
      <SpotlightCanvas />

      <div className="aa-login-stage">
        <div className="aa-login-stack">
          <div className="aa-login-brand">
            <span className="aa-login-brand__logo">
              <AdamLogo size={48} />
            </span>
            <h2 className="aa-login-brand__name">ADAM Ticket</h2>
            <p className="aa-login-brand__tag">Secure licensing platform</p>
          </div>

          <div className="aa-shad-card">
            <div className="aa-shad-card__header">
              <h1 className="aa-shad-card__title">
                <SignInIcon />
                Sign in
              </h1>
              <p className="aa-shad-card__desc">
                Use your username and password to continue.
              </p>
            </div>

            <div className="aa-shad-card__content">
              <form onSubmit={handleSubmit} id="aa-login-form" autoComplete="on">
                <div className="aa-field-group">
                  {error && (
                    <div className="aa-error" role="alert">
                      {error}
                    </div>
                  )}

                  <div className="aa-field">
                    <label className="aa-field__label" htmlFor="username">
                      Username
                    </label>
                    <input
                      type="text"
                      id="username"
                      name="username"
                      placeholder="Enter username"
                      autoComplete="username"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck="false"
                      className="aa-shad-input"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                    />
                  </div>

                  <div className="aa-field">
                    <label className="aa-field__label" htmlFor="password">
                      Password
                    </label>
                    <div className="aa-pass-wrap">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        id="password"
                        name="password"
                        placeholder="Password"
                        autoComplete="current-password"
                        className="aa-shad-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className={`aa-pass-toggle ${showPassword ? 'is-shown' : ''}`}
                        id="aa-pass-toggle"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        <EyeOnIcon />
                        <EyeOffIcon />
                      </button>
                    </div>
                  </div>

                  <div className="aa-remember">
                    <input
                      type="checkbox"
                      id="remember"
                      name="remember"
                      value="1"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <label htmlFor="remember">Remember me</label>
                  </div>

                  <button
                    name="login"
                    type="submit"
                    className="aa-shad-btn"
                    disabled={isLoading}
                  >
                    Sign in
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      <BootLoader visible={isLoading} />

      <style>{`
        .aa-login-root {
          --aa-login-bg: #000000;
          --aa-login-width: 26rem;
          --aa-card-bg: hsl(0 0% 6%);
          --aa-card-border: hsl(0 0% 14.9%);
          --aa-card-fg: hsl(0 0% 98%);
          --aa-muted: hsl(0 0% 63.9%);
          --aa-input-bg: hsl(0 0% 6%);
          --aa-input-border: hsl(0 0% 14.9%);
          --aa-ring: hsl(0 0% 83.1%);
          --aa-primary: hsl(0 0% 98%);
          --aa-primary-fg: hsl(0 0% 9%);
          position: relative;
          min-height: 100vh;
          min-height: 100dvh;
          background: var(--aa-login-bg);
          color: var(--aa-card-fg);
          font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
        }

        .aa-grid-bg {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          overflow: hidden;
          width: 100%;
          height: 100%;
          background: #000000;
          background-image: radial-gradient(circle, rgba(255, 255, 255, 0.2) 1.5px, transparent 1.5px);
          background-size: 30px 30px;
          background-position: 0 0;
          transform: translateZ(0);
          backface-visibility: hidden;
          isolation: isolate;
          contain: layout paint style;
        }

        .aa-login-stage {
          position: relative;
          z-index: 10;
          box-sizing: border-box;
          width: 100%;
          min-height: 100vh;
          min-height: 100dvh;
          min-height: 100svh;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow-x: hidden;
          overflow-y: auto;
          padding:
            max(1.25rem, env(safe-area-inset-top, 0px))
            max(1.25rem, env(safe-area-inset-right, 0px))
            max(1.25rem, env(safe-area-inset-bottom, 0px))
            max(1.25rem, env(safe-area-inset-left, 0px));
        }

        .aa-login-stack {
          position: relative;
          width: min(100%, var(--aa-login-width));
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1.35rem;
          animation: aa-login-in 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @keyframes aa-login-in {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .aa-login-brand {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.625rem;
          width: 100%;
          text-align: center;
        }

        .aa-login-brand__logo {
          width: 3rem;
          height: 3rem;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 0.625rem;
          background: #000000;
          overflow: hidden;
        }

        .aa-login-brand__name {
          margin: 0;
          font-family: "Syne", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
          font-size: 1.55rem;
          font-weight: 700;
          letter-spacing: -0.04em;
          line-height: 1.1;
          color: hsl(0 0% 98%);
        }

        .aa-login-brand__tag {
          margin: 0;
          font-size: 0.68rem;
          font-weight: 500;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: hsl(0 0% 52%);
        }

        .aa-shad-card {
          width: 100%;
          border-radius: 0.625rem;
          border: 1px solid var(--aa-card-border);
          background: hsl(0 0% 5% / 0.92);
          color: var(--aa-card-fg);
          box-shadow:
            0 0 0 1px hsl(0 0% 100% / 0.04),
            0 20px 50px hsl(0 0% 0% / 0.45);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }

        .aa-shad-card__header {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          padding: 1.75rem 1.75rem 0;
        }

        .aa-shad-card__title {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin: 0;
          font-size: 1.625rem;
          font-weight: 600;
          line-height: 1;
          letter-spacing: -0.025em;
          color: var(--aa-card-fg);
        }

        .aa-shad-card__title svg {
          width: 1rem;
          height: 1rem;
          color: var(--aa-muted);
          flex-shrink: 0;
        }

        .aa-shad-card__desc {
          margin: 0;
          font-size: 0.875rem;
          line-height: 1.25rem;
          color: var(--aa-muted);
        }

        .aa-shad-card__content {
          padding: 1.35rem 1.75rem 1.75rem;
        }

        .aa-field-group {
          display: flex;
          flex-direction: column;
          gap: 1.125rem;
        }

        .aa-error {
          padding: 0.625rem 0.75rem;
          border-radius: 0.375rem;
          border: 1px solid hsl(0 84.2% 60.2% / 0.4);
          background: hsl(0 84.2% 60.2% / 0.1);
          color: hsl(0 90% 80%);
          font-size: 0.84rem;
          line-height: 1.4;
        }

        .aa-field {
          display: flex;
          flex-direction: column;
          gap: 0.375rem;
        }

        .aa-field__label {
          font-size: 0.875rem;
          font-weight: 500;
          line-height: 1;
          color: var(--aa-card-fg);
        }

        .aa-shad-input {
          display: flex;
          width: 100%;
          height: 2.75rem;
          box-sizing: border-box;
          border-radius: 0.375rem;
          border: 1px solid var(--aa-input-border);
          background: var(--aa-input-bg);
          padding: 0.625rem 0.875rem;
          font-size: 0.9375rem;
          line-height: 1.25rem;
          color: var(--aa-card-fg);
          outline: none;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .aa-shad-input::placeholder { color: var(--aa-muted); }
        .aa-shad-input:hover { border-color: hsl(0 0% 22%); }
        .aa-shad-input:focus {
          border-color: var(--aa-ring);
          box-shadow: 0 0 0 2px hsl(0 0% 98% / 0.12);
        }

        .aa-pass-wrap { position: relative; }
        .aa-pass-wrap .aa-shad-input { padding-right: 2.5rem; }

        .aa-pass-toggle {
          position: absolute;
          top: 50%;
          right: 0.5rem;
          transform: translateY(-50%);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 1.75rem;
          height: 1.75rem;
          padding: 0;
          border: 0;
          border-radius: 0.25rem;
          background: transparent;
          color: var(--aa-muted);
          cursor: pointer;
        }
        .aa-pass-toggle:hover { color: var(--aa-card-fg); background: hsl(0 0% 14.9%); }
        .aa-pass-toggle svg { width: 1rem; height: 1rem; }
        .aa-pass-toggle .aa-eye-off { display: none; }
        .aa-pass-toggle.is-shown .aa-eye-on { display: none; }
        .aa-pass-toggle.is-shown .aa-eye-off { display: block; }

        .aa-remember {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          user-select: none;
        }
        .aa-remember input {
          width: 1rem;
          height: 1rem;
          margin: 0;
          accent-color: var(--aa-card-fg);
          cursor: pointer;
        }
        .aa-remember label { font-size: 0.875rem; color: var(--aa-muted); cursor: pointer; }

        .aa-shad-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 2.5rem;
          padding: 0 1rem;
          border: 0;
          border-radius: 0.375rem;
          background: var(--aa-primary);
          color: var(--aa-primary-fg);
          font-size: 0.9375rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;
        }
        .aa-shad-btn:hover:not(:disabled) {
          background: hsl(0 0% 92%);
          transform: translateY(-1px);
          box-shadow: 0 8px 24px hsl(0 0% 0% / 0.35);
        }
        .aa-shad-btn:disabled { opacity: 0.7; cursor: not-allowed; }

        .aa-boot-loader {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.55);
          pointer-events: all;
        }
        .aa-msg-loading { width: 2.75rem; height: 2.75rem; color: #fff; }

        @media (max-width: 420px) {
          .aa-login-root { --aa-login-width: min(22rem, 100%); }
        }
      `}</style>
    </div>
  );
}

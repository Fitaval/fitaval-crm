import { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import AuthShell, { PasswordField } from './AuthShell';
import { login, homePath } from './session';
import {
  usePwaInstall,
  getManualInstallHint,
} from '../shared/pwa/usePwaInstall';

function safeReturnTo(role) {
  const raw = new URLSearchParams(window.location.search).get('returnTo');
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return null;
  const adminPath = raw === '/admin' || raw.startsWith('/admin/');
  return (role === 'admin') === adminPath ? raw : null;
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [portalSelection, setPortalSelection] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const { isInstalled, isIOS, promptInstall } = usePwaInstall();
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [manualHint, setManualHint] = useState('');

  const handleCloseInstallModal = () => {
    setInstallModalOpen(false);
    setManualHint('');
  };

  useEffect(() => {
    if (!installModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleCloseInstallModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [installModalOpen]);

  const handleInstallClick = async () => {
    const res = await promptInstall();
    if (res.outcome === 'accepted') {
      handleCloseInstallModal();
    } else if (res.outcome === 'manual') {
      setManualHint(getManualInstallHint(isIOS));
    }
  };

  const performLogin = async (explicitRealm = '') => {
    setLoading(true);
    setNeedsVerification(false);
    setPortalSelection(false);
    const res = await login(email, password, { realm: explicitRealm });
    if (!res.ok) {
      setLoading(false);
      if (res.needsVerification) {
        setNeedsVerification(true);
        setUnverifiedEmail(res.email || email);
      }
      if (res.portalSelectionRequired) {
        setPortalSelection(true);
      }
      return setError(res.error);
    }
    window.location.assign(safeReturnTo(res.role) || homePath(res.role));
  };

  const submit = async (e) => {
    e.preventDefault();
    await performLogin();
  };

  return (
    <AuthShell
      title="Welcome back"
      sub="Sign in to continue. We'll take you to the right place."
      footer={<>New gym owner? <a href="/register">Create an account</a> · <a href="/forgot-password">Forgot password?</a></>}
      afterCard={
        !isInstalled && (
          <button
            type="button"
            className="pt-install-trigger"
            onClick={() => setInstallModalOpen(true)}
          >
            <Download size={15} aria-hidden="true" />
            <span>Download Fitaval Web App</span>
          </button>
        )
      }
    >
      <form onSubmit={submit} noValidate>
        <label htmlFor="pt-email">Email</label>
        <input id="pt-email" type="email" autoComplete="username" placeholder="you@gym.com" value={email}
          onChange={(e) => { setEmail(e.target.value); setError(''); setPortalSelection(false); }} />

        <PasswordField id="pt-pass" label="Password" autoComplete="current-password" value={password}
          onChange={(e) => { setPassword(e.target.value); setError(''); setPortalSelection(false); }} />

        {error && <p className="pt-error" role="alert">{error}</p>}
        {portalSelection && (
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
            <button
              className="pt-submit"
              type="button"
              disabled={loading}
              onClick={() => performLogin('crm')}
            >
              Open Gym CRM
            </button>
            <button
              className="pt-submit"
              type="button"
              disabled={loading}
              onClick={() => performLogin('admin')}
            >
              Open Admin Panel
            </button>
          </div>
        )}
        {needsVerification && (
          <p className="pt-foot" style={{ marginTop: '0.75rem' }}>
            <a
              href="/register"
              onClick={() => {
                sessionStorage.setItem('fitaval_pending_signup', JSON.stringify({ email: unverifiedEmail }));
              }}
            >
              Verify your 6-digit confirmation code &rarr;
            </a>
          </p>
        )}
        <button className="pt-submit" type="submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
      {!isInstalled && installModalOpen && (
        <div
          className="pt-install-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseInstallModal();
          }}
        >
          <div
            className="pt-install-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Install Fitaval Web App"
          >
            <div className="pt-install-row">
              <img src="/fitaval-logo-light.png" alt="Fitaval" className="pt-install-icon pt-install-icon-light" />
              <img src="/fitaval-logo-dark.png" alt="Fitaval" className="pt-install-icon pt-install-icon-dark" />
              <div className="pt-install-copy">
                <p className="pt-install-title">Install Fitaval Web App</p>
                <p className="pt-install-desc">Get faster access directly from your home screen or desktop.</p>
              </div>
              <button
                type="button"
                className="pt-install-close"
                onClick={handleCloseInstallModal}
                aria-label="Close install popup"
                title="Close"
              >
                &times;
              </button>
            </div>
            {manualHint && <p className="pt-install-hint">{manualHint}</p>}
            <div className="pt-install-actions">
              <button type="button" className="pt-install-later" onClick={handleCloseInstallModal}>
                Not now
              </button>
              <button type="button" className="pt-install-btn" onClick={handleInstallClick}>
                Download App
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthShell>
  );
}

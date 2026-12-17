import { useState, useEffect } from 'react';
import './portal.css';

function handleEnterNav(e) {
  if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
  const target = e.target;
  if (!target || !(target instanceof HTMLElement)) return;
  if (target.tagName !== 'INPUT') return;

  const form = target.closest('form');
  if (!form) return;

  const selector = 'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([disabled]), button[type="submit"]:not([disabled])';
  const elements = Array.from(form.querySelectorAll(selector)).filter(
    (el) => el.offsetWidth > 0 || el.offsetHeight > 0 || el.getClientRects().length > 0
  );

  const idx = elements.indexOf(target);
  if (idx !== -1 && idx < elements.length - 1) {
    const next = elements[idx + 1];
    if (next.getAttribute('type') === 'submit' || next.tagName === 'BUTTON') {
      return; // allow form submission on the last input
    }
    e.preventDefault();
    next.focus();
    if (typeof next.select === 'function' && next.type !== 'date') {
      next.select();
    }
  }
}

// Shared look for every sign-in page (login, create account, forgot / reset password).
export default function AuthShell({ title, sub, children, footer, afterCard }) {
  // Public pages (before sign-in) are dark only.
  const isDark = true;

  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = 'dark';
  }, []);

  const handleLinkClick = (e) => {
    const anchor = e.target.closest('a[href^="/"]');
    if (anchor && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && anchor.target !== '_blank') {
      const href = anchor.getAttribute('href');
      if (
        href &&
        (href.startsWith('/login') ||
          href.startsWith('/register') ||
          href.startsWith('/forgot-password') ||
          href.startsWith('/reset-password'))
      ) {
        e.preventDefault();
        window.history.pushState(null, '', href);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    }
  };

  return (
    <div className={`pt-root${isDark ? ' pt-dark' : ''}`} onClick={handleLinkClick} onKeyDown={handleEnterNav}>
      <aside className="pt-brand">
        <div className="pt-logo">
          <a href="/" aria-label="Fitaval home"><img src="/fitaval-full-logo.png" alt="Fitaval" /></a>
        </div>
        <p className="pt-tag">sign-in for gym owners.</p>
        <ul className="pt-points">
          <li><b>Gym owners</b> open the CRM: members, plans, finance, staff.</li>
        </ul>
      </aside>

      <main className="pt-main">
        <a className="pt-home" href="/">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>
          Back to home
        </a>
        <div className="pt-card">
          <h2>{title}</h2>
          <p className="pt-sub">{sub}</p>
          {children}
          {footer && <p className="pt-foot">{footer}</p>}
        </div>
        {afterCard}
      </main>
    </div>
  );
}

export function PasswordField({ id, label, value, onChange, placeholder = 'Your password', autoComplete }) {
  return <PasswordInner {...{ id, label, value, onChange, placeholder, autoComplete }} />;
}

function PasswordInner({ id, label, value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="pt-pass">
        <input id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete} placeholder={placeholder} value={value} onChange={onChange} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
    </>
  );
}

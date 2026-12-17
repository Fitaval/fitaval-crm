import { useState, useEffect, useRef } from 'react';
import {
  Users, QrCode, CalendarClock, Wallet, IndianRupee, UserCog, BadgeCheck, BarChart3,
  Check, ArrowRight, Smartphone, FileSpreadsheet, ShieldCheck, Menu, X, Plus,
} from 'lucide-react';
import { CRM_PLANS, BILLING_CYCLES, YEARLY_MULTIPLIER } from '../crm/data/subscription';
import './landing.css';

// Scroll-reveal helper: spread onto any element, optional stagger index.
const rv = (i = 0) => ({ 'data-reveal': '', style: { '--d': `${i * 80}ms` } });

// Number that counts up once on mount (respects reduced motion).
function CountUp({ to, prefix = '', suffix = '', decimals = 0, duration = 1500, delay = 350 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setV(to); return; }
    let raf; let t0;
    const tick = (t) => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / duration);
      setV(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    const id = setTimeout(() => { raf = requestAnimationFrame(tick); }, delay);
    return () => { clearTimeout(id); cancelAnimationFrame(raf); };
  }, [to, duration, delay]);
  return <>{prefix}{v.toFixed(decimals)}{suffix}</>;
}

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const NAV = [
  ['Features', '#features'],
  ['How it works', '#how'],
  ['Pricing', '#pricing'],
  ['FAQ', '#faq'],
];

const FEATURES = [
  { icon: Users, title: 'Member management', text: 'One searchable registry with Active, Expired and Frozen status, membership assignment, renewals and one-click Excel export.' },
  { icon: QrCode, title: 'QR check-in', text: 'Every member gets a digital QR pass. Scan it at the front desk or turnstile and attendance is logged instantly.' },
  { icon: CalendarClock, title: 'Membership plans', text: 'Build Monthly, Quarterly, Annual or VIP plans with your own pricing, duration and facility access. Toggle them on or off anytime.' },
  { icon: IndianRupee, title: 'Finance ledger', text: 'Track income and expenses by category (memberships, personal training, rent, utilities) with monthly charts and Excel reports.' },
  { icon: UserCog, title: 'Trainers & staff', text: 'Trainer profiles, specialties, weekly schedules and daily staff attendance, all in one place.' },
  { icon: Wallet, title: 'Wallet & settlements', text: 'Online payments from members land in your Fitaval Wallet and settle to your bank account.' },
  { icon: BadgeCheck, title: 'Verified gym profile', text: 'Publish your gym profile, location and operating hours, and earn the Verified tick that builds member trust.' },
  { icon: BarChart3, title: 'Live dashboard', text: 'Active members, expiring memberships, today\'s footfall and revenue trend, visible the moment you sign in.' },
];

const STEPS = [
  { n: '01', title: 'Create your account', text: 'Register your gym and verify your email with a 6-digit code. It takes a couple of minutes.' },
  { n: '02', title: 'Set up your gym', text: 'Add membership plans, trainers, operating hours and your gym profile.' },
  { n: '03', title: 'Run it every day', text: 'Add members, scan check-ins, track the money and keep renewals on schedule.' },
];

const HIGHLIGHTS = [
  [Smartphone, 'Installable on your phone'],
  [QrCode, 'QR check-in built in'],
  [FileSpreadsheet, 'Excel export'],
  [ShieldCheck, 'Secure token-based sign-in'],
];

const FAQ = [
  ['Who is Fitaval for?', 'Gym owners, club managers and front-desk teams who want members, plans, staff and money in one place, instead of notebooks and spreadsheets.'],
  ['Do I need to install anything?', 'No. Fitaval runs in the browser, and you can add it to your phone or desktop home screen as a web app with the "Download Fitaval Web App" button on the sign-in page.'],
  ['How do members check in?', 'Each member has a digital QR card. Scan it with the camera scanner in the CRM and the check-in is validated and recorded.'],
  ['Can I export my data?', 'Yes. Member lists and finance records export to Excel, so your accountant always has what they need.'],
  ['How does online payment settlement work?', 'Payments collected through Fitaval are credited to your Fitaval Wallet. From there you can request settlement to your bank account.'],
  ['What happens if I outgrow my plan?', 'Each plan shows its member and staff limits, and you can upgrade to a bigger plan as your gym grows.'],
];

function Logo() {
  return (
    <a className="lp-logo" href="/" aria-label="Fitaval home">
      <img src="/fitaval-full-logo.png" alt="Fitaval" width="140" height="48" />
    </a>
  );
}

function DashboardMock() {
  let FEED_I = 0;
  const bars = [38, 52, 44, 68, 58, 82, 74];
  return (
    <div className="lp-mock" aria-hidden="true">
      <div className="lp-mock-bar">
        <i /><i /><i />
        <span>fitaval · Dashboard</span>
      </div>
      <div className="lp-mock-body">
        <div className="lp-kpis">
          {[['Active members', 482, '', '', 0], ['Expiring soon', 37, '', '', 0], ['Today\'s footfall', 156, '', '', 0], ['Monthly revenue', 4.8, '₹', 'L', 1]].map(([k, v, pre, suf, d], i) => (
            <div className="lp-kpi" style={{ '--i': i }} key={k}><small>{k}</small><b><CountUp to={v} prefix={pre} suffix={suf} decimals={d} /></b></div>
          ))}
        </div>
        <div className="lp-mock-grid">
          <div className="lp-chart">
            <small>Revenue · last 7 days</small>
            <div className="lp-bars">
              {bars.map((h, i) => <span key={i} style={{ height: `${h}%`, '--i': i }} />)}
            </div>
          </div>
          <div className="lp-feed">
            <small>Today</small>
            {[['Rahul S.', 'Check-in'], ['Priya M.', 'Renewed · Quarterly'], ['Arjun K.', 'Check-in']].map(([a, b]) => (
              <div className="lp-feed-row" style={{ '--i': FEED_I++ }} key={a}>
                <span className="lp-dot" />
                <div><b>{a}</b><em>{b}</em></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Landing({ scrollTo }) {
  const isDark = true; // public site is dark only
  const [cycle, setCycle] = useState('monthly');
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = 'dark';
  }, []);

  useEffect(() => {
    document.title = 'Fitaval — Gym management software for modern fitness clubs';
    const prev = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'smooth';
    return () => { document.documentElement.style.scrollBehavior = prev; };
  }, []);

  useEffect(() => {
    if (!scrollTo) return;
    const t = setTimeout(() => document.getElementById(scrollTo)?.scrollIntoView(), 60);
    return () => clearTimeout(t);
  }, [scrollTo]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Reveal sections as they scroll into view.
  useEffect(() => {
    const els = rootRef.current?.querySelectorAll('[data-reveal]') || [];
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Keep navigation inside the single-page portal (no full reload) for auth links.
  const onClick = (e) => {
    const a = e.target.closest('a[href^="/"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute('href');
    if (href.startsWith('/login') || href.startsWith('/register')) {
      e.preventDefault();
      window.history.pushState(null, '', href);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo(0, 0);
    }
  };

  const yearly = cycle === 'yearly';

  return (
    <div ref={rootRef} className={`lp-root${isDark ? ' lp-dark' : ''}`} onClick={onClick}>
      <header className={`lp-nav${scrolled ? ' scrolled' : ''}`}>
        <div className="lp-wrap lp-nav-in">
          <Logo />
          <nav className={`lp-links${menu ? ' open' : ''}`} aria-label="Primary">
            {NAV.map(([l, h]) => <a key={h} href={h} onClick={() => setMenu(false)}>{l}</a>)}
            <a className="lp-m-only" href="/login">Sign in</a>
          </nav>
          <div className="lp-actions">
            <a className="lp-btn lp-btn-ghost lp-d-only" href="/login">Sign in</a>
            <a className="lp-btn lp-btn-primary" href="/register">Get started</a>
            <button type="button" className="lp-icon lp-burger" onClick={() => setMenu((m) => !m)} aria-label="Menu" aria-expanded={menu}>
              {menu ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="lp-hero">
          <div className="lp-wrap lp-hero-in">
            <div className="lp-hero-copy">
              <span className="lp-pill"><i /> Built for gym owners in India</span>
              <h1>Run your gym.<br /><span>Not spreadsheets.</span></h1>
              <p>
                Fitaval is the all-in-one CRM for fitness clubs: members, memberships, QR check-ins,
                trainers, finance and payouts, in one fast app that works on your phone and your desk.
              </p>
              <div className="lp-cta">
                <a className="lp-btn lp-btn-primary lp-btn-lg" href="/register">Create your account <ArrowRight size={17} /></a>
                <a className="lp-btn lp-btn-outline lp-btn-lg" href="#pricing">View pricing</a>
              </div>
              <ul className="lp-ticks">
                <li><Check size={15} /> Set up in minutes</li>
                <li><Check size={15} /> Works on any device</li>
                <li><Check size={15} /> Priced in ₹</li>
              </ul>
            </div>
            <DashboardMock />
          </div>
        </section>

        {/* Highlights */}
        <section className="lp-strip" aria-label="Highlights">
          <div className="lp-wrap lp-strip-in" {...rv(0)}>
            {HIGHLIGHTS.map(([Icon, t]) => (
              <div key={t}><Icon size={18} /> {t}</div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="lp-section">
          <div className="lp-wrap">
            <div className="lp-head" {...rv(0)}>
              <span className="lp-kicker">Features</span>
              <h2>Everything your gym needs, nothing it doesn't</h2>
              <p>From the front desk to the finance desk, Fitaval replaces the notebooks, WhatsApp groups and spreadsheets.</p>
            </div>
            <div className="lp-grid">
              {FEATURES.map(({ icon: Icon, title, text }, i) => (
                <article className="lp-card" key={title} {...rv(i % 4)}>
                  <div className="lp-ico"><Icon size={20} /></div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="lp-section lp-alt">
          <div className="lp-wrap">
            <div className="lp-head" {...rv(0)}>
              <span className="lp-kicker">How it works</span>
              <h2>Up and running in three steps</h2>
            </div>
            <div className="lp-steps">
              {STEPS.map((s, i) => (
                <div className="lp-step" key={s.n} {...rv(i)}>
                  <span>{s.n}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="lp-section">
          <div className="lp-wrap">
            <div className="lp-head" {...rv(0)}>
              <span className="lp-kicker">Pricing</span>
              <h2>Simple plans that grow with your gym</h2>
              <p>Pick the plan that fits your member count. Upgrade whenever you outgrow it.</p>
              <div className="lp-toggle" role="group" aria-label="Billing cycle">
                {BILLING_CYCLES.map((c) => (
                  <button key={c.id} type="button" className={cycle === c.id ? 'on' : ''} onClick={() => setCycle(c.id)} aria-pressed={cycle === c.id}>
                    {c.label}{c.note && <em>{c.note}</em>}
                  </button>
                ))}
              </div>
            </div>
            <div className="lp-plans">
              {CRM_PLANS.map((p, i) => {
                const price = yearly ? p.monthly_price * YEARLY_MULTIPLIER : p.monthly_price;
                return (
                  <article className={`lp-plan${p.popular ? ' pop' : ''}`} key={p.id} {...rv(i)}>
                    {p.popular && <span className="lp-badge">Most popular</span>}
                    <h3>{p.name}</h3>
                    <p className="lp-plan-tag">{p.tagline}</p>
                    <div className="lp-price">
                      <b key={price}>{inr(price)}</b><span>/{yearly ? 'year' : 'month'}</span>
                    </div>
                    <p className="lp-plan-sub">
                      {yearly ? `${inr(Math.round(price / 12))}/month, billed yearly` : 'Billed monthly'}
                    </p>
                    <a className={`lp-btn lp-btn-lg ${p.popular ? 'lp-btn-primary' : 'lp-btn-outline'}`} href="/register">Get started</a>
                    <ul>
                      {p.features.map((f) => <li key={f}><Check size={15} /> {f}</li>)}
                    </ul>
                  </article>
                );
              })}
            </div>
            <p className="lp-note">Prices are in Indian Rupees. Payment by UPI, card or net banking.</p>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="lp-section lp-alt">
          <div className="lp-wrap lp-faq-wrap">
            <div className="lp-head" {...rv(0)}>
              <span className="lp-kicker">FAQ</span>
              <h2>Questions, answered</h2>
            </div>
            <div className="lp-faq">
              {FAQ.map(([q, a], i) => (
                <details key={q} {...rv(i % 3)}>
                  <summary>{q}<Plus size={18} /></summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="lp-final">
          <div className="lp-wrap" {...rv(0)}>
            <h2>Ready to run a smarter gym?</h2>
            <p>Create your Fitaval account and bring members, money and staff into one place today.</p>
            <div className="lp-cta lp-cta-c">
              <a className="lp-btn lp-btn-white lp-btn-lg" href="/register">Create your account <ArrowRight size={17} /></a>
              <a className="lp-btn lp-btn-line lp-btn-lg" href="/login">Sign in</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap lp-foot-in" {...rv(0)}>
          <div>
            <Logo />
            <p>Gym management software for modern fitness clubs.</p>
          </div>
          <div>
            <h4>Product</h4>
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </div>
          <div>
            <h4>Account</h4>
            <a href="/login">Sign in</a>
            <a href="/register">Create account</a>
            <a href="/forgot-password">Forgot password</a>
          </div>
          <div>
            <h4>Contact</h4>
            <a href="mailto:support@fitaval.com">support@fitaval.com</a>
          </div>
        </div>
        <div className="lp-wrap lp-copy">© {new Date().getFullYear()} Fitaval. All rights reserved.</div>
      </footer>
    </div>
  );
}

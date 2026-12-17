import { useEffect } from 'react';
import {
  ArrowRight, LogIn, Dumbbell, Laptop, Smartphone, Users, CalendarCheck, Layers, Wallet,
  Mail, Phone, Bell, Menu, LayoutDashboard, IdCard, UserCog, BarChart3,
} from 'lucide-react';
import './landing.css';

const SUPPORT_EMAIL = 'support@fitaval.com';
const SUPPORT_PHONE = '+91 98765 43210'; // TODO: replace with the real support number

const CAPABILITIES = [
  [Users, 'Member Management', 'Manage gym members and their membership information.'],
  [CalendarCheck, 'Attendance Tracking', 'Monitor daily gym attendance and check-ins.'],
  [Layers, 'Membership Management', 'Manage membership plans, renewals, and subscriptions.'],
  [Wallet, 'Financial Management', 'Track payments, transactions, and gym revenue.'],
];
const SIDE = [
  [LayoutDashboard, 'Dashboard'], [Users, 'Members'], [IdCard, 'Memberships'], [CalendarCheck, 'Attendance'],
  [UserCog, 'Staff'], [Wallet, 'Finance'], [BarChart3, 'Reports'],
];
const KPIS = [
  ['Total Members', '482', '+12% this month'], ['Active Plans', '37', '+8% this month'],
  ["Today's Check-ins", '158', '+5% today'], ['Revenue', '₹74,800', '+10% this month'],
];
const BARS = [['Jan', 30], ['Feb', 40], ['Mar', 62], ['Apr', 52], ['May', 74], ['Jun', 92]];

const Logo = () => (
  <a className="lp-logo" href="/" aria-label="Fitaval home">
    <img src="/fitaval-full-logo.png" alt="Fitaval" />
  </a>
);

const Actions = () => (
  <div className="lp-cta">
    <a className="lp-btn lp-outline" href="/login"><LogIn size={17} /> Sign In</a>
    <a className="lp-btn lp-solid" href="/register">Get Started <ArrowRight size={17} /></a>
  </div>
);

function Devices() {
  return (
    <div className="lp-devices">
      <figure>
        <div className="lp-laptop" aria-hidden="true">
          <div className="lp-screen">
            <aside>
              <img src="/fitaval-full-logo.png" alt="" />
              {SIDE.map(([Icon, label], i) => (
                <span key={label} className={i ? '' : 'on'}><Icon size={11} />{label}</span>
              ))}
            </aside>
            <div className="lp-main">
              <div className="lp-top">
                <div><b>Dashboard</b><small>Welcome back, Core Fitness</small></div>
                <Bell size={13} />
              </div>
              <div className="lp-kpis">
                {KPIS.map(([k, v, d]) => <div className="lp-box" key={k}><small>{k}</small><b>{v}</b><em>{d}</em></div>)}
              </div>
              <div className="lp-row">
                <div className="lp-box">
                  <small>Member Growth</small>
                  <div className="lp-bars">{BARS.map(([m, h]) => <span key={m}><i style={{ height: `${h}%` }} />{m}</span>)}</div>
                </div>
                <div className="lp-box lp-quick">
                  <small>Quick Actions</small>
                  {['Add Member', 'Record Check-in', 'Create Plan', 'View Reports'].map((a) => <span key={a}>{a}</span>)}
                </div>
              </div>
            </div>
          </div>
        </div>
        <figcaption><Laptop size={15} /> Desktop Experience</figcaption>
      </figure>
      <figure>
        <div className="lp-phone" aria-hidden="true">
          <div className="lp-top"><img src="/fitaval-full-logo.png" alt="" /><Menu size={14} /></div>
          <b>Dashboard</b>
          {[KPIS[0], KPIS[2], KPIS[3]].map(([k, v]) => <div className="lp-box" key={k}><small>{k}</small><b>{v}</b></div>)}
          <div className="lp-tabs"><span className="on">Home</span><span>Members</span><span>Plans</span><span>More</span></div>
        </div>
        <figcaption><Smartphone size={15} /> Mobile Experience</figcaption>
      </figure>
    </div>
  );
}

export default function Landing() {
  useEffect(() => {
    document.title = 'Fitaval — Manage your gym in one place';
    document.documentElement.classList.add('dark'); // public site is dark only
    document.documentElement.style.colorScheme = 'dark';
  }, []);

  // Keep navigation inside the single-page portal (no full reload) for auth links.
  const onClick = (e) => {
    const a = e.target.closest('a[href="/login"], a[href="/register"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.history.pushState(null, '', a.getAttribute('href'));
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo(0, 0);
  };

  return (
    <div className="lp-root" onClick={onClick}>
      <main>
        <section className="lp-hero">
          <img className="lp-photo" src="/assets/images/landing-gym.jpg" alt="" />
          <header className="lp-wrap lp-nav">
            <Logo />
            <div>
              <a className="lp-btn lp-outline" href="/login">Sign In <LogIn size={16} /></a>
              <a className="lp-btn lp-solid" href="/register">Get Started</a>
            </div>
          </header>
          <div className="lp-wrap lp-hero-copy">
            <span className="lp-pill"><Dumbbell size={16} /> BUILT FOR GYM OWNERS &amp; FITNESS PARTNERS</span>
            <h1>Manage Your Gym.<span>Everything in One Place.</span></h1>
            <p>Meet Fitaval, your all-in-one gym management platform. Manage members, memberships, attendance, staff, payments, and daily gym operations through one simple dashboard.</p>
            <Actions />
          </div>
        </section>

        <section className="lp-wrap lp-section">
          <span className="lp-kicker">DASHBOARD PREVIEW</span>
          <h2>Your Gym. Your Operations. One Dashboard.</h2>
          <p>Everything you need to manage your gym, accessible from anywhere.</p>
          <Devices />
        </section>

        <section className="lp-wrap lp-section">
          <span className="lp-kicker">KEY CAPABILITIES</span>
          <h2>Built for Gym Operations</h2>
          <div className="lp-grid">
            {CAPABILITIES.map(([Icon, title, text]) => (
              <article key={title}><Icon size={30} /><h3>{title}</h3><p>{text}</p></article>
            ))}
          </div>
        </section>

        <section className="lp-wrap lp-final">
          <h2>Your Gym Management Starts Here.</h2>
          <p>Already onboarded with Fitaval? Access your gym dashboard and manage your operations from one place.</p>
          <Actions />
          <small>Not onboarded yet? <a href={`mailto:${SUPPORT_EMAIL}`}>Connect with our onboarding team.</a></small>
        </section>
      </main>

      <footer className="lp-wrap lp-foot">
        <Logo />
        <p>A modern gym management platform for gym owners and fitness partners.</p>
        <a href={`mailto:${SUPPORT_EMAIL}`}><Mail size={16} /> {SUPPORT_EMAIL}</a>
        <a href={`tel:${SUPPORT_PHONE.replace(/\s/g, '')}`}><Phone size={16} /> {SUPPORT_PHONE}</a>
        {/* TODO: point these at the real policy pages */}
        <a href="#privacy">Privacy Policy</a>
        <a href="#terms">Terms &amp; Conditions</a>
        <div>© {new Date().getFullYear()} Fitaval. All rights reserved.</div>
      </footer>
    </div>
  );
}

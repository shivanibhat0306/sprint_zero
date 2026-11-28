// Public marketing page at "/". Every visual is CSS or unicode, no images.
import { Link } from 'react-router-dom';

const features = [
  {
    icon: '◧',
    title: 'Give every dollar a job',
    body: 'Split the money you actually have across envelopes like Rent, Groceries, and Vacation before you spend it.',
  },
  {
    icon: '↯',
    title: 'Record spending in seconds',
    body: 'Add a payee, a category, and an amount. Your budget updates instantly, no refresh, no spreadsheet.',
  },
  {
    icon: '↻',
    title: 'Leftovers roll forward',
    body: 'Unspent money stays in its envelope next month, and overspending shows up in red so you can cover it.',
  },
];

const steps = [
  'Add an account with its current balance. It lands in To Budget.',
  'Record a transaction against a budget category as you spend.',
  'Watch that month update: budgeted, spent, and available for every category.',
];

const mockRows = [
  ['Rent', '$1,400.00', '$0.00', '$1,400.00'],
  ['Groceries', '$400.00', '$86.40', '$313.60'],
  ['Dining out', '$150.00', '$192.10', '-$42.10'],
  ['Vacation', '$200.00', '$0.00', '$650.00'],
];

const logos = ['Northwind', 'Acme', 'Globex', 'Initech', 'Hooli'];

const footer = {
  Product: ['Budget', 'Accounts', 'Changelog'],
  Company: ['About', 'Careers', 'Contact'],
  Resources: ['Guide to envelope budgeting', 'Help center', 'Privacy'],
};

function HeroMockup() {
  return (
    <div className="mock" aria-hidden="true">
      <div className="mock-bar">
        <span className="mock-dot" /><span className="mock-dot" /><span className="mock-dot" />
        <span className="mock-title">November 2026</span>
        <span className="mock-tobudget">To Budget <b>$1,700.00</b></span>
      </div>
      <div className="mock-grid mock-head">
        <span>Category</span><span>Budgeted</span><span>Spent</span><span>Available</span>
      </div>
      {mockRows.map(([name, b, s, a]) => (
        <div className="mock-grid" key={name}>
          <span>{name}</span><span>{b}</span><span>{s}</span>
          <span className={a.startsWith('-') ? 'negative' : 'positive'}>{a}</span>
        </div>
      ))}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="landing">
      <header className="l-nav">
        <div className="l-inner l-nav-inner">
          <Link to="/" className="wordmark">Mini Actual</Link>
          <nav className="l-nav-links">
            <a href="#features" className="hide-sm">Features</a>
            <a href="#pricing" className="hide-sm">Pricing</a>
            <Link to="/login" data-testid="nav-login">Log in</Link>
            <Link to="/signup" className="btn btn-primary" data-testid="nav-signup">Get started</Link>
          </nav>
        </div>
      </header>

      <section className="l-section l-hero">
        <div className="l-inner l-hero-inner">
          <div>
            <h1 className="l-headline">Know exactly what you can spend, every month.</h1>
            <p className="l-sub">
              Mini Actual is envelope budgeting made simple: put the money you have into categories,
              record what you spend, and always see what is left.
            </p>
            <div className="l-cta-row">
              <Link to="/signup" className="btn btn-primary btn-lg" data-testid="hero-cta-signup">
                Get started — it's free
              </Link>
              <Link to="/login" className="l-text-link" data-testid="hero-login">Log in</Link>
            </div>
          </div>
          <HeroMockup />
        </div>
      </section>

      <section id="features" className="l-section l-alt">
        <div className="l-inner">
          <h2 className="l-h2">Budgeting that sticks</h2>
          <div className="l-features">
            {features.map((f) => (
              <div className="l-feature" key={f.title}>
                <div className="l-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="l-section">
        <div className="l-inner">
          <h2 className="l-h2">How it works</h2>
          <ol className="l-steps">
            {steps.map((s, i) => (
              <li key={s}>
                <span className="l-step-num">{i + 1}</span>
                <p>{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="l-logos">
        <div className="l-inner">
          <p className="l-logos-label">Trusted by teams at</p>
          <div className="l-logo-row">
            {logos.map((l) => <span key={l}>{l}</span>)}
          </div>
        </div>
      </section>

      <section id="pricing" className="l-section l-final">
        <div className="l-inner l-center">
          <h2 className="l-headline l-final-headline">Ready to ship?</h2>
          <p className="l-sub">Free while in beta. Sign up and have your first budget in under three minutes.</p>
          <Link to="/signup" className="btn btn-primary btn-lg" data-testid="footer-cta-signup">Get started</Link>
        </div>
      </section>

      <footer className="l-footer">
        <div className="l-inner">
          <div className="l-footer-cols">
            {Object.entries(footer).map(([heading, links]) => (
              <div key={heading}>
                <h4>{heading}</h4>
                {links.map((l) => <a key={l} href="#">{l}</a>)}
              </div>
            ))}
          </div>
          <p className="l-copy">© {new Date().getFullYear()} Mini Actual. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

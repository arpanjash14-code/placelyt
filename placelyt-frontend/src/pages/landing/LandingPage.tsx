import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { useTheme } from '../../context/useTheme'
import './LandingPage.css'

const pillars = [
  {
    icon: ShieldCheck,
    tone: 'blue',
    title: 'Deterministic Eligibility',
    description:
      'CGPA, degree, branch, graduation year, and skill criteria evaluated transparently—no black-box guesswork.',
  },
  {
    icon: BarChart3,
    tone: 'teal',
    title: 'Readiness & Pipeline',
    description:
      'Track every application from Applied to Offered alongside clear readiness scores across target roles.',
  },
  {
    icon: Sparkles,
    tone: 'sky',
    title: 'AI Career Guidance',
    description:
      'Actionable explanations, alternative paths, and focused next steps layered cleanly on top of your real data.',
  },
]

const steps = [
  {
    number: '01',
    title: 'Build your profile',
    detail: 'Add academics, skills, education, and target role preferences once.',
  },
  {
    number: '02',
    title: 'Verify match & readiness',
    detail: 'See exactly which jobs you qualify for and which skills close the gap.',
  },
  {
    number: '03',
    title: 'Track every milestone',
    detail: 'Apply, monitor pipeline stages, and follow your tailored career roadmap.',
  },
]

function LandingPage() {
  const { isAuthenticated } = useAuth()
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="landing-container landing-nav-inner">
          <Link to="/" className="landing-brand">
            <span className="landing-brand-mark" aria-hidden="true">
              P
            </span>
            <span className="landing-brand-wordmark brand-font">
              Place<span className="landing-brand-accent">lyt</span>
            </span>
          </Link>

          <div className="landing-nav-actions">
            <button
              type="button"
              className="landing-icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            {isAuthenticated ? (
              <Link to="/dashboard" className="landing-btn landing-btn-primary">
                Open Dashboard
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="landing-btn landing-btn-ghost">
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="landing-btn landing-btn-primary"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-container landing-hero-inner">
            <span className="landing-eyebrow brand-font">
              <Compass size={14} />
              Tracking Your Next Milestone
            </span>

            <h1 className="landing-title">
              Clarity for every step of your{' '}
              <span className="landing-title-accent">campus placement</span>{' '}
              journey.
            </h1>

            <p className="landing-lead">
              Placelyt pairs deterministic eligibility and readiness scoring
              with AI-powered career guidance—so you always know where you
              stand and what to build next.
            </p>

            <div className="landing-cta-row">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="landing-btn landing-btn-primary landing-btn-lg"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Create Free Account'}
                <ArrowRight size={18} />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="landing-btn landing-btn-secondary landing-btn-lg"
                >
                  Sign in to Placelyt
                </Link>
              )}
            </div>

            <div className="landing-trust-row">
              <span className="landing-trust-item">
                <CheckCircle2 size={15} />
                Transparent scoring
              </span>
              <span className="landing-trust-item">
                <CheckCircle2 size={15} />
                Role-based pipeline tracking
              </span>
              <span className="landing-trust-item">
                <CheckCircle2 size={15} />
                Deterministic fallbacks
              </span>
            </div>
          </div>
        </section>

        <section className="landing-section">
          <div className="landing-container">
            <div className="landing-section-head">
              <h2>Built for signal, not noise</h2>
              <p>
                Every recommendation, gap analysis, and milestone ties back to
                verifiable profile criteria.
              </p>
            </div>

            <div className="landing-pillars-grid">
              {pillars.map(({ icon: Icon, tone, title, description }) => (
                <article className="landing-pillar-card" key={title}>
                  <div className={`landing-pillar-icon tone-${tone}`}>
                    <Icon size={20} />
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section landing-section-muted">
          <div className="landing-container">
            <div className="landing-section-head">
              <h2>How it works</h2>
              <p>Three straightforward steps from profile setup to offer.</p>
            </div>

            <div className="landing-steps-grid">
              {steps.map((step) => (
                <div className="landing-step-card" key={step.number}>
                  <span className="landing-step-num brand-font">
                    {step.number}
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section">
          <div className="landing-container">
            <div className="landing-bottom-cta">
              <div>
                <h2>Ready to map your next milestone?</h2>
                <p>
                  Set up your academic profile and unlock personalized role
                  readiness in minutes.
                </p>
              </div>
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="landing-btn landing-btn-primary landing-btn-lg"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <span className="landing-footer-brand brand-font">
            Place<span className="landing-brand-accent">lyt</span>
          </span>
          <span className="landing-footer-copy">
            Tracking Your Next Milestone
          </span>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage

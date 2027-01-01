import { useState, type FormEvent } from 'react'
import { ArrowRight, Briefcase, Eye, EyeOff, Moon, Sparkles, Sun } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { useTheme } from '../../context/useTheme'
import { PlacelytLogo } from '../../components/brand/PlacelytLogo'
import './AuthPages.css'

interface LoginLocationState {
  from?: {
    pathname: string
  }
}

function LoginPage() {
  const { login, loginDemo, loginRecruiterDemo } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [demoLoadingRole, setDemoLoadingRole] = useState<'student' | 'recruiter' | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const isDemoLoading = demoLoadingRole !== null

  const state = location.state as LoginLocationState | null
  const redirectPath = state?.from?.pathname ?? '/dashboard'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setError('')
    setIsLoading(true)

    try {
      await login({ email, password })
      navigate(redirectPath, { replace: true })
    } catch {
      setError('Invalid email or password.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDemoLogin = async () => {
    setError('')
    setDemoLoadingRole('student')

    try {
      await loginDemo()
      navigate('/dashboard', { replace: true })
    } catch {
      setError('Student demo account is currently unavailable. Please sign in manually.')
    } finally {
      setDemoLoadingRole(null)
    }
  }

  const handleRecruiterDemoLogin = async () => {
    setError('')
    setDemoLoadingRole('recruiter')

    try {
      await loginRecruiterDemo()
      navigate('/recruiter', { replace: true })
    } catch {
      setError('Recruiter demo account is currently unavailable. Please sign in manually.')
    } finally {
      setDemoLoadingRole(null)
    }
  }

  return (
    <div className="auth-page">
      <header className="auth-topbar">
        <Link to="/" className="auth-brand" aria-label="Placelyt Home">
          <PlacelytLogo size="md" />
        </Link>

        <button
          type="button"
          className="auth-theme-btn"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </header>

      <main className="auth-main">
        <section className="auth-card">
          <div className="auth-header">
            <span className="auth-eyebrow brand-font">
              Tracking Your Next Milestone
            </span>
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-subtitle">
              Sign in to view your placement pipeline and career readiness.
            </p>
          </div>

          <div className="auth-demo-box">
            <div className="auth-demo-grid">
              <button
                type="button"
                className="auth-demo-btn"
                onClick={handleDemoLogin}
                disabled={isDemoLoading || isLoading}
              >
                <Sparkles size={16} />
                {demoLoadingRole === 'student' ? 'Loading...' : 'Student Demo'}
              </button>
              <button
                type="button"
                className="auth-demo-btn auth-demo-btn--secondary"
                onClick={handleRecruiterDemoLogin}
                disabled={isDemoLoading || isLoading}
              >
                <Briefcase size={16} />
                {demoLoadingRole === 'recruiter' ? 'Loading...' : 'Recruiter Demo'}
              </button>
            </div>
            <p className="auth-demo-caption">
              Instant 1-click access to explore the Student or Recruiter workspace.
            </p>
          </div>

          <div className="auth-divider">or sign in with email</div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label className="auth-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                className="auth-input"
                type="email"
                placeholder="you@college.edu"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <div className="auth-label-row">
                <label className="auth-label" htmlFor="password">
                  Password
                </label>
                <Link to="/forgot-password" className="auth-forgot-link">
                  Forgot password?
                </Link>
              </div>
              <div className="auth-input-wrap">
                <input
                  id="password"
                  className="auth-input"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isLoading || isDemoLoading}
            >
              {isLoading ? 'Signing in...' : 'Sign in'}
              {!isLoading && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-footer">
            New to Placelyt? <Link to="/register">Create an account</Link>
          </p>
        </section>
      </main>
    </div>
  )
}

export default LoginPage
import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Building2,
  Check,
  Circle,
  Eye,
  EyeOff,
  GraduationCap,
  Moon,
  Sun,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { useTheme } from '../../context/useTheme'
import { PlacelytLogo } from '../../components/brand/PlacelytLogo'
import {
  evaluatePassword,
  PasswordStrengthMeter,
} from '../../components/auth/PasswordStrengthMeter'
import './AuthPages.css'

function RegisterPage() {
  const { register } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const {
    hasMinimumLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialCharacter,
    isValid: isPasswordValid,
  } = evaluatePassword(password)

  const passwordsMatch = password.length > 0 && password === confirmPassword

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setError('')

    if (!isPasswordValid) {
      setError('Please meet all password requirements.')
      return
    }

    if (!passwordsMatch) {
      setError('Passwords do not match.')
      return
    }

    setIsLoading(true)

    try {
      await register({ name, email, password })
      navigate('/login', { replace: true })
    } catch {
      setError('Registration failed. Please try again.')
    } finally {
      setIsLoading(false)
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
          <div className="auth-role-switch" role="navigation" aria-label="Account type">
            <Link to="/register" className="auth-role-tab is-active">
              <GraduationCap size={16} />
              Student
            </Link>
            <Link to="/recruiter/register" className="auth-role-tab">
              <Building2 size={16} />
              Recruiter
            </Link>
          </div>

          <div className="auth-header">
            <span className="auth-eyebrow brand-font">Get Started</span>
            <h1 className="auth-title">Create your account</h1>
            <p className="auth-subtitle">
              Track eligibility, applications, and career roadmaps in one place.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label className="auth-label" htmlFor="name">
                Full Name
              </label>
              <input
                id="name"
                className="auth-input"
                type="text"
                placeholder="Your full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>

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
              <label className="auth-label" htmlFor="password">
                Password
              </label>
              <div className="auth-input-wrap">
                <input
                  id="password"
                  className="auth-input"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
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

            <PasswordStrengthMeter password={password} />

            <div className="auth-requirements">
              <p className="auth-requirements-title">Password requirements</p>
              <ul className="auth-requirements-list">
                <li className={`auth-req-item ${hasMinimumLength ? 'met' : ''}`}>
                  {hasMinimumLength ? <Check size={13} /> : <Circle size={13} />}
                  8+ characters
                </li>
                <li className={`auth-req-item ${hasUppercase ? 'met' : ''}`}>
                  {hasUppercase ? <Check size={13} /> : <Circle size={13} />}
                  Uppercase letter
                </li>
                <li className={`auth-req-item ${hasLowercase ? 'met' : ''}`}>
                  {hasLowercase ? <Check size={13} /> : <Circle size={13} />}
                  Lowercase letter
                </li>
                <li className={`auth-req-item ${hasNumber ? 'met' : ''}`}>
                  {hasNumber ? <Check size={13} /> : <Circle size={13} />}
                  One number
                </li>
                <li className={`auth-req-item ${hasSpecialCharacter ? 'met' : ''}`}>
                  {hasSpecialCharacter ? <Check size={13} /> : <Circle size={13} />}
                  Special character
                </li>
              </ul>
            </div>

            <div className="auth-field">
              <label className="auth-label" htmlFor="confirm-password">
                Confirm Password
              </label>
              <div className="auth-input-wrap">
                <input
                  id="confirm-password"
                  className="auth-input"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowConfirmPassword((current) => !current)}
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {confirmPassword.length > 0 && (
              <p className={`auth-match-note ${passwordsMatch ? 'ok' : 'bad'}`}>
                {passwordsMatch ? 'Passwords match.' : 'Passwords do not match.'}
              </p>
            )}

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isLoading || !isPasswordValid || !passwordsMatch}
            >
              {isLoading ? 'Creating account...' : 'Create account'}
              {!isLoading && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </section>
      </main>
    </div>
  )
}

export default RegisterPage
import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Moon, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { useTheme } from '../../context/useTheme'
import { PlacelytLogo } from '../../components/brand/PlacelytLogo'
import { forgotPassword } from '../../services/auth/authService'
import './AuthPages.css'

function ForgotPasswordPage() {
  const { theme, toggleTheme } = useTheme()

  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [submittedMessage, setSubmittedMessage] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const response = await forgotPassword({ email: email.trim() })
      setSubmittedMessage(response.message)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const data = err.response?.data as
          | { error?: string; email?: string }
          | undefined
        setError(
          data?.error ??
            data?.email ??
            'Could not process your request. Please try again.',
        )
      } else {
        setError('Could not process your request. Please try again.')
      }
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
          <div className="auth-header">
            <span className="auth-eyebrow brand-font">Account Recovery</span>
            <h1 className="auth-title">Reset your password</h1>
            <p className="auth-subtitle">
              Enter your account email and we&apos;ll send you a link to choose
              a new password.
            </p>
          </div>

          {submittedMessage ? (
            <div className="auth-success-box" role="status">
              <p className="auth-success-title">
                <CheckCircle2 size={18} />
                Check your inbox
              </p>
              <p className="auth-success-text">{submittedMessage}</p>
              <p className="auth-success-text">
                The reset link expires in 15 minutes and can only be used once.
              </p>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label className="auth-label" htmlFor="reset-email">
                  Email
                </label>
                <input
                  id="reset-email"
                  className="auth-input"
                  type="email"
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>

              {error && (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={isLoading || !email.trim()}
              >
                {isLoading ? 'Sending reset link...' : 'Send reset link'}
                {!isLoading && <ArrowRight size={17} />}
              </button>
            </form>
          )}

          <p className="auth-footer">
            <Link to="/login" className="auth-back-link">
              <ArrowLeft size={15} />
              Back to Sign in
            </Link>
          </p>
        </section>
      </main>
    </div>
  )
}

export default ForgotPasswordPage

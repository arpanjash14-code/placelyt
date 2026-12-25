import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Moon,
  Sun,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { useTheme } from '../../context/useTheme'
import { PlacelytLogo } from '../../components/brand/PlacelytLogo'
import {
  evaluatePassword,
  PasswordStrengthMeter,
} from '../../components/auth/PasswordStrengthMeter'
import { resetPassword } from '../../services/auth/authService'
import './AuthPages.css'

function ResetPasswordPage() {
  const { theme, toggleTheme } = useTheme()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const {
    hasMinimumLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialCharacter,
    isValid: isPasswordValid,
  } = evaluatePassword(newPassword)

  const passwordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('This reset link is missing a valid token.')
      return
    }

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
      const response = await resetPassword({ token, newPassword })
      setSuccessMessage(response.message)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const data = err.response?.data as
          | { error?: string; newPassword?: string; token?: string }
          | undefined
        setError(
          data?.error ??
            data?.newPassword ??
            data?.token ??
            'Could not reset your password. Please request a new link.',
        )
      } else {
        setError('Could not reset your password. Please request a new link.')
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
            <h1 className="auth-title">Choose a new password</h1>
            <p className="auth-subtitle">
              Create a strong password you haven&apos;t used on Placelyt before.
            </p>
          </div>

          {!token ? (
            <div className="auth-form">
              <p className="auth-error" role="alert">
                This password reset link is invalid or incomplete. Please
                request a new one.
              </p>
              <Link to="/forgot-password" className="auth-submit-btn">
                Request a new link
                <ArrowRight size={17} />
              </Link>
            </div>
          ) : successMessage ? (
            <div className="auth-form">
              <div className="auth-success-box" role="status">
                <p className="auth-success-title">
                  <CheckCircle2 size={18} />
                  Password updated
                </p>
                <p className="auth-success-text">{successMessage}</p>
              </div>
              <Link to="/login" className="auth-submit-btn">
                Continue to Sign in
                <ArrowRight size={17} />
              </Link>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label className="auth-label" htmlFor="new-password">
                  New Password
                </label>
                <div className="auth-input-wrap">
                  <input
                    id="new-password"
                    className="auth-input"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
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

              <PasswordStrengthMeter password={newPassword} />

              <div className="auth-requirements">
                <p className="auth-requirements-title">Password requirements</p>
                <ul className="auth-requirements-list">
                  <li
                    className={`auth-req-item ${hasMinimumLength ? 'met' : ''}`}
                  >
                    {hasMinimumLength ? (
                      <Check size={13} />
                    ) : (
                      <Circle size={13} />
                    )}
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
                  <li
                    className={`auth-req-item ${hasSpecialCharacter ? 'met' : ''}`}
                  >
                    {hasSpecialCharacter ? (
                      <Check size={13} />
                    ) : (
                      <Circle size={13} />
                    )}
                    Special character
                  </li>
                </ul>
              </div>

              <div className="auth-field">
                <label className="auth-label" htmlFor="confirm-new-password">
                  Confirm New Password
                </label>
                <div className="auth-input-wrap">
                  <input
                    id="confirm-new-password"
                    className="auth-input"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() =>
                      setShowConfirmPassword((current) => !current)
                    }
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
                <p
                  className={`auth-match-note ${passwordsMatch ? 'ok' : 'bad'}`}
                >
                  {passwordsMatch
                    ? 'Passwords match.'
                    : 'Passwords do not match.'}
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
                {isLoading ? 'Updating password...' : 'Update password'}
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

export default ResetPasswordPage

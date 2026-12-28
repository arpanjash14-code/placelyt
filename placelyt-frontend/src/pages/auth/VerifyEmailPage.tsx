import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react'
import { useTheme } from '../../context/useTheme'
import { PlacelytLogo } from '../../components/brand/PlacelytLogo'
import { verifyRecruiterEmail } from '../../services/recruiter/recruiterService'
import './AuthPages.css'

function VerifyEmailPage() {
  const { theme, toggleTheme } = useTheme()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    token ? 'loading' : 'error',
  )
  const [message, setMessage] = useState(
    token ? 'Verifying your corporate email...' : 'Verification token is missing.',
  )

  useEffect(() => {
    if (!token) return
    let active = true

    const verify = async () => {
      try {
        const res = await verifyRecruiterEmail(token)
        if (!active) return
        setStatus('success')
        setMessage(
          res.message ||
            'Email verified successfully. Your recruiter account is awaiting admin approval.',
        )
      } catch (err) {
        if (!active) return
        setStatus('error')
        if (axios.isAxiosError(err) && err.response?.data?.message) {
          setMessage(String(err.response.data.message))
        } else {
          setMessage('Verification link is invalid or has expired.')
        }
      }
    }

    void verify()
    return () => {
      active = false
    }
  }, [token])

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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="auth-header" style={{ marginBottom: 0 }}>
              <span className="auth-eyebrow brand-font">Email Verification</span>
              <h1
                className="auth-title"
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                {status === 'loading' && <Loader2 size={22} />}
                {status === 'success' && <CheckCircle2 size={24} color="#14b8a6" />}
                {status === 'error' && <AlertCircle size={24} color="#ef4444" />}
                {status === 'loading'
                  ? 'Verifying...'
                  : status === 'success'
                    ? 'Email Verified'
                    : 'Verification Failed'}
              </h1>
              <p className="auth-subtitle">{message}</p>
            </div>

            <Link
              to="/login"
              className="auth-submit-btn"
              style={{ textDecoration: 'none' }}
            >
              Continue to Sign In
              <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}

export default VerifyEmailPage

import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  MailCheck,
  Moon,
  PlusCircle,
  Sun,
} from 'lucide-react'
import { useTheme } from '../../context/useTheme'
import { PlacelytLogo } from '../../components/brand/PlacelytLogo'
import {
  evaluatePassword,
  PasswordStrengthMeter,
} from '../../components/auth/PasswordStrengthMeter'
import {
  getCompanies,
  registerRecruiter,
} from '../../services/recruiter/recruiterService'
import type { Company } from '../../types/recruiter'
import './AuthPages.css'

type CompanyMode = 'existing' | 'new'

function RecruiterRegisterPage() {
  const { theme, toggleTheme } = useTheme()
  const [companies, setCompanies] = useState<Company[]>([])
  const [mode, setMode] = useState<CompanyMode>('existing')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [companyId, setCompanyId] = useState('')
  const [requestedCompanyName, setRequestedCompanyName] = useState('')
  const [requestedCompanyWebsite, setRequestedCompanyWebsite] = useState('')
  const [requestedCompanyLocation, setRequestedCompanyLocation] = useState('')
  const [requestedCompanyIndustry, setRequestedCompanyIndustry] = useState('')

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [submittedEmail, setSubmittedEmail] = useState('')

  const { isValid: isPasswordValid } = evaluatePassword(password)

  useEffect(() => {
    const loadCompanies = async () => {
      try {
        const list = await getCompanies()
        setCompanies(list)
        if (list.length > 0) {
          setCompanyId(String(list[0].id))
        } else {
          setMode('new')
        }
      } catch {
        setMode('new')
      }
    }
    void loadCompanies()
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!isPasswordValid) {
      setError('Please meet all password requirements.')
      return
    }

    setIsLoading(true)

    try {
      const payload =
        mode === 'existing'
          ? {
              name: name.trim(),
              email: email.trim(),
              password,
              companyId: Number(companyId),
            }
          : {
              name: name.trim(),
              email: email.trim(),
              password,
              requestedCompanyName: requestedCompanyName.trim(),
              requestedCompanyWebsite: requestedCompanyWebsite.trim() || undefined,
              requestedCompanyLocation: requestedCompanyLocation.trim() || undefined,
              requestedCompanyIndustry: requestedCompanyIndustry.trim() || undefined,
            }

      await registerRecruiter(payload)
      setSubmittedEmail(email.trim())
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message))
      } else {
        setError(
          'Registration failed. Use your corporate email and check all required fields.',
        )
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
          <div className="auth-role-switch" role="navigation" aria-label="Account type">
            <Link to="/register" className="auth-role-tab">
              <GraduationCap size={16} />
              Student
            </Link>
            <Link to="/recruiter/register" className="auth-role-tab is-active">
              <Building2 size={16} />
              Recruiter
            </Link>
          </div>

          {submittedEmail ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="auth-header" style={{ marginBottom: 0 }}>
                <span className="auth-eyebrow brand-font">Almost Done</span>
                <h1 className="auth-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MailCheck size={24} color="#14b8a6" />
                  Check your corporate inbox
                </h1>
                <p className="auth-subtitle">
                  We sent a verification link to <strong>{submittedEmail}</strong>.
                  Verify your email first—once a Placelyt Admin approves your
                  account, your Recruiter Workspace unlocks automatically.
                </p>
              </div>
              <Link
                to="/login"
                className="auth-submit-btn"
                style={{ textDecoration: 'none' }}
              >
                Go to Sign In
                <ArrowRight size={17} />
              </Link>
            </div>
          ) : (
            <>
              <div className="auth-header">
                <span className="auth-eyebrow brand-font">Recruiter & Hiring Desk</span>
                <h1 className="auth-title">Create recruiter account</h1>
                <p className="auth-subtitle">
                  Register with your corporate email to post roles and shortlist
                  verified campus talent.
                </p>
              </div>

              <div className="auth-mode-switch" role="tablist" aria-label="Company option">
                <button
                  type="button"
                  className={`auth-mode-btn ${mode === 'existing' ? 'is-active' : ''}`}
                  onClick={() => setMode('existing')}
                >
                  <Building2 size={15} />
                  Existing Company
                </button>
                <button
                  type="button"
                  className={`auth-mode-btn ${mode === 'new' ? 'is-active' : ''}`}
                  onClick={() => setMode('new')}
                >
                  <PlusCircle size={15} />
                  Add My Company
                </button>
              </div>

              <form className="auth-form" onSubmit={handleSubmit}>
                <div className="auth-field">
                  <label className="auth-label" htmlFor="recruiter-name">
                    Full Name
                  </label>
                  <input
                    id="recruiter-name"
                    className="auth-input"
                    type="text"
                    placeholder="Priya Mehta"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label className="auth-label" htmlFor="recruiter-email">
                    Corporate Email
                  </label>
                  <input
                    id="recruiter-email"
                    className="auth-input"
                    type="email"
                    placeholder="priya@company.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>

                {mode === 'existing' ? (
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="recruiter-company">
                      Select Company
                    </label>
                    <select
                      id="recruiter-company"
                      className="auth-input"
                      value={companyId}
                      onChange={(event) => setCompanyId(event.target.value)}
                      required
                    >
                      {companies.map((company) => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="new-company-name">
                        Company Name
                      </label>
                      <input
                        id="new-company-name"
                        className="auth-input"
                        type="text"
                        placeholder="Acme Labs Pvt Ltd"
                        value={requestedCompanyName}
                        onChange={(event) => setRequestedCompanyName(event.target.value)}
                        required
                      />
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="new-company-website">
                        Company Website (optional)
                      </label>
                      <input
                        id="new-company-website"
                        className="auth-input"
                        type="url"
                        placeholder="Paste official company website"
                        value={requestedCompanyWebsite}
                        onChange={(event) =>
                          setRequestedCompanyWebsite(event.target.value)
                        }
                      />
                    </div>

                    <div className="auth-two-col">
                      <div className="auth-field">
                        <label className="auth-label" htmlFor="new-company-location">
                          City / HQ
                        </label>
                        <input
                          id="new-company-location"
                          className="auth-input"
                          type="text"
                          placeholder="Bengaluru"
                          value={requestedCompanyLocation}
                          onChange={(event) =>
                            setRequestedCompanyLocation(event.target.value)
                          }
                        />
                      </div>
                      <div className="auth-field">
                        <label className="auth-label" htmlFor="new-company-industry">
                          Industry
                        </label>
                        <input
                          id="new-company-industry"
                          className="auth-input"
                          type="text"
                          placeholder="FinTech / SaaS"
                          value={requestedCompanyIndustry}
                          onChange={(event) =>
                            setRequestedCompanyIndustry(event.target.value)
                          }
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="auth-field">
                  <label className="auth-label" htmlFor="recruiter-password">
                    Password
                  </label>
                  <div className="auth-input-wrap">
                    <input
                      id="recruiter-password"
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
                  <PasswordStrengthMeter password={password} />
                </div>

                {error && (
                  <p className="auth-error" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="auth-submit-btn"
                  disabled={isLoading || !isPasswordValid}
                >
                  {isLoading ? 'Submitting request...' : 'Register as Recruiter'}
                  {!isLoading && <ArrowRight size={17} />}
                </button>
              </form>

              <p className="auth-footer">
                Already have an account? <Link to="/login">Sign in</Link>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

export default RecruiterRegisterPage

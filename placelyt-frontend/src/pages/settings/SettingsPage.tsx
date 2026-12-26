import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  User as UserIcon,
} from 'lucide-react'

import { useAuth } from '../../context/useAuth'
import { useTheme } from '../../context/useTheme'
import {
  changePassword,
  updateCurrentUser,
} from '../../services/user/userService'
import {
  PasswordStrengthMeter,
  evaluatePassword,
} from '../../components/auth/PasswordStrengthMeter'

import '../auth/AuthPages.css'
import './SettingsPage.css'

const SIDEBAR_STORAGE_KEY = 'placelyt_sidebar_collapsed'

const extractErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { error?: string; message?: string; newPassword?: string; currentPassword?: string }
      | undefined
    if (data?.error) return data.error
    if (data?.message) return data.message
    if (data?.newPassword) return data.newPassword
    if (data?.currentPassword) return data.currentPassword
  }
  return fallback
}

function SettingsPage() {
  const { user, refreshUser, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  const isDemoAccount = user?.email?.toLowerCase() === 'demo@placelyt.dev'

  // Account details form
  const [name, setName] = useState(user?.name ?? '')
  const [savingName, setSavingName] = useState(false)
  const [nameSuccess, setNameSuccess] = useState('')
  const [nameError, setNameError] = useState('')

  // Workspace preferences
  const [sidebarDefaultCollapsed, setSidebarDefaultCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  })

  // Password form
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [passwordError, setPasswordError] = useState('')

  useEffect(() => {
    setName(user?.name ?? '')
  }, [user?.name])

  const passwordEval = evaluatePassword(newPassword)
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword

  const handleSaveName = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = name.trim()

    setNameError('')
    setNameSuccess('')

    if (trimmed.length < 2) {
      setNameError('Display name must be at least 2 characters.')
      return
    }

    try {
      setSavingName(true)
      await updateCurrentUser({ name: trimmed })
      await refreshUser()
      setNameSuccess('Account display name updated.')
    } catch (err) {
      setNameError(
        extractErrorMessage(err, 'Could not update your name. Please try again.'),
      )
    } finally {
      setSavingName(false)
    }
  }

  const handleSidebarPrefChange = (collapsed: boolean) => {
    setSidebarDefaultCollapsed(collapsed)
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed))
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (isDemoAccount) {
      setPasswordError('Password changes are disabled for the shared demo account.')
      return
    }

    if (!currentPassword) {
      setPasswordError('Please enter your current password.')
      return
    }

    if (!passwordEval.isValid) {
      setPasswordError(
        'New password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.',
      )
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }

    try {
      setSavingPassword(true)
      const response = await changePassword({
        currentPassword,
        newPassword,
      })
      setPasswordSuccess(response.message || 'Password updated successfully.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(
        extractErrorMessage(
          err,
          'Could not update your password. Please verify your current password.',
        ),
      )
    } finally {
      setSavingPassword(false)
    }
  }

  const handleSignOut = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()
    : 'Student'

  return (
    <div className="settings-page">
      <section className="settings-hero">
        <div>
          <span className="settings-eyebrow">Preferences & Security</span>
          <h1 className="settings-title">Settings</h1>
          <p className="settings-subtitle">
            Manage your account identity, workspace appearance, and password security.
          </p>
        </div>

        <Link to="/profile" className="settings-btn settings-btn-secondary">
          <span>Edit Academic Profile</span>
          <ArrowUpRight size={16} />
        </Link>
      </section>

      <div className="settings-grid">
        {/* 1. Account Details */}
        <section className="settings-card">
          <div className="settings-card-header">
            <div className="settings-card-icon">
              <UserIcon size={18} />
            </div>
            <div>
              <h2>Account Details</h2>
              <p>Update the display name shown across your Placelyt workspace.</p>
            </div>
          </div>

          <form className="settings-form" onSubmit={(e) => void handleSaveName(e)}>
            <div className="settings-field">
              <label htmlFor="settings-name">Full Name</label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                maxLength={100}
                required
              />
            </div>

            <div className="settings-field-row">
              <div className="settings-field">
                <label htmlFor="settings-email">Email Address</label>
                <input
                  id="settings-email"
                  type="email"
                  value={user?.email ?? ''}
                  disabled
                />
              </div>

              <div className="settings-field">
                <label htmlFor="settings-role">Account Role</label>
                <input id="settings-role" type="text" value={roleLabel} disabled />
              </div>
            </div>

            {nameError && (
              <div className="settings-alert is-error" role="alert">
                <AlertCircle size={16} />
                <span>{nameError}</span>
              </div>
            )}

            {nameSuccess && (
              <div className="settings-alert is-success" role="status">
                <CheckCircle2 size={16} />
                <span>{nameSuccess}</span>
              </div>
            )}

            <div className="settings-form-actions">
              <button
                type="submit"
                className="settings-btn settings-btn-primary"
                disabled={savingName || name.trim() === (user?.name ?? '')}
              >
                {savingName ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>

        {/* 2. Appearance & Workspace */}
        <section className="settings-card">
          <div className="settings-card-header">
            <div className="settings-card-icon is-teal">
              <Palette size={18} />
            </div>
            <div>
              <h2>Appearance & Workspace</h2>
              <p>Customize theme contrast and default desktop navigation layout.</p>
            </div>
          </div>

          <div className="settings-subsection">
            <span className="settings-label">Color Theme</span>
            <div className="theme-choice-grid">
              <button
                type="button"
                className={`theme-choice-card ${theme === 'light' ? 'is-selected' : ''}`}
                onClick={() => setTheme('light')}
              >
                <div className="theme-choice-top">
                  <Sun size={18} />
                  <span>Light Mode</span>
                </div>
                <p>Crisp high-contrast daylight surfaces (default).</p>
              </button>

              <button
                type="button"
                className={`theme-choice-card ${theme === 'dark' ? 'is-selected' : ''}`}
                onClick={() => setTheme('dark')}
              >
                <div className="theme-choice-top">
                  <Moon size={18} />
                  <span>Dark Mode</span>
                </div>
                <p>Deep navy workspace designed for low-light focus.</p>
              </button>
            </div>
          </div>

          <div className="settings-subsection">
            <span className="settings-label">Default Desktop Sidebar</span>
            <div className="sidebar-pref-row">
              <div className="sidebar-pref-copy">
                <Monitor size={16} />
                <span>
                  Choose whether the navigation sidebar starts expanded or compact on
                  your next visit.
                </span>
              </div>
              <div className="segmented-control" role="group" aria-label="Sidebar layout">
                <button
                  type="button"
                  className={!sidebarDefaultCollapsed ? 'is-active' : ''}
                  onClick={() => handleSidebarPrefChange(false)}
                >
                  Expanded
                </button>
                <button
                  type="button"
                  className={sidebarDefaultCollapsed ? 'is-active' : ''}
                  onClick={() => handleSidebarPrefChange(true)}
                >
                  Compact
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Security & Password */}
        <section className="settings-card">
          <div className="settings-card-header">
            <div className="settings-card-icon">
              <Lock size={18} />
            </div>
            <div>
              <h2>Security & Password</h2>
              <p>Use a strong password with uppercase, lowercase, numbers, and symbols.</p>
            </div>
          </div>

          {isDemoAccount && (
            <div className="settings-alert is-info" role="note">
              <ShieldCheck size={16} />
              <span>
                You are signed into the shared demo account (<code>demo@placelyt.dev</code>
                ). Password changes are disabled so other visitors can keep using it.
              </span>
            </div>
          )}

          <form
            className="settings-form"
            onSubmit={(e) => void handleChangePassword(e)}
          >
            <div className="settings-field">
              <label htmlFor="settings-current-password">Current Password</label>
              <div className="settings-password-wrap">
                <input
                  id="settings-current-password"
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  disabled={isDemoAccount || savingPassword}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="settings-eye-btn"
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  onClick={() => setShowCurrent((v) => !v)}
                  disabled={isDemoAccount}
                >
                  {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="settings-field">
              <label htmlFor="settings-new-password">New Password</label>
              <div className="settings-password-wrap">
                <input
                  id="settings-new-password"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a new password"
                  disabled={isDemoAccount || savingPassword}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="settings-eye-btn"
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  onClick={() => setShowNew((v) => !v)}
                  disabled={isDemoAccount}
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <PasswordStrengthMeter password={newPassword} />
            </div>

            <div className="settings-field">
              <label htmlFor="settings-confirm-password">Confirm New Password</label>
              <div className="settings-password-wrap">
                <input
                  id="settings-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  disabled={isDemoAccount || savingPassword}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="settings-eye-btn"
                  aria-label={
                    showConfirm ? 'Hide confirm password' : 'Show confirm password'
                  }
                  onClick={() => setShowConfirm((v) => !v)}
                  disabled={isDemoAccount}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {confirmPassword.length > 0 && !passwordsMatch && (
                <span className="settings-field-hint is-error">
                  Passwords do not match.
                </span>
              )}
            </div>

            {passwordError && (
              <div className="settings-alert is-error" role="alert">
                <AlertCircle size={16} />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div className="settings-alert is-success" role="status">
                <CheckCircle2 size={16} />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <div className="settings-form-actions">
              <button
                type="submit"
                className="settings-btn settings-btn-primary"
                disabled={
                  isDemoAccount ||
                  savingPassword ||
                  !currentPassword ||
                  !passwordEval.isValid ||
                  !passwordsMatch
                }
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </section>

        {/* 4. Session */}
        <section className="settings-card settings-session-card">
          <div className="settings-card-header">
            <div className="settings-card-icon is-danger">
              <LogOut size={18} />
            </div>
            <div>
              <h2>Active Session</h2>
              <p>
                Signed in as <strong>{user?.email}</strong>. Sign out to clear your
                local authentication token on this browser.
              </p>
            </div>
          </div>

          <div className="settings-form-actions">
            <button
              type="button"
              className="settings-btn settings-btn-danger"
              onClick={handleSignOut}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

export default SettingsPage
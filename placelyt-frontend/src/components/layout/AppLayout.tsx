import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Briefcase,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { useTheme } from '../../context/useTheme'
import './AppLayout.css'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/recommendations', label: 'Recommendations', icon: Sparkles },
  { to: '/career', label: 'Career Path', icon: Compass },
  { to: '/profile', label: 'Profile', icon: User },
]

const getPageTitle = (pathname: string): string => {
  if (pathname.startsWith('/jobs/')) return 'Job Details'
  if (pathname.startsWith('/career/')) return 'Career Roadmap'
  const match = navItems.find((item) => pathname.startsWith(item.to))
  return match?.label ?? 'Placelyt'
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const pageTitle = getPageTitle(location.pathname)
  const displayName = user?.name || 'Student'
  const initial = displayName.charAt(0).toUpperCase()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={closeMobileMenu}
        />
      )}

      <aside className={`app-sidebar ${mobileMenuOpen ? 'is-open' : ''}`}>
        <div className="sidebar-header">
          <NavLink
            to="/dashboard"
            className="brand-link"
            onClick={closeMobileMenu}
          >
            <span className="brand-mark" aria-hidden="true">
              P
            </span>
            <span className="brand-wordmark brand-font">
              Place<span className="brand-accent">lyt</span>
            </span>
          </NavLink>

          <button
            type="button"
            className="icon-btn mobile-close-btn"
            aria-label="Close sidebar"
            onClick={closeMobileMenu}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'is-active' : ''}`
              }
            >
              <Icon size={18} strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="user-avatar" aria-hidden="true">
              {initial}
            </div>
            <div className="user-meta">
              <span className="user-name">{displayName}</span>
              {user?.email && <span className="user-email">{user.email}</span>}
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="app-main-column">
        <header className="app-header">
          <div className="header-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={20} />
            </button>
            <h2 className="header-title">{pageTitle}</h2>
          </div>

          <div className="header-right">
            <button
              type="button"
              className="icon-btn theme-toggle-btn"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              onClick={toggleTheme}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AppLayout

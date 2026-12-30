import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  Bell,
  Bot,
  Briefcase,
  ChevronDown,
  Compass,
  FileCheck2,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { useTheme } from '../../context/useTheme'
import { getInboxMessages, markInboxMessageRead } from '../../services/inbox/inboxService'
import { getVerificationSummary } from '../../services/verification/verificationService'
import type { InboxMessage } from '../../types/inbox'
import { PlacelytLogo } from '../brand/PlacelytLogo'
import './AppLayout.css'

interface NavItem {
  to: string
  label: string
  shortLabel?: string
  icon: LucideIcon
}

interface NavGroup {
  id: string
  title: string
  items: NavItem[]
}

const SIDEBAR_STORAGE_KEY = 'placelyt_sidebar_collapsed'

const navGroups: NavGroup[] = [
  {
    id: 'workspace',
    title: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/jobs', label: 'Jobs', icon: Briefcase },
      {
        to: '/applications',
        label: 'My Applications',
        shortLabel: 'Applied',
        icon: FileCheck2,
      },
      {
        to: '/inbox',
        label: 'Inbox',
        shortLabel: 'Inbox',
        icon: Inbox,
      },
      {
        to: '/recommendations',
        label: 'Recommendations',
        shortLabel: 'Matches',
        icon: Sparkles,
      },
    ],
  },
  {
    id: 'career',
    title: 'Career Development',
    items: [
      {
        to: '/career',
        label: 'Career Path',
        shortLabel: 'Career',
        icon: Compass,
      },
      {
        to: '/advisor',
        label: 'AI Career Advisor',
        shortLabel: 'Advisor',
        icon: Bot,
      },
      {
        to: '/resume',
        label: 'Resume Intelligence',
        shortLabel: 'Resume',
        icon: FileText,
      },
    ],
  },
  {
    id: 'account',
    title: 'Account',
    items: [
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/verification', label: 'Verification', icon: ShieldCheck },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
]

const recruiterNavGroups: NavGroup[] = [
  {
    id: 'recruiter-workspace',
    title: 'Recruiter Desk',
    items: [
      { to: '/recruiter', label: 'Recruiter Workspace', icon: Briefcase },
      { to: '/jobs', label: 'Browse Jobs', icon: Compass },
    ],
  },
  {
    id: 'account',
    title: 'Account',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
]

const adminNavGroups: NavGroup[] = [
  {
    id: 'admin-console',
    title: 'Admin & TPO Hub',
    items: [
      { to: '/admin', label: 'Admin Console', icon: ShieldCheck },
      { to: '/jobs', label: 'All Jobs', icon: Briefcase },
    ],
  },
  {
    id: 'account',
    title: 'Account',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
]

const allNavItems: NavItem[] = [
  ...navGroups,
  ...recruiterNavGroups,
  ...adminNavGroups,
].flatMap((group) => group.items)

const mobileBottomItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/jobs', label: 'Jobs', shortLabel: 'Jobs', icon: Briefcase },
  {
    to: '/recommendations',
    label: 'Recommendations',
    shortLabel: 'Matches',
    icon: Sparkles,
  },
  { to: '/career', label: 'Career Path', shortLabel: 'Career', icon: Compass },
  { to: '/profile', label: 'Profile', shortLabel: 'Profile', icon: User },
]

const getPageTitle = (pathname: string): string => {
  if (pathname.startsWith('/jobs/')) return 'Job Details'
  if (pathname.startsWith('/career/')) return 'Career Roadmap'
  if (pathname.startsWith('/applications')) return 'My Applications'
  if (pathname.startsWith('/inbox')) return 'Placelyt Inbox'
  if (pathname.startsWith('/verification')) return 'Documents & Verification'
  if (pathname.startsWith('/recruiter')) return 'Recruiter Workspace'
  if (pathname.startsWith('/admin')) return 'Admin Console'
  if (pathname.startsWith('/settings')) return 'Settings'
  const match = allNavItems.find((item) => pathname.startsWith(item.to))
  return match?.label ?? 'Placelyt'
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  })
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [inboxMessages, setInboxMessages] = useState<InboxMessage[]>([])
  const [isVerifiedStudent, setIsVerifiedStudent] = useState(false)

  const notificationsRef = useRef<HTMLDivElement>(null)
  const profileMenuRef = useRef<HTMLDivElement>(null)

  const pageTitle = getPageTitle(location.pathname)
  const displayName = user?.name || 'Student'
  const firstName = displayName.split(' ')[0]
  const initial = displayName.charAt(0).toUpperCase()
  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()
    : 'Student'

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed))
    } catch {
      // Ignore storage failures in private browsing
    }
  }, [sidebarCollapsed])

  useEffect(() => {
    if (!user?.id) return
    let active = true

    const refreshInbox = async () => {
      try {
        const data = await getInboxMessages()
        if (active) setInboxMessages(data)
      } catch {
        // Non-blocking header poll
      }
    }

    const refreshVerification = async () => {
      if (user.role?.toUpperCase() !== 'STUDENT') return
      try {
        const summary = await getVerificationSummary()
        if (active) setIsVerifiedStudent(summary.verifiedStudent)
      } catch {
        // Non-blocking badge poll
      }
    }

    void refreshInbox()
    void refreshVerification()
    const handleInboxEvent = () => void refreshInbox()
    const handleVerificationEvent = () => void refreshVerification()
    window.addEventListener('placelyt:inbox-updated', handleInboxEvent)
    window.addEventListener('placelyt:verification-updated', handleVerificationEvent)
    return () => {
      active = false
      window.removeEventListener('placelyt:inbox-updated', handleInboxEvent)
      window.removeEventListener('placelyt:verification-updated', handleVerificationEvent)
    }
  }, [user?.id, user?.role, location.pathname])

  const unreadCount = inboxMessages.filter((msg) => !msg.read).length
  const recentMessages = inboxMessages.slice(0, 4)

  const handleNotificationClick = async (msg: InboxMessage) => {
    setNotificationsOpen(false)
    if (!msg.read) {
      try {
        await markInboxMessageRead(msg.id)
        setInboxMessages((prev) =>
          prev.map((item) => (item.id === msg.id ? { ...item, read: true } : item)),
        )
      } catch {
        // Ignore
      }
    }
    navigate('/inbox')
  }

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        notificationsOpen &&
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setNotificationsOpen(false)
      }
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(target)
      ) {
        setProfileMenuOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false)
        setProfileMenuOpen(false)
        setMobileMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [notificationsOpen, profileMenuOpen])

  const handleLogout = () => {
    setProfileMenuOpen(false)
    setMobileMenuOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const closeMobileMenu = () => setMobileMenuOpen(false)

  const toggleNotifications = () => {
    setNotificationsOpen((open) => !open)
    setProfileMenuOpen(false)
  }

  const toggleProfileMenu = () => {
    setProfileMenuOpen((open) => !open)
    setNotificationsOpen(false)
  }

  return (
    <div
      className={`app-shell ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}
    >
      {mobileMenuOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={closeMobileMenu}
        />
      )}

      <aside
        className={`app-sidebar ${mobileMenuOpen ? 'is-open' : ''} ${
          sidebarCollapsed ? 'is-collapsed' : ''
        }`}
      >
        <div className="sidebar-header">
          <NavLink
            to="/dashboard"
            className="brand-link"
            onClick={closeMobileMenu}
            aria-label="Placelyt Dashboard"
            title={sidebarCollapsed ? 'Placelyt Dashboard' : undefined}
          >
            <PlacelytLogo
              variant={sidebarCollapsed && !mobileMenuOpen ? 'mark' : 'full'}
              size={sidebarCollapsed && !mobileMenuOpen ? 'sm' : 'md'}
            />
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
          {(user?.role?.toUpperCase() === 'ADMIN'
            ? adminNavGroups
            : user?.role?.toUpperCase() === 'RECRUITER'
              ? recruiterNavGroups
              : navGroups
          ).map((group) => (
            <div key={group.id} className="sidebar-group">
              <span className="sidebar-group-label">{group.title}</span>
              <div className="sidebar-group-items">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={closeMobileMenu}
                    title={sidebarCollapsed ? label : undefined}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? 'is-active' : ''}`
                    }
                  >
                    <Icon size={18} strokeWidth={2} className="sidebar-link-icon" />
                    <span className="sidebar-link-label">{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user" title={sidebarCollapsed ? displayName : undefined}>
            <div className="user-avatar" aria-hidden="true">
              {initial}
            </div>
            <div className="user-meta">
              <span
                className="user-name"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
              >
                {displayName}
                {isVerifiedStudent && (
                  <BadgeCheck
                    size={14}
                    color="#14b8a6"
                    aria-label="Verified Student"
                  />
                )}
              </span>
              {user?.email && <span className="user-email">{user.email}</span>}
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
            title={sidebarCollapsed ? 'Sign out' : undefined}
            aria-label="Sign out"
          >
            <LogOut size={16} />
            <span className="sidebar-logout-label">Sign out</span>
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

            <button
              type="button"
              className="icon-btn desktop-collapse-btn"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setSidebarCollapsed((current) => !current)}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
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

            <div className="header-popover-anchor" ref={notificationsRef}>
              <button
                type="button"
                className={`icon-btn bell-icon-btn ${notificationsOpen ? 'is-active' : ''}`}
                aria-label={
                  unreadCount > 0
                    ? `Notifications (${unreadCount} unread)`
                    : 'Notifications'
                }
                aria-expanded={notificationsOpen}
                aria-haspopup="dialog"
                title="Notifications"
                onClick={toggleNotifications}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="bell-badge" aria-hidden="true">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div
                  className="header-popover notifications-popover"
                  role="dialog"
                  aria-label="Notifications"
                >
                  <div className="popover-header">
                    <span className="popover-title">Notifications</span>
                    <span
                      className={`popover-badge ${unreadCount > 0 ? 'popover-badge--unread' : ''}`}
                    >
                      {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                    </span>
                  </div>
                  {recentMessages.length === 0 ? (
                    <div className="popover-empty">
                      <div className="popover-empty-icon" aria-hidden="true">
                        <Bell size={20} />
                      </div>
                      <p className="popover-empty-title">No new notifications</p>
                      <p className="popover-empty-text">
                        Application status updates, interview invites, and career
                        milestones will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="popover-list">
                      {recentMessages.map((msg) => (
                        <button
                          key={msg.id}
                          type="button"
                          className={`popover-item ${msg.read ? '' : 'is-unread'}`}
                          onClick={() => void handleNotificationClick(msg)}
                        >
                          <span className="popover-item__title">{msg.title}</span>
                          <span className="popover-item__sender">{msg.senderName}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="popover-footer">
                    <button
                      type="button"
                      className="popover-footer-link"
                      onClick={() => {
                        setNotificationsOpen(false)
                        navigate('/inbox')
                      }}
                    >
                      Open Placelyt Inbox
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="header-popover-anchor" ref={profileMenuRef}>
              <button
                type="button"
                className={`header-profile-btn ${profileMenuOpen ? 'is-active' : ''}`}
                aria-label="Account menu"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                onClick={toggleProfileMenu}
              >
                <span className="header-profile-avatar" aria-hidden="true">
                  {initial}
                </span>
                <span className="header-profile-name">{firstName}</span>
                <ChevronDown size={15} className="header-profile-chevron" />
              </button>

              {profileMenuOpen && (
                <div
                  className="header-popover profile-popover"
                  role="menu"
                  aria-label="Account menu"
                >
                  <div className="profile-popover-user">
                    <div className="user-avatar" aria-hidden="true">
                      {initial}
                    </div>
                    <div className="user-meta">
                      <span className="user-name">{displayName}</span>
                      {user?.email && (
                        <span className="user-email">{user.email}</span>
                      )}
                    </div>
                    <span className="profile-role-pill">{roleLabel}</span>
                  </div>

                  <div className="profile-popover-divider" />

                  <button
                    type="button"
                    role="menuitem"
                    className="profile-menu-item"
                    onClick={() => {
                      setProfileMenuOpen(false)
                      navigate('/profile')
                    }}
                  >
                    <User size={16} />
                    <span>View Profile</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="profile-menu-item"
                    onClick={() => {
                      setProfileMenuOpen(false)
                      navigate('/settings')
                    }}
                  >
                    <Settings size={16} />
                    <span>Settings</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="profile-menu-item"
                    onClick={() => {
                      toggleTheme()
                      setProfileMenuOpen(false)
                    }}
                  >
                    {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
                    <span>
                      Switch to {theme === 'light' ? 'Dark' : 'Light'} Mode
                    </span>
                  </button>

                  <div className="profile-popover-divider" />

                  <button
                    type="button"
                    role="menuitem"
                    className="profile-menu-item is-danger"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>

      <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
        {mobileBottomItems.map(({ to, label, shortLabel, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            aria-label={label}
            className={({ isActive }) =>
              `mobile-bottom-link ${isActive ? 'is-active' : ''}`
            }
          >
            <Icon size={20} strokeWidth={2} />
            <span>{shortLabel ?? label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default AppLayout

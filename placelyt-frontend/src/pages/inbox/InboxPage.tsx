import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Bell,
  Briefcase,
  CheckCheck,
  CheckCircle2,
  FileCheck2,
  Inbox as InboxIcon,
  Mail,
  MailOpen,
  RefreshCw,
} from 'lucide-react'
import {
  getInboxMessages,
  markAllInboxRead,
  markInboxMessageRead,
} from '../../services/inbox/inboxService'
import type { InboxMessage, InboxMessageType } from '../../types/inbox'
import './InboxPage.css'

type InboxFilter = 'all' | 'unread'

const TYPE_LABELS: Record<InboxMessageType, string> = {
  APPLICATION_SUBMITTED: 'Application',
  APPLICATION_STATUS_UPDATE: 'Status Update',
  RECRUITER_MESSAGE: 'Recruiter',
  DOCUMENT_VERIFICATION: 'Verification',
  PROFILE_NUDGE: 'Profile Tip',
  SYSTEM: 'Placelyt',
}

const formatTimestamp = (iso: string): string => {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return iso
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function InboxPage() {
  const [messages, setMessages] = useState<InboxMessage[]>([])
  const [filter, setFilter] = useState<InboxFilter>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [markingAll, setMarkingAll] = useState(false)
  const [markingId, setMarkingId] = useState<number | null>(null)

  const loadMessages = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getInboxMessages()
      setMessages(data)
    } catch {
      setError('Unable to load your Placelyt Inbox. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadMessages()
  }, [])

  const unreadCount = useMemo(
    () => messages.filter((msg) => !msg.read).length,
    [messages],
  )

  const visibleMessages = useMemo(
    () => (filter === 'unread' ? messages.filter((msg) => !msg.read) : messages),
    [messages, filter],
  )

  const handleMarkRead = async (message: InboxMessage) => {
    if (message.read || markingId !== null) return
    setMarkingId(message.id)
    try {
      const updated = await markInboxMessageRead(message.id)
      setMessages((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      )
      window.dispatchEvent(new CustomEvent('placelyt:inbox-updated'))
    } catch {
      setError('Could not mark message as read.')
    } finally {
      setMarkingId(null)
    }
  }

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return
    setMarkingAll(true)
    try {
      await markAllInboxRead()
      setMessages((prev) => prev.map((item) => ({ ...item, read: true })))
      window.dispatchEvent(new CustomEvent('placelyt:inbox-updated'))
    } catch {
      setError('Could not mark all messages as read.')
    } finally {
      setMarkingAll(false)
    }
  }

  if (loading) {
    return (
      <main className="inbox-page">
        <div className="inbox-header">
          <div>
            <h1 className="inbox-header__title">Placelyt Inbox</h1>
            <p className="inbox-header__subtitle">
              Dual-channel application updates and recruiter messages.
            </p>
          </div>
        </div>
        <div className="inbox-skeleton-list" aria-busy="true">
          <div className="inbox-skeleton-card" />
          <div className="inbox-skeleton-card" />
        </div>
      </main>
    )
  }

  return (
    <main className="inbox-page">
      <header className="inbox-header">
        <div>
          <h1 className="inbox-header__title">Placelyt Inbox</h1>
          <p className="inbox-header__subtitle">
            Recruiter updates and application milestones delivered both here and
            to your email.
          </p>
        </div>

        <div className="inbox-header__actions">
          <button
            type="button"
            className="inbox-btn inbox-btn--ghost"
            onClick={() => void loadMessages()}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <button
            type="button"
            className="inbox-btn inbox-btn--primary"
            onClick={() => void handleMarkAllRead()}
            disabled={unreadCount === 0 || markingAll}
          >
            <CheckCheck size={15} />
            {markingAll ? 'Updating...' : 'Mark all read'}
          </button>
        </div>
      </header>

      <div className="inbox-tabs" role="tablist" aria-label="Inbox filter">
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          className={`inbox-tab ${filter === 'all' ? 'is-active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All Messages
          <span className="inbox-tab__count">{messages.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'unread'}
          className={`inbox-tab ${filter === 'unread' ? 'is-active' : ''}`}
          onClick={() => setFilter('unread')}
        >
          Unread
          <span className="inbox-tab__count">{unreadCount}</span>
        </button>
      </div>

      {error && (
        <div className="inbox-alert" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {visibleMessages.length === 0 ? (
        <div className="inbox-empty">
          <InboxIcon size={30} />
          <h2>
            {filter === 'unread' ? 'All caught up!' : 'Your inbox is empty'}
          </h2>
          <p>
            {filter === 'unread'
              ? 'You have read all your notifications.'
              : 'Application confirmations and recruiter updates will appear here automatically.'}
          </p>
          {filter === 'unread' && messages.length > 0 && (
            <button
              type="button"
              className="inbox-btn inbox-btn--ghost"
              onClick={() => setFilter('all')}
            >
              Show all messages
            </button>
          )}
        </div>
      ) : (
        <section className="inbox-list" aria-label="Inbox messages">
          {visibleMessages.map((msg) => (
            <article
              key={msg.id}
              className={`inbox-card ${msg.read ? 'is-read' : 'is-unread'}`}
            >
              <div className="inbox-card__icon" aria-hidden="true">
                {msg.read ? <MailOpen size={18} /> : <Mail size={18} />}
              </div>

              <div className="inbox-card__body">
                <div className="inbox-card__top">
                  <div className="inbox-card__title-row">
                    {!msg.read && <span className="inbox-unread-dot" />}
                    <h2 className="inbox-card__title">{msg.title}</h2>
                  </div>
                  <span className="inbox-card__time">
                    {formatTimestamp(msg.createdAt)}
                  </span>
                </div>

                <div className="inbox-card__meta">
                  <span className="inbox-sender">{msg.senderName}</span>
                  <span className="inbox-type-badge">
                    <Bell size={11} />
                    {TYPE_LABELS[msg.type]}
                  </span>
                  {msg.emailDelivered && (
                    <span className="inbox-email-badge">
                      <CheckCircle2 size={11} />
                      Email sent
                    </span>
                  )}
                </div>

                <p className="inbox-card__text">{msg.body}</p>

                <div className="inbox-card__footer">
                  <div className="inbox-card__links">
                    {msg.relatedApplicationId && (
                      <Link to="/applications" className="inbox-link">
                        <FileCheck2 size={14} />
                        View in My Applications
                      </Link>
                    )}
                    {msg.relatedJobId && (
                      <Link
                        to={`/jobs/${msg.relatedJobId}`}
                        className="inbox-link"
                      >
                        <Briefcase size={14} />
                        View Job
                      </Link>
                    )}
                  </div>

                  {!msg.read && (
                    <button
                      type="button"
                      className="inbox-mark-btn"
                      onClick={() => void handleMarkRead(msg)}
                      disabled={markingId === msg.id}
                    >
                      {markingId === msg.id ? 'Marking...' : 'Mark as read'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  )
}

export default InboxPage

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  Briefcase,
  Compass,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react'
import {
  getAdvisorStarters,
  sendAdvisorMessage,
} from '../../services/advisor/advisorService'
import type {
  AdvisorChatTurn,
  AdvisorGroundedSource,
  AdvisorRoadmapStage,
} from '../../types/advisor'
import './CareerAdvisorPage.css'

interface AdvisorMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  groundedSources?: AdvisorGroundedSource[]
  roadmapStages?: AdvisorRoadmapStage[]
  suggestedFollowUps?: string[]
  isError?: boolean
}

const DEFAULT_STARTERS = [
  'Which open roles best match my current skills right now?',
  'Build a step-by-step roadmap to reach 100% readiness for my top career track.',
  'Which 2 high-signal skills should I learn next to unlock more placements?',
  'How should I position my current tech stack for upcoming interviews?',
]

function CareerAdvisorPage() {
  const [messages, setMessages] = useState<AdvisorMessage[]>([])
  const [starters, setStarters] = useState<string[]>(DEFAULT_STARTERS)
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let active = true
    getAdvisorStarters()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setStarters(data)
        }
      })
      .catch(() => {
        // Keep default starters silently
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending])

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim()
    if (!text || isSending) return

    const userMsg: AdvisorMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
    }

    const historyPayload: AdvisorChatTurn[] = messages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [...prev, userMsg])
    if (!rawText) {
      setInput('')
    }
    setIsSending(true)

    try {
      const response = await sendAdvisorMessage(text, historyPayload)
      const assistantMsg: AdvisorMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        groundedSources: response.groundedSources,
        roadmapStages: response.roadmapStages,
        suggestedFollowUps: response.suggestedFollowUps,
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch (err) {
      console.error('Advisor request failed:', err)
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            "I couldn't reach the Career Advisor right now. Please try again in a moment.",
          isError: true,
        },
      ])
    } finally {
      setIsSending(false)
    }
  }

  const handleReset = () => {
    setMessages([])
    setInput('')
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSend()
    }
  }

  return (
    <main className="advisor-page">
      <header className="advisor-header">
        <div>
          <h1>AI Career Advisor</h1>
          <p>
            Ask anything about your eligible jobs, skill gaps, or a step-by-step
            roadmap—grounded directly in your live Placelyt profile.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            className="advisor-reset-btn"
            onClick={handleReset}
            disabled={isSending}
          >
            <RotateCcw size={15} />
            New Chat
          </button>
        )}
      </header>

      <section className="advisor-shell glass-surface" aria-label="Career Advisor Chat">
        <div className="advisor-messages">
          {messages.length === 0 ? (
            <div className="advisor-empty">
              <div className="advisor-empty-icon">
                <Bot size={26} />
              </div>
              <h2>Your grounded placement copilot</h2>
              <p>
                Every answer pulls from your verified skills, eligible open
                roles, and career tracks—never generic guesswork.
              </p>

              <div className="advisor-starters">
                {starters.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="advisor-starter-chip"
                    onClick={() => void handleSend(prompt)}
                  >
                    <Sparkles size={14} />
                    <span>{prompt}</span>
                    <ArrowRight size={14} className="advisor-starter-arrow" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <article
                key={msg.id}
                className={`advisor-msg advisor-msg--${msg.role} ${msg.isError ? 'is-error' : ''}`}
              >
                <div className="advisor-msg-avatar" aria-hidden="true">
                  {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                </div>

                <div className="advisor-msg-body">
                  <div className="advisor-msg-text">{msg.content}</div>

                  {msg.roadmapStages && msg.roadmapStages.length > 0 && (
                    <div
                      className="advisor-roadmap-grid"
                      aria-label="Career progression roadmap"
                    >
                      {msg.roadmapStages.map((stage) => (
                        <div className="advisor-roadmap-card" key={stage.stage}>
                          <span className="advisor-roadmap-stage">
                            {stage.stage}
                          </span>
                          <h3>{stage.title}</h3>
                          <p>{stage.focus}</p>
                          {stage.skills.length > 0 && (
                            <ul className="advisor-roadmap-skills">
                              {stage.skills.map((skill) => (
                                <li key={skill}>{skill}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.groundedSources && msg.groundedSources.length > 0 && (
                    <div className="advisor-sources">
                      <span className="advisor-sources-label">
                        Grounded in your Placelyt data
                      </span>
                      <div className="advisor-sources-list">
                        {msg.groundedSources.map((src) => (
                          <Link
                            key={`${src.entityType}-${src.entityId}`}
                            to={src.route}
                            className="advisor-source-chip"
                          >
                            {src.entityType === 'JOB' ? (
                              <Briefcase size={13} />
                            ) : (
                              <Compass size={13} />
                            )}
                            <span className="advisor-source-title">
                              {src.title}
                            </span>
                            {src.subtitle && (
                              <span className="advisor-source-sub">
                                {src.subtitle}
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {msg.suggestedFollowUps &&
                    msg.suggestedFollowUps.length > 0 && (
                      <div className="advisor-followups">
                        {msg.suggestedFollowUps.map((followUp) => (
                          <button
                            key={followUp}
                            type="button"
                            className="advisor-followup-btn"
                            disabled={isSending}
                            onClick={() => void handleSend(followUp)}
                          >
                            {followUp}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              </article>
            ))
          )}

          {isSending && (
            <div className="advisor-msg advisor-msg--assistant advisor-thinking">
              <div className="advisor-msg-avatar" aria-hidden="true">
                <Bot size={16} />
              </div>
              <div className="advisor-msg-body">
                <span className="advisor-thinking-text">
                  <Loader2 size={15} className="advisor-spin" />
                  Retrieving your profile, jobs &amp; career tracks...
                </span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form
          className="advisor-composer"
          onSubmit={(e) => {
            e.preventDefault()
            void handleSend()
          }}
        >
          <textarea
            className="advisor-input"
            rows={1}
            placeholder="Ask about your best job matches, missing skills, or a 4-stage roadmap..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
          />
          <button
            type="submit"
            className="advisor-send-btn"
            disabled={isSending || !input.trim()}
            aria-label="Send message"
          >
            {isSending ? (
              <Loader2 size={17} className="advisor-spin" />
            ) : (
              <Send size={17} />
            )}
          </button>
        </form>
      </section>
    </main>
  )
}

export default CareerAdvisorPage

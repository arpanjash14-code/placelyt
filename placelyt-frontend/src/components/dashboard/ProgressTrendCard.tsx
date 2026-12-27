import { useMemo, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ProgressSnapshot } from '../../types/progress'
import './ProgressTrendCard.css'

type TrendMode = 'readiness' | 'activity'

interface ProgressTrendCardProps {
  snapshots: ProgressSnapshot[]
}

const formatShortDate = (isoDate: string): string => {
  const parsed = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

const formatDelta = (delta: number, suffix = ''): string => {
  const rounded = Math.round(delta * 10) / 10
  if (rounded > 0) return `+${rounded}${suffix}`
  if (rounded < 0) return `${rounded}${suffix}`
  return `0${suffix}`
}

export function ProgressTrendCard({ snapshots }: ProgressTrendCardProps) {
  const [mode, setMode] = useState<TrendMode>('readiness')

  const chartData = useMemo(
    () =>
      snapshots.map((snap) => ({
        date: formatShortDate(snap.snapshotDate),
        readiness: Math.round(snap.averageCareerReadiness * 10) / 10,
        completeness: Math.round(snap.profileCompleteness * 10) / 10,
        skills: snap.skillsCount,
        applications: snap.applicationsCount,
        savedJobs: snap.savedJobsCount,
      })),
    [snapshots],
  )

  const summary = useMemo(() => {
    if (snapshots.length === 0) return null
    const first = snapshots[0]
    const latest = snapshots[snapshots.length - 1]
    return {
      hasTrend: snapshots.length >= 2,
      latest,
      readinessDelta: latest.averageCareerReadiness - first.averageCareerReadiness,
      skillsDelta: latest.skillsCount - first.skillsCount,
      appsDelta: latest.applicationsCount - first.applicationsCount,
    }
  }, [snapshots])

  if (!summary) {
    return null
  }

  return (
    <section
      className="bento-card progress-trend-card"
      aria-label="Progress over time"
    >
      <div className="progress-trend-header">
        <div>
          <div className="header-with-icon">
            <TrendingUp size={17} className="accent-blue" />
            <h3>Progress Over Time</h3>
          </div>
          <p className="card-caption">
            {summary.hasTrend
              ? `Tracking ${snapshots.length} daily snapshots from ${formatShortDate(snapshots[0].snapshotDate)} to today`
              : "Today's baseline recorded — check back as you add skills and apply to see your trend"}
          </p>
        </div>

        <div className="progress-trend-controls">
          {summary.hasTrend && (
            <div className="progress-delta-row">
              <span
                className={`progress-delta-pill ${summary.readinessDelta >= 0 ? 'is-positive' : 'is-negative'}`}
              >
                Readiness {formatDelta(summary.readinessDelta, '%')}
              </span>
              <span
                className={`progress-delta-pill ${summary.skillsDelta >= 0 ? 'is-positive' : 'is-negative'}`}
              >
                Skills {formatDelta(summary.skillsDelta)}
              </span>
            </div>
          )}

          <div
            className="progress-mode-switch"
            role="tablist"
            aria-label="Progress chart metric"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'readiness'}
              className={`progress-mode-btn ${mode === 'readiness' ? 'is-active' : ''}`}
              onClick={() => setMode('readiness')}
            >
              Readiness &amp; Profile
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'activity'}
              className={`progress-mode-btn ${mode === 'activity' ? 'is-active' : ''}`}
              onClick={() => setMode('activity')}
            >
              Skills &amp; Activity
            </button>
          </div>
        </div>
      </div>

      {summary.hasTrend ? (
        <>
          <div className="progress-chart-wrap">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradBlue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradTeal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-color)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={mode === 'readiness' ? [0, 100] : [0, 'auto']}
                  allowDecimals={false}
                  tickFormatter={(v: number) =>
                    mode === 'readiness' ? `${v}%` : `${v}`
                  }
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                  }}
                  labelStyle={{
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                    marginBottom: '4px',
                  }}
                  formatter={(value, name) => {
                    if (mode === 'readiness') {
                      const label =
                        name === 'readiness'
                          ? 'Avg Career Readiness'
                          : 'Profile Completeness'
                      return [`${value}%`, label]
                    }
                    const label =
                      name === 'skills'
                        ? 'Skills Added'
                        : name === 'applications'
                          ? 'Applications'
                          : 'Saved Jobs'
                    return [value, label]
                  }}
                />
                {mode === 'readiness' ? (
                  <>
                    <Area
                      type="monotone"
                      dataKey="readiness"
                      stroke="#2563eb"
                      strokeWidth={2.2}
                      fill="url(#gradBlue)"
                      dot={{ r: 3.5, fill: '#2563eb' }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="completeness"
                      stroke="#14b8a6"
                      strokeWidth={2}
                      fill="url(#gradTeal)"
                      dot={{ r: 3, fill: '#14b8a6' }}
                      activeDot={{ r: 5 }}
                    />
                  </>
                ) : (
                  <>
                    <Area
                      type="monotone"
                      dataKey="skills"
                      stroke="#2563eb"
                      strokeWidth={2.2}
                      fill="url(#gradBlue)"
                      dot={{ r: 3.5, fill: '#2563eb' }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="applications"
                      stroke="#14b8a6"
                      strokeWidth={2}
                      fill="url(#gradTeal)"
                      dot={{ r: 3, fill: '#14b8a6' }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="savedJobs"
                      stroke="#60a5fa"
                      strokeWidth={1.8}
                      fill="none"
                      dot={{ r: 2.5, fill: '#60a5fa' }}
                      activeDot={{ r: 4.5 }}
                    />
                  </>
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="progress-legend" aria-hidden="true">
            {mode === 'readiness' ? (
              <>
                <span className="progress-legend__item">
                  <span className="progress-dot progress-dot--blue" />
                  Avg Career Readiness
                </span>
                <span className="progress-legend__item">
                  <span className="progress-dot progress-dot--teal" />
                  Profile Completeness
                </span>
              </>
            ) : (
              <>
                <span className="progress-legend__item">
                  <span className="progress-dot progress-dot--blue" />
                  Skills Added
                </span>
                <span className="progress-legend__item">
                  <span className="progress-dot progress-dot--teal" />
                  Applications
                </span>
                <span className="progress-legend__item">
                  <span className="progress-dot progress-dot--sky" />
                  Saved Jobs
                </span>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="progress-baseline-strip">
          <div className="progress-baseline-metric">
            <span>Avg Readiness</span>
            <strong>{Math.round(summary.latest.averageCareerReadiness)}%</strong>
          </div>
          <div className="progress-baseline-metric">
            <span>Profile Complete</span>
            <strong>{Math.round(summary.latest.profileCompleteness)}%</strong>
          </div>
          <div className="progress-baseline-metric">
            <span>Skills</span>
            <strong>{summary.latest.skillsCount}</strong>
          </div>
          <div className="progress-baseline-metric">
            <span>Applications</span>
            <strong>{summary.latest.applicationsCount}</strong>
          </div>
          <div className="progress-baseline-metric">
            <span>Saved Jobs</span>
            <strong>{summary.latest.savedJobsCount}</strong>
          </div>
        </div>
      )}
    </section>
  )
}

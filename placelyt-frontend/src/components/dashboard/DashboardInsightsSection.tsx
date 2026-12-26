import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  Flag,
  ListChecks,
  Sparkles,
  Target,
} from 'lucide-react'

import type { StudentProfile } from '../../types/studentProfile'
import type { Job } from '../../types/job'
import type { JobRecommendation } from '../../types/recommendation'
import type { UserSkill } from '../../types/userSkill'
import type { Application, ApplicationStatus } from '../../types/application'
import type { CareerPath } from '../../types/career'

import './DashboardInsightsSection.css'

interface DashboardInsightsSectionProps {
  profile: StudentProfile | null
  jobs: Job[]
  recommendations: JobRecommendation[]
  skills: UserSkill[]
  applications: Application[]
  careerPaths: CareerPath[]
}

interface NextStepItem {
  id: string
  title: string
  detail: string
  priority: 'high' | 'medium' | 'done'
  priorityLabel: string
  to: string
  cta: string
}

interface MilestoneItem {
  id: string
  title: string
  subtitle: string
  badge: string
  tone: 'info' | 'warning' | 'success'
  to: string
}

interface ActivityItem {
  id: string
  title: string
  detail: string
  when: string
  tone: 'info' | 'warning' | 'success' | 'danger' | 'muted'
  to: string
}

type RightTab = 'milestones' | 'activity'

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  APPLIED: 'Applied',
  UNDER_REVIEW: 'In Review',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW: 'Interview',
  OFFERED: 'Offered',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
}

const STATUS_TONE: Record<
  ApplicationStatus,
  'info' | 'warning' | 'success' | 'danger' | 'muted'
> = {
  APPLIED: 'info',
  UNDER_REVIEW: 'info',
  SHORTLISTED: 'warning',
  INTERVIEW: 'warning',
  OFFERED: 'success',
  REJECTED: 'danger',
  WITHDRAWN: 'muted',
}

const formatRelativeDate = (isoDate: string): string => {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return 'Recently'

  const diffMs = Date.now() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays <= 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

const formatDeadlineBadge = (
  isoDate: string,
): { label: string; urgent: boolean } | null => {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return null

  const now = new Date()
  const diffDays = Math.ceil(
    (date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
  )

  if (diffDays < 0) return null
  if (diffDays === 0) return { label: 'Due today', urgent: true }
  if (diffDays === 1) return { label: '1 day left', urgent: true }
  if (diffDays <= 7) return { label: `${diffDays} days left`, urgent: true }

  const formatted = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(date)
  return { label: `Closes ${formatted}`, urgent: false }
}

export function DashboardInsightsSection({
  profile,
  jobs,
  recommendations,
  skills,
  applications,
  careerPaths,
}: DashboardInsightsSectionProps) {
  const [activeTab, setActiveTab] = useState<RightTab>('milestones')

  const appliedJobIds = useMemo(
    () =>
      new Set(
        applications
          .filter((app) => app.status !== 'WITHDRAWN')
          .map((app) => app.jobId),
      ),
    [applications],
  )

  const topCareerPath = useMemo(() => {
    if (careerPaths.length === 0) return null
    return [...careerPaths].sort((a, b) => b.readinessScore - a.readinessScore)[0]
  }, [careerPaths])

  // 7.8.3 Deterministic Next Steps
  const nextSteps = useMemo<NextStepItem[]>(() => {
    const items: NextStepItem[] = []

    const hasCoreProfile = Boolean(
      profile?.degree && profile?.branch && profile?.cgpa != null,
    )
    if (!hasCoreProfile) {
      items.push({
        id: 'complete-profile',
        title: 'Complete your academic profile',
        detail:
          'Add degree, branch, and CGPA to unlock accurate eligibility checks.',
        priority: 'high',
        priorityLabel: 'Priority',
        to: '/profile',
        cta: 'Update profile',
      })
    }

    if (skills.length < 5) {
      items.push({
        id: 'add-skills',
        title: `Add ${5 - skills.length} more core skill${5 - skills.length === 1 ? '' : 's'}`,
        detail: `You currently have ${skills.length} skill${skills.length === 1 ? '' : 's'} listed. Aim for at least 5 for stronger job matches.`,
        priority: 'high',
        priorityLabel: 'Priority',
        to: '/profile',
        cta: 'Add skills',
      })
    }

    const activeInterview = applications.find(
      (app) => app.status === 'INTERVIEW' || app.status === 'SHORTLISTED',
    )
    if (activeInterview) {
      items.push({
        id: `prep-${activeInterview.id}`,
        title: `Prepare for ${activeInterview.companyName}`,
        detail: `${activeInterview.jobTitle} is currently in ${STATUS_LABELS[activeInterview.status]} stage.`,
        priority: 'high',
        priorityLabel: 'Active',
        to: '/applications',
        cta: 'Track status',
      })
    }

    const topUnappliedEligible = [...recommendations]
      .filter((rec) => rec.eligible && !appliedJobIds.has(rec.jobId))
      .sort((a, b) => b.matchScore - a.matchScore)[0]

    if (topUnappliedEligible) {
      items.push({
        id: `apply-${topUnappliedEligible.jobId}`,
        title: `Apply to ${topUnappliedEligible.jobTitle}`,
        detail: `${Math.round(topUnappliedEligible.matchScore)}% match at ${topUnappliedEligible.companyName} — you meet all eligibility criteria.`,
        priority: 'medium',
        priorityLabel: 'Recommended',
        to: `/jobs/${topUnappliedEligible.jobId}`,
        cta: 'View role',
      })
    }

    if (topCareerPath && topCareerPath.missingSkills.length > 0) {
      const topGaps = topCareerPath.missingSkills.slice(0, 2).join(', ')
      items.push({
        id: `gap-${topCareerPath.careerPathId}`,
        title: `Close skill gap for ${topCareerPath.careerPathName}`,
        detail: `Focus next on ${topGaps} to push readiness above ${Math.round(topCareerPath.readinessScore)}%.`,
        priority: 'medium',
        priorityLabel: 'Growth',
        to: `/career/${topCareerPath.careerPathId}`,
        cta: 'Open roadmap',
      })
    }

    if (items.length === 0) {
      items.push({
        id: 'all-set',
        title: 'Your workspace is in great shape',
        detail:
          'Explore newly posted openings or review your career roadmap for stretch goals.',
        priority: 'done',
        priorityLabel: 'On track',
        to: '/jobs',
        cta: 'Browse jobs',
      })
    }

    return items.slice(0, 3)
  }, [
    profile,
    skills.length,
    applications,
    recommendations,
    appliedJobIds,
    topCareerPath,
  ])

  // 7.8.7 Upcoming Milestones (deduplicated against already-applied deadlines)
  const upcomingMilestones = useMemo<MilestoneItem[]>(() => {
    const items: MilestoneItem[] = []

    const stageMilestones = applications
      .filter(
        (app) =>
          app.status === 'INTERVIEW' ||
          app.status === 'SHORTLISTED' ||
          app.status === 'OFFERED',
      )
      .slice(0, 2)

    for (const app of stageMilestones) {
      items.push({
        id: `app-milestone-${app.id}`,
        title: app.jobTitle,
        subtitle: app.companyName,
        badge: STATUS_LABELS[app.status],
        tone: app.status === 'OFFERED' ? 'success' : 'warning',
        to: '/applications',
      })
    }

    const upcomingDeadlines = jobs
      .filter(
        (job) =>
          job.status === 'OPEN' &&
          job.applicationDeadline &&
          !appliedJobIds.has(job.id),
      )
      .map((job) => ({
        job,
        deadline: formatDeadlineBadge(job.applicationDeadline as string),
        ts: new Date(job.applicationDeadline as string).getTime(),
      }))
      .filter((entry) => entry.deadline !== null)
      .sort((a, b) => a.ts - b.ts)
      .slice(0, 2)

    for (const entry of upcomingDeadlines) {
      if (!entry.deadline) continue
      items.push({
        id: `deadline-${entry.job.id}`,
        title: entry.job.title,
        subtitle: `${entry.job.companyName} · Open drive`,
        badge: entry.deadline.label,
        tone: entry.deadline.urgent ? 'warning' : 'info',
        to: `/jobs/${entry.job.id}`,
      })
    }

    if (
      topCareerPath &&
      topCareerPath.readinessScore < 100 &&
      items.length < 3
    ) {
      const targetScore = Math.min(
        100,
        Math.ceil((topCareerPath.readinessScore + 15) / 10) * 10,
      )
      items.push({
        id: `career-target-${topCareerPath.careerPathId}`,
        title: `Reach ${targetScore}% readiness`,
        subtitle: `${topCareerPath.careerPathName} · ${topCareerPath.missingSkills.length} gap${topCareerPath.missingSkills.length === 1 ? '' : 's'} left`,
        badge: `${Math.round(topCareerPath.readinessScore)}% now`,
        tone: 'info',
        to: `/career/${topCareerPath.careerPathId}`,
      })
    }

    return items.slice(0, 3)
  }, [applications, jobs, appliedJobIds, topCareerPath])

  // 7.8.8 Recent Activity
  const recentActivity = useMemo<ActivityItem[]>(() => {
    const items: ActivityItem[] = [...applications]
      .sort(
        (a, b) =>
          new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime(),
      )
      .slice(0, 3)
      .map((app) => ({
        id: `act-app-${app.id}`,
        title: `${STATUS_LABELS[app.status]} · ${app.jobTitle}`,
        detail: app.companyName,
        when: formatRelativeDate(app.appliedAt),
        tone: STATUS_TONE[app.status],
        to: `/jobs/${app.jobId}`,
      }))

    if (items.length < 3 && skills.length > 0) {
      const latestSkill = skills[skills.length - 1]
      items.push({
        id: `act-skill-${latestSkill.id}`,
        title: `Skill tracked · ${latestSkill.skillName}`,
        detail: latestSkill.proficiency
          ? `Proficiency: ${latestSkill.proficiency}`
          : 'Added to your student profile',
        when: 'Profile',
        tone: 'success',
        to: '/profile',
      })
    }

    if (items.length < 3 && topCareerPath) {
      items.push({
        id: `act-career-${topCareerPath.careerPathId}`,
        title: `Top path · ${topCareerPath.careerPathName}`,
        detail: `${Math.round(topCareerPath.readinessScore)}% current readiness`,
        when: 'Career',
        tone: 'info',
        to: `/career/${topCareerPath.careerPathId}`,
      })
    }

    return items.slice(0, 3)
  }, [applications, skills, topCareerPath])

  return (
    <section
      className="bento-insights-grid"
      aria-label="Actionable insights and milestones"
    >
      {/* 7.8.3 Your Next Steps */}
      <article className="bento-card insights-card">
        <div className="card-header">
          <div className="header-with-icon">
            <ListChecks size={17} className="accent-blue" />
            <h3>Your Next Steps</h3>
          </div>
          <span className="insights-count-pill">
            {nextSteps.length} {nextSteps.length === 1 ? 'action' : 'actions'}
          </span>
        </div>

        <div className="insights-list">
          {nextSteps.map((step) => (
            <Link key={step.id} to={step.to} className="next-step-row">
              <div className="next-step-top">
                <span className={`insight-badge is-${step.priority}`}>
                  {step.priority === 'done' ? (
                    <CheckCircle2 size={12} />
                  ) : (
                    <Target size={12} />
                  )}
                  {step.priorityLabel}
                </span>
                <span className="next-step-cta">
                  {step.cta}
                  <ArrowUpRight size={13} />
                </span>
              </div>
              <strong className="insight-row-title">{step.title}</strong>
              <p className="insight-row-detail">{step.detail}</p>
            </Link>
          ))}
        </div>
      </article>

      {/* 7.8.7 Upcoming Milestones & 7.8.8 Recent Activity (Tabbed) */}
      <article className="bento-card insights-card">
        <div className="card-header">
          <div className="header-with-icon">
            {activeTab === 'milestones' ? (
              <CalendarClock size={17} className="accent-teal" />
            ) : (
              <Activity size={17} className="accent-blue" />
            )}
            <h3>
              {activeTab === 'milestones'
                ? 'Upcoming Milestones'
                : 'Recent Activity'}
            </h3>
          </div>

          <div
            className="insights-tab-switch"
            role="tablist"
            aria-label="Milestones or Activity"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'milestones'}
              className={activeTab === 'milestones' ? 'is-active' : ''}
              onClick={() => setActiveTab('milestones')}
            >
              Milestones
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'activity'}
              className={activeTab === 'activity' ? 'is-active' : ''}
              onClick={() => setActiveTab('activity')}
            >
              Activity
            </button>
          </div>
        </div>

        {activeTab === 'milestones' ? (
          upcomingMilestones.length > 0 ? (
            <div className="insights-list">
              {upcomingMilestones.map((item) => (
                <Link key={item.id} to={item.to} className="milestone-row">
                  <div className="milestone-icon">
                    <Flag size={14} />
                  </div>
                  <div className="milestone-main">
                    <strong className="insight-row-title">{item.title}</strong>
                    <span className="insight-row-detail">{item.subtitle}</span>
                  </div>
                  <span className={`insight-tone-pill is-${item.tone}`}>
                    {item.badge}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="insights-empty">
              <Sparkles size={18} />
              <p>
                Open drive deadlines, interview stages, and career targets will
                appear here.
              </p>
            </div>
          )
        ) : recentActivity.length > 0 ? (
          <div className="activity-feed">
            {recentActivity.map((item) => (
              <Link key={item.id} to={item.to} className="activity-row">
                <span
                  className={`activity-dot is-${item.tone}`}
                  aria-hidden="true"
                />
                <div className="activity-main">
                  <div className="activity-top">
                    <strong className="insight-row-title">{item.title}</strong>
                    <span className="activity-when">{item.when}</span>
                  </div>
                  <span className="insight-row-detail">{item.detail}</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="insights-empty">
            <FileCheck2 size={18} />
            <p>
              Your recent applications, skill updates, and progress milestones
              will show up here.
            </p>
          </div>
        )}
      </article>
    </section>
  )
}

export default DashboardInsightsSection

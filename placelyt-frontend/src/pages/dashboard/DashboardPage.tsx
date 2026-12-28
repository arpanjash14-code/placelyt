import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Compass,
  FileCheck2,
  RefreshCw,
  Sparkles,
  Wrench,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { useAuth } from '../../context/useAuth'
import { getStudentProfile } from '../../services/student-profile/studentProfileService'
import { getAllJobs } from '../../services/job/jobService'
import { getJobRecommendations } from '../../services/recommendation/recommendationService'
import { getUserSkills } from '../../services/user-skills/userSkillService'
import { getApplicationsByUser } from '../../services/application/applicationService'
import { getCareerPaths } from '../../services/career/careerService'
import { getProgressHistory } from '../../services/progress/progressService'
import { getVerificationSummary } from '../../services/verification/verificationService'

import type { StudentProfile } from '../../types/studentProfile'
import type { Job } from '../../types/job'
import type { JobRecommendation } from '../../types/recommendation'
import type { UserSkill } from '../../types/userSkill'
import type { Application, ApplicationStatus } from '../../types/application'
import type { CareerPath } from '../../types/career'
import type { ProgressSnapshot } from '../../types/progress'

import { VerifiedStudentBadge } from '../../components/common/VerifiedStudentBadge'
import { DashboardInsightsSection } from '../../components/dashboard/DashboardInsightsSection'
import { ProgressTrendCard } from '../../components/dashboard/ProgressTrendCard'

import './DashboardPage.css'

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  APPLIED: 'Applied',
  UNDER_REVIEW: 'In Review',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW: 'Interview',
  OFFERED: 'Offered',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
}

const CHART_COLORS = ['#2563eb', '#14b8a6', '#60a5fa', '#0ea5e9', '#0d9488']

function DashboardPage() {
  const { user } = useAuth()

  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [recommendations, setRecommendations] = useState<JobRecommendation[]>([])
  const [skills, setSkills] = useState<UserSkill[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [careerPaths, setCareerPaths] = useState<CareerPath[]>([])
  const [progressHistory, setProgressHistory] = useState<ProgressSnapshot[]>([])
  const [isVerifiedStudent, setIsVerifiedStudent] = useState(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!user) return

    let isMounted = true

    const fetchDashboard = async () => {
      try {
        setLoading(true)
        setError('')

        const results = await Promise.allSettled([
          getStudentProfile(user.id),
          getAllJobs(),
          getJobRecommendations(user.id),
          getUserSkills(user.id),
          getApplicationsByUser(user.id),
          getCareerPaths(user.id),
          getProgressHistory(),
          getVerificationSummary(),
        ])

        if (!isMounted) return

        const [
          profileResult,
          jobsResult,
          recommendationsResult,
          skillsResult,
          applicationsResult,
          careerPathsResult,
          progressResult,
          verificationResult,
        ] = results

        if (profileResult.status === 'fulfilled') setProfile(profileResult.value)
        if (jobsResult.status === 'fulfilled') setJobs(jobsResult.value)
        if (recommendationsResult.status === 'fulfilled') {
          setRecommendations(recommendationsResult.value)
        }
        if (skillsResult.status === 'fulfilled') setSkills(skillsResult.value)
        if (applicationsResult.status === 'fulfilled') {
          setApplications(applicationsResult.value)
        }
        if (careerPathsResult.status === 'fulfilled') {
          setCareerPaths(careerPathsResult.value)
        }
        if (progressResult.status === 'fulfilled') {
          setProgressHistory(progressResult.value)
        }
        if (verificationResult.status === 'fulfilled') {
          setIsVerifiedStudent(verificationResult.value.verifiedStudent)
        }
      } catch {
        if (isMounted) {
          setError('Unable to load your dashboard. Please try again.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void fetchDashboard()

    return () => {
      isMounted = false
    }
  }, [user, refreshKey])

  const openJobsCount = useMemo(
    () => jobs.filter((job) => job.status === 'OPEN').length,
    [jobs],
  )

  const eligibleMatchesCount = useMemo(
    () => recommendations.filter((rec) => rec.eligible).length,
    [recommendations],
  )

  const topRecommendations = useMemo(
    () =>
      [...recommendations]
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 3),
    [recommendations],
  )

  const applicationPipelineData = useMemo(() => {
    const counts = new Map<ApplicationStatus, number>()
    for (const app of applications) {
      counts.set(app.status, (counts.get(app.status) ?? 0) + 1)
    }

    const activeStatuses: ApplicationStatus[] = [
      'APPLIED',
      'UNDER_REVIEW',
      'SHORTLISTED',
      'INTERVIEW',
      'OFFERED',
    ]

    return activeStatuses.map((status) => ({
      stage: STATUS_LABELS[status],
      count: counts.get(status) ?? 0,
    }))
  }, [applications])

  const readinessChartData = useMemo(() => {
    if (careerPaths.length > 0) {
      return [...careerPaths]
        .sort((a, b) => b.readinessScore - a.readinessScore)
        .slice(0, 5)
        .map((path) => ({
          name:
            path.careerPathName.length > 26
              ? `${path.careerPathName.slice(0, 24)}…`
              : path.careerPathName,
          score: Math.round(path.readinessScore),
        }))
    }

    return topRecommendations.map((rec) => ({
      name:
        rec.jobTitle.length > 26
          ? `${rec.jobTitle.slice(0, 24)}…`
          : rec.jobTitle,
      score: Math.round(rec.matchScore),
    }))
  }, [careerPaths, topRecommendations])

  const recentApplications = useMemo(
    () =>
      [...applications]
        .sort(
          (a, b) =>
            new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime(),
        )
        .slice(0, 3),
    [applications],
  )

  if (!user) {
    return null
  }

  if (loading) {
    return (
      <div className="dashboard-state-card">
        <div className="dashboard-spinner" aria-hidden="true" />
        <p>Loading your placement overview…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="dashboard-state-card dashboard-error" role="alert">
        <p>{error}</p>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setRefreshKey((prev) => prev + 1)}
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-top">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
            <h1 className="dashboard-welcome">Welcome back, {user.name}</h1>
            {isVerifiedStudent && <VerifiedStudentBadge />}
          </div>
          <p className="dashboard-subtitle">
            Track eligibility, applications, and readiness across your target
            roles.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => setRefreshKey((prev) => prev + 1)}
        >
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {!profile && (
        <section className="profile-banner">
          <div>
            <h3>Complete your academic profile</h3>
            <p>
              Add your degree, branch, CGPA, and graduation year to unlock
              accurate eligibility checks and recommendations.
            </p>
          </div>
          <Link to="/profile" className="btn-primary">
            Complete Profile
            <ArrowUpRight size={16} />
          </Link>
        </section>
      )}

      {/* Bento KPI Row */}
      <section className="bento-kpi-grid" aria-label="Placement metrics">
        <article className="bento-card kpi-card">
          <div className="kpi-icon kpi-blue">
            <Briefcase size={18} />
          </div>
          <div>
            <span className="kpi-label">Open Roles</span>
            <strong className="kpi-value">{openJobsCount}</strong>
          </div>
        </article>

        <article className="bento-card kpi-card">
          <div className="kpi-icon kpi-teal">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <span className="kpi-label">Eligible Matches</span>
            <strong className="kpi-value">{eligibleMatchesCount}</strong>
          </div>
        </article>

        <article className="bento-card kpi-card">
          <div className="kpi-icon kpi-sky">
            <FileCheck2 size={18} />
          </div>
          <div>
            <span className="kpi-label">Applications</span>
            <strong className="kpi-value">{applications.length}</strong>
          </div>
        </article>

        <article className="bento-card kpi-card">
          <div className="kpi-icon kpi-navy">
            <Wrench size={18} />
          </div>
          <div>
            <span className="kpi-label">Skills Added</span>
            <strong className="kpi-value">{skills.length}</strong>
          </div>
        </article>
      </section>

      {/* Bento Analytics Row (Phase 8 Merged) */}
      <section className="bento-charts-grid" aria-label="Analytics charts">
        <article className="bento-card chart-card">
          <div className="card-header">
            <div>
              <h3>Application Pipeline</h3>
              <p className="card-caption">Active applications by stage</p>
            </div>
            <Link to="/jobs" className="card-link">
              Browse jobs
            </Link>
          </div>

          {applications.length > 0 ? (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={applicationPipelineData}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border-color)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="stage"
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={false}
                    formatter={(value) => [value, 'Count']}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      color: 'var(--text-primary)',
                    }}
                    labelStyle={{
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      marginBottom: '2px',
                    }}
                    itemStyle={{
                      color: 'var(--status-info-text)',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={42}>
                    {applicationPipelineData.map((entry, idx) => (
                      <Cell
                        key={entry.stage}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">
              <p>No applications tracked yet.</p>
              <Link to="/jobs" className="btn-secondary btn-sm">
                Explore open roles
              </Link>
            </div>
          )}
        </article>

        <article className="bento-card chart-card">
          <div className="card-header">
            <div>
              <h3>
                {careerPaths.length > 0
                  ? 'Career Readiness'
                  : 'Top Role Match Scores'}
              </h3>
              <p className="card-caption">
                {careerPaths.length > 0
                  ? 'Readiness % across target career paths'
                  : 'Highest skill match scores'}
              </p>
            </div>
            <Link to="/career" className="card-link">
              View roadmap
            </Link>
          </div>

          {readinessChartData.length > 0 ? (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={readinessChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border-color)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={155}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={false}
                    formatter={(value) => [`${value}%`, 'Score']}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      color: 'var(--text-primary)',
                    }}
                    labelStyle={{
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      marginBottom: '2px',
                    }}
                  />
                  <Bar
                    dataKey="score"
                    fill="#14b8a6"
                    radius={[0, 6, 6, 0]}
                    barSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">
              <p>Add skills to unlock readiness insights.</p>
              <Link to="/profile" className="btn-secondary btn-sm">
                Update skills
              </Link>
            </div>
          )}
        </article>
      </section>

      {/* Phase 8.3 — Progress Over Time Trend Card */}
      <ProgressTrendCard snapshots={progressHistory} />

      {/* Bento Actionable Insights Row (7.8.3 / 7.8.7 / 7.8.8) */}
      <DashboardInsightsSection
        profile={profile}
        jobs={jobs}
        recommendations={recommendations}
        skills={skills}
        applications={applications}
        careerPaths={careerPaths}
      />

      {/* Bento Content Row */}
      <section className="bento-content-grid">
        <article className="bento-card">
          <div className="card-header">
            <div className="header-with-icon">
              <Sparkles size={17} className="accent-blue" />
              <h3>Top Recommendations</h3>
            </div>
            <Link to="/recommendations" className="card-link">
              View all
            </Link>
          </div>

          {topRecommendations.length > 0 ? (
            <div className="item-list">
              {topRecommendations.map((rec) => (
                <Link
                  to={`/jobs/${rec.jobId}`}
                  key={rec.jobId}
                  className="list-row-link"
                >
                  <div className="list-row-main">
                    <span className="row-title">{rec.jobTitle}</span>
                    <span className="row-meta">{rec.companyName}</span>
                  </div>
                  <span
                    className={`score-pill ${rec.eligible ? 'pill-teal' : 'pill-blue'}`}
                  >
                    {Math.round(rec.matchScore)}%
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="empty-copy">
              No recommendations yet. Add skills and academic details to get
              personalized matches.
            </p>
          )}
        </article>

        <article className="bento-card">
          <div className="card-header">
            <div className="header-with-icon">
              <Compass size={17} className="accent-teal" />
              <h3>Recent Applications</h3>
            </div>
            <Link to="/applications" className="card-link">
              View all
            </Link>
          </div>

          {recentApplications.length > 0 ? (
            <div className="item-list">
              {recentApplications.map((app) => (
                <Link
                  to={`/jobs/${app.jobId}`}
                  key={app.id}
                  className="list-row-link"
                >
                  <div className="list-row-main">
                    <span className="row-title">{app.jobTitle}</span>
                    <span className="row-meta">{app.companyName}</span>
                  </div>
                  <span className="status-pill">
                    {STATUS_LABELS[app.status]}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="empty-copy">
              You haven&apos;t applied to any roles yet. Track your first
              application from the Jobs page.
            </p>
          )}
        </article>
      </section>

      {/* Compact Profile & Skills Summary Strip */}
      <section
        className="bento-card profile-summary-strip"
        aria-label="Academic profile summary"
      >
        <div className="profile-strip-items">
          <span className="profile-strip-item">
            <strong>Academic:</strong>{' '}
            {profile
              ? `${profile.degree || 'Degree —'} · ${profile.branch || 'Branch —'}`
              : 'Profile not set'}
          </span>
          {profile?.cgpa != null && (
            <span className="profile-strip-item">
              <strong>CGPA:</strong> {profile.cgpa}
            </span>
          )}
          {profile?.graduationYear != null && (
            <span className="profile-strip-item">
              <strong>Batch:</strong> {profile.graduationYear}
            </span>
          )}
          <span className="profile-strip-item">
            <strong>Skills:</strong> {skills.length} tracked
          </span>
        </div>

        <Link to="/profile" className="card-link profile-strip-link">
          Manage profile &amp; skills
          <ArrowUpRight size={14} />
        </Link>
      </section>
    </div>
  )
}

export default DashboardPage

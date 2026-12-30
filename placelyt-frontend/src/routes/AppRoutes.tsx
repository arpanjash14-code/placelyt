import { BrowserRouter, Routes, Route } from 'react-router-dom'

import LandingPage from '../pages/landing/LandingPage'
import LoginPage from '../pages/auth/LoginPage'
import RegisterPage from '../pages/auth/RegisterPage'
import RecruiterRegisterPage from '../pages/auth/RecruiterRegisterPage'
import VerifyEmailPage from '../pages/auth/VerifyEmailPage'
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage'
import ResetPasswordPage from '../pages/auth/ResetPasswordPage'
import DashboardPage from '../pages/dashboard/DashboardPage'
import JobsPage from '../pages/jobs/JobsPage'
import JobDetailsPage from '../pages/jobs/JobDetailsPage'
import ApplicationsPage from '../pages/applications/ApplicationsPage'
import InboxPage from '../pages/inbox/InboxPage'
import RecommendationsPage from '../pages/recommendations/RecommendationsPage'
import ProfilePage from '../pages/profile/ProfilePage'
import VerificationPage from '../pages/verification/VerificationPage'
import SettingsPage from '../pages/settings/SettingsPage'
import CareerPage from '../pages/career/CareerPage'
import CareerDetailsPage from '../pages/career/CareerDetailsPage'
import CareerAdvisorPage from '../pages/advisor/CareerAdvisorPage'
import ResumeIntelligencePage from '../pages/resume/ResumeIntelligencePage'
import RecruiterWorkspacePage from '../pages/recruiter/RecruiterWorkspacePage'
import AdminConsolePage from '../pages/admin/AdminConsolePage'
import AppLayout from '../components/layout/AppLayout'
import ProtectedRoute from './ProtectedRoute'

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/recruiter/register" element={<RecruiterRegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Protected routes wrapped in shared AppLayout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/jobs" element={<JobsPage />} />
            <Route path="/jobs/:jobId" element={<JobDetailsPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/inbox" element={<InboxPage />} />
            <Route
              path="/recommendations"
              element={<RecommendationsPage />}
            />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/verification" element={<VerificationPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/career" element={<CareerPage />} />
            <Route
              path="/career/:careerId"
              element={<CareerDetailsPage />}
            />
            <Route path="/advisor" element={<CareerAdvisorPage />} />
            <Route path="/resume" element={<ResumeIntelligencePage />} />
            <Route path="/recruiter" element={<RecruiterWorkspacePage />} />
            <Route path="/admin" element={<AdminConsolePage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default AppRoutes

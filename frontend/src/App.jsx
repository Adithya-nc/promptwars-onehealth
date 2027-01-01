import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import { useUIStore, applyTheme } from './store/uiStore'
import { Spinner } from './components/ui/index'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import Landing from './pages/Landing'

const AppShell = lazy(() => import('./components/layout/AppShell').then(module => ({ default: module.AppShell })))
const DoctorLayout = lazy(() => import('./components/doctor/layout/DoctorLayout').then(module => ({ default: module.DoctorLayout })))
const Login = lazy(() => import('./pages/Auth').then(module => ({ default: module.Login })))
const Register = lazy(() => import('./pages/Auth').then(module => ({ default: module.Register })))
const OTP = lazy(() => import('./pages/Auth').then(module => ({ default: module.OTP })))
const Onboarding = lazy(() => import('./pages/Onboarding'))
const Dashboard = lazy(() => import('./components/dashboard/Dashboard'))
const Passport = lazy(() => import('./components/passport/Passport'))
const SymptomAnalyzer = lazy(() => import('./components/symptom/SymptomAnalyzer'))
const Emergency = lazy(() => import('./components/emergency/Emergency'))
const ReportAnalyzer = lazy(() => import('./components/reports/ReportAnalyzer'))
const Medications = lazy(() => import('./components/medications/Medications'))
const FeedbackAnalytics = lazy(() => import('./components/dashboard/FeedbackAnalytics'))
const HealthReportGenerator = lazy(() => import('./components/dashboard/HealthReportGenerator'))
const Settings = lazy(() => import('./pages/Settings'))
const RiskPrediction = lazy(() => import('./pages/RiskPrediction'))
const DoctorAccess = lazy(() => import('./pages/DoctorAccess'))

// Doctor Portal
const DoctorLogin = lazy(() => import('./pages/doctor/auth/DoctorLogin').then(module => ({ default: module.DoctorLogin })))
const DoctorRegister = lazy(() => import('./pages/doctor/auth/DoctorRegister').then(module => ({ default: module.DoctorRegister })))
const DoctorDashboard = lazy(() => import('./pages/doctor/Dashboard').then(module => ({ default: module.Dashboard })))
const PatientDirectory = lazy(() => import('./pages/doctor/PatientDirectory').then(module => ({ default: module.PatientDirectory })))
const DoctorPatientPassport = lazy(() => import('./pages/doctor/PatientPassport').then(module => ({ default: module.PatientPassport })))
const ActiveConsultation = lazy(() => import('./pages/doctor/ActiveConsultation').then(module => ({ default: module.ActiveConsultation })))
const DoctorAnalytics = lazy(() => import('./pages/doctor/Analytics').then(module => ({ default: module.Analytics })))
const DoctorProfile = lazy(() => import('./pages/doctor/Profile').then(module => ({ default: module.Profile })))

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <Spinner size="lg" />
    </div>
  )
}

// Route guard — redirect to /login if not authenticated
function PrivateRoute() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const user = useAuthStore(s => s.user)
  // In demo/mock mode the user object is set on login; allow access if set
  if (!isAuthenticated && !user) {
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}

export default function App() {
  const theme = useUIStore(s => s.theme)

  useEffect(() => {
    applyTheme(theme)
    if (theme !== 'system') return
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    const update = () => applyTheme('system')
    media?.addEventListener?.('change', update)
    return () => media?.removeEventListener?.('change', update)
  }, [theme])

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-primary)] font-sans flex flex-col transition-colors duration-300">
        <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/otp" element={<OTP />} />
          <Route path="/onboarding" element={<Onboarding />} />

          {/* Doctor Public Routes */}
          <Route path="/doctor/login" element={<DoctorLogin />} />
          <Route path="/doctor/register" element={<DoctorRegister />} />

          {/* Doctor Protected Routes */}
          <Route path="/doctor" element={<DoctorLayout />}>
            <Route path="dashboard" element={<DoctorDashboard />} />
            <Route path="patients" element={<PatientDirectory />} />
            <Route path="patients/:id" element={<DoctorPatientPassport />} />
            <Route path="consultation" element={<Navigate to="/doctor/patients" replace />} />
            <Route path="consultation/:id" element={<ActiveConsultation />} />
            <Route path="analytics" element={<DoctorAnalytics />} />
            <Route path="profile" element={<DoctorProfile />} />
            <Route index element={<Navigate to="/doctor/dashboard" replace />} />
          </Route>

          {/* Protected app routes */}
          <Route element={<PrivateRoute />}>
            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/passport" element={<Passport />} />
              <Route path="/symptoms" element={<SymptomAnalyzer />} />
              <Route path="/emergency" element={<Emergency />} />
              <Route path="/reports" element={<ReportAnalyzer />} />
              <Route path="/medications" element={<Medications />} />
              <Route path="/risk" element={<RiskPrediction />} />
              <Route path="/feedback-analytics" element={<FeedbackAnalytics />} />
              <Route path="/health-report" element={<HealthReportGenerator />} />
              <Route path="/doctor-access" element={<DoctorAccess />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      </ErrorBoundary>
      </div>
    </BrowserRouter>
  )
}

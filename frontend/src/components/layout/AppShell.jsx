import '../../styles/portal.css'
import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sidebar, BottomNav } from './Sidebar'
import { Header } from './Header'
import { ToastContainer } from '../ui/Toast'
import { HealthcareBackground } from './HealthcareBackground'

const PAGE_TITLES = {
  '/dashboard':          { title: 'Dashboard',             subtitle: 'Your health at a glance' },
  '/passport':           { title: 'Health Passport',        subtitle: 'Your complete medical history' },
  '/symptoms':           { title: 'Symptom Check',       subtitle: 'Guidance for your next steps' },
  '/emergency':          { title: 'Emergency Card',         subtitle: 'Critical information for first responders' },
  '/reports':            { title: 'Report Analyzer',        subtitle: 'AI analysis of your lab reports' },
  '/medications':        { title: 'Medications',            subtitle: 'Track and manage your prescriptions' },
  '/risk':               { title: 'Risk Prediction',        subtitle: 'Explore how habits affect risk' },
  '/feedback-analytics': { title: 'Visit feedback',    subtitle: 'Share your experience' },
  '/health-report':      { title: 'AI Health Report',      subtitle: 'Generate your comprehensive health report' },
  '/doctor-access':      { title: 'Doctor Access',         subtitle: 'Manage healthcare provider permissions & consent' },
  '/settings':           { title: 'Settings',              subtitle: 'Manage your account and preferences' },
}

export function AppShell({ title: propTitle, subtitle: propSubtitle }) {
  const location = useLocation()
  const info = PAGE_TITLES[location.pathname] || {}
  const title = propTitle || info.title || 'oneHealth'
  const subtitle = propSubtitle || info.subtitle || ''

  return (
    <div className="portal flex h-dvh bg-[var(--color-background)] overflow-hidden relative">
      {/* Healthcare Clinical Themed Background */}
      <HealthcareBackground variant="app" />

      {/* Sidebar — desktop only */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden relative z-10">
        <Header title={title} subtitle={subtitle} />
        <main key={location.pathname} className="flex-1 overflow-y-auto mb-[calc(4rem+env(safe-area-inset-bottom))] md:mb-0">
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="h-full"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <BottomNav />

      {/* Global toast container */}
      <ToastContainer />
    </div>
  )
}

import { useRef } from 'react'
import Brand from '../ui/Brand'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, BookHeart, Stethoscope, FileSearch,
  Pill, Activity, BarChart3, FileText, Settings,
  ShieldCheck, ChevronLeft, ChevronRight,
  AlertTriangle, Menu, X, LogOut
} from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { useAuthStore } from '../../store/authStore'
import { cn } from '../../utils/formatters'

const PATIENT_NAV = [
  { path: '/dashboard',          label: 'Dashboard',        icon: LayoutDashboard },
  { path: '/passport',           label: 'Health Passport',  icon: BookHeart },
  { path: '/doctor-access',      label: 'Doctor Access',    icon: ShieldCheck },
  { path: '/symptoms',           label: 'Symptom Check',    icon: Stethoscope },
  { path: '/reports',            label: 'Report Analyzer',  icon: FileSearch },
  { path: '/medications',        label: 'Medications',      icon: Pill },
  { path: '/risk',               label: 'Risk Prediction',  icon: Activity },
  { path: '/feedback-analytics', label: 'Visit feedback',      icon: BarChart3 },
  { path: '/health-report',      label: 'AI Health Report', icon: FileText },
]

const BOTTOM_NAV = [
  { path: '/dashboard',  label: 'Home',      icon: LayoutDashboard },
  { path: '/passport',   label: 'Passport',  icon: BookHeart },
  { path: '/symptoms',   label: 'Symptoms',  icon: Stethoscope },
  { path: '/medications',label: 'Meds',      icon: Pill },
  { path: '/emergency',  label: 'Emergency', icon: AlertTriangle, danger: true },
]

function NavItem({ item, collapsed }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.path}
      end={item.path === '/dashboard'}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) => cn(
        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group relative',
        isActive
          ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 font-semibold'
          : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text-primary)]',
        collapsed && 'justify-center px-0'
      )}
    >
      <Icon size={18} className="flex-shrink-0" aria-hidden="true" />
      <AnimatePresence>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden whitespace-nowrap"
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>

    </NavLink>
  )
}

export function Sidebar() {
  const collapsed = useUIStore(s => s.sidebarCollapsed)
  const toggleSidebar = useUIStore(s => s.toggleSidebar)
  const logout = useAuthStore(s => s.logout)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <motion.aside
      aria-label="Patient portal navigation"
      animate={{ width: collapsed ? 68 : 240 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className="portal-rail hidden md:flex flex-col h-dvh sticky top-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex-shrink-0 z-30"
    >
      <Link to="/dashboard" aria-label="OneHealth dashboard" className={cn('flex items-center h-16 shrink-0 border-b border-[var(--color-border)]', collapsed ? 'justify-center' : 'px-5')}>
        <Brand inverse compact={collapsed} />
      </Link>

      {/* Navigation */}
      <nav aria-label="Patient links" className="flex-1 overflow-y-auto p-3 pt-5 space-y-1">
        {['Overview', 'Health tools'].map((title, i) => (
          <div className="rail-group" key={title}>
            {!collapsed && <p>{title}</p>}
            {(i ? PATIENT_NAV.slice(3) : PATIENT_NAV.slice(0, 3)).map(item => (
              <NavItem key={item.path} item={item} collapsed={collapsed} />
            ))}
          </div>
        ))}

        <div className="my-3 h-px bg-[var(--color-border)]" aria-hidden="true" />

        {/* Emergency Button */}
        <NavLink
          to="/emergency"
          aria-label="Emergency guidance and contacts"
          className={cn(
            'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
            'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 dark:border-red-400/20 dark:bg-red-500/10 dark:text-red-300',
            collapsed && 'justify-center px-0'
          )}
        >
          <AlertTriangle size={18} className="flex-shrink-0" aria-hidden="true" />
          {!collapsed && <span>Emergency</span>}
        </NavLink>

        <div className="rail-spacer" />
        <NavLink
          to="/settings"
          aria-label="Account Settings"
          className={({ isActive }) => cn(
            'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
            isActive
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 font-semibold'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)]',
            collapsed && 'justify-center px-0'
          )}
        >
          <Settings size={18} aria-hidden="true" />
          {!collapsed && <span>Settings</span>}
        </NavLink>

        <button
          onClick={handleLogout}
          aria-label="Sign Out"
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
            'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)] hover:text-red-500',
            collapsed && 'justify-center px-0'
          )}
        >
          <LogOut size={18} aria-hidden="true" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </nav>

      {/* Collapse Toggle */}
      <button
        onClick={toggleSidebar}
        className="m-3 p-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors flex items-center justify-center"
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /> Collapse sidebar</>}
      </button>
    </motion.aside>
  )
}

export function PatientMenu() {
  const menu = useRef(null)
  const close = () => menu.current.close()
  return (
    <>
      <button className="md:hidden p-2 -ml-2" aria-label="Open patient menu" aria-haspopup="dialog" onClick={() => menu.current.showModal()}>
        <Menu size={21} />
      </button>
      <dialog ref={menu} aria-label="Patient menu" className="portal-menu m-auto w-[92vw] max-w-sm max-h-[88dvh] bg-[var(--color-surface)] text-[var(--color-text-primary)] rounded-2xl backdrop:bg-slate-950/50"
        onClick={event => { if (event.target === event.currentTarget) close() }}>
        <div className="p-4">
          <div className="flex justify-between items-center mb-3 px-2">
            <Brand />
            <button onClick={close} className="p-2" aria-label="Close patient menu"><X size={20} /></button>
          </div>
          <nav aria-label="All patient tools" onClick={event => { if (event.target.closest('a')) close() }}>
            {PATIENT_NAV.map(item => <NavItem key={item.path} item={item} />)}
            <NavItem item={{ path: '/settings', label: 'Settings', icon: Settings }} />
          </nav>
        </div>
      </dialog>
    </>
  )
}

// Mobile bottom navigation
export function BottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--color-surface)] border-t border-[var(--color-border)] pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-16">
        {BOTTOM_NAV.map(item => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/dashboard'}
              className={({ isActive }) => cn(
                'flex flex-1 flex-col items-center gap-1 py-1.5 rounded-xl transition-colors text-[11px] font-medium min-w-0',
                item.danger
                  ? isActive ? 'text-red-600' : 'text-red-600 dark:text-red-400'
                  : isActive
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]'
              )}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

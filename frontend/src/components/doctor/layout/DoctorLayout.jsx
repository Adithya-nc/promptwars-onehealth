import '../../../styles/portal.css'
import { useRef } from 'react'
import { Link, Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Users, Stethoscope, BarChart3, Settings, Search, LogOut, Menu, X,
} from 'lucide-react'
import { useAuthStore } from '../../../store/authStore'
import { HealthcareBackground } from '../../layout/HealthcareBackground'
import { ThemeToggle } from '../../layout/ThemeToggle'
import { Avatar } from '../../ui'
import Brand from '../../ui/Brand'

const NAV_LINKS = [
  { name: 'Dashboard', path: '/doctor/dashboard', icon: LayoutDashboard },
  { name: 'Patients', path: '/doctor/patients', icon: Users },
  { name: 'Consultations', path: '/doctor/consultation', icon: Stethoscope },
  { name: 'Analytics', path: '/doctor/analytics', icon: BarChart3 },
  { name: 'Profile', path: '/doctor/profile', icon: Settings },
]

function DoctorNavigation({ close }) {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  return (
    <>
      <div className="flex items-center justify-between px-5 h-16 shrink-0 border-b border-[var(--color-border)]">
        <Link to="/doctor/dashboard" onClick={close}><Brand pro inverse={!close} /></Link>
        {close && <button onClick={close} className="p-2" aria-label="Close doctor menu"><X size={20} /></button>}
      </div>
      <nav aria-label="Doctor tools" className="flex-1 p-4 space-y-1 overflow-y-auto">
        {!close && <div className="rail-caption">Practice</div>}
        {NAV_LINKS.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            onClick={close}
            className={({ isActive }) => `flex items-center gap-3 px-3 py-3 text-sm rounded-xl transition-colors ${isActive
              ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)]'}`}
          >
            <Icon size={19} />{name}
          </NavLink>
        ))}
        {close && <div className="inline-flex p-2"><ThemeToggle /></div>}
      </nav>
      <div className="p-4 border-t border-[var(--color-border)]">
        <div className="flex items-center gap-3 mb-4">
          <Avatar src={user?.avatar} name={user?.name || 'Doctor'} />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{user?.name || 'Doctor'}</p>
            <p className="text-xs text-[var(--color-text-muted)] truncate">
              {user?.doctor_profile?.specialisation || user?.specialization || 'Clinical practice'}
            </p>
          </div>
        </div>
        <button onClick={() => { logout(); navigate('/doctor/login') }}
          className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 rounded-xl">
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </>
  )
}

export function DoctorLayout() {
  const menu = useRef(null)
  const { pathname } = useLocation()
  const title = NAV_LINKS.find(link => pathname.startsWith(link.path))?.name || 'Portal'

  return (
    <div className="portal h-dvh flex relative overflow-hidden">
      <HealthcareBackground variant="doctor" />
      <aside className="portal-rail relative hidden md:flex flex-col w-64 shrink-0 bg-[var(--color-surface)] border-r border-[var(--color-border)]">
        <DoctorNavigation />
      </aside>
      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="portal-bar flex h-16 shrink-0 items-center gap-3 px-4 md:px-7 bg-[var(--color-surface)] border-b border-[var(--color-border)]">
          <button onClick={() => menu.current.showModal()} aria-haspopup="dialog" aria-label="Open doctor menu" className="md:hidden p-2 -ml-2">
            <Menu size={21} />
          </button>
          <dialog ref={menu} className="portal-menu m-auto w-[92vw] max-w-sm max-h-[88dvh] bg-[var(--color-surface)] text-[var(--color-text-primary)] rounded-2xl backdrop:bg-slate-950/50"
            aria-label="Doctor menu" onClick={event => { if (event.target === event.currentTarget) menu.current.close() }}>
            <DoctorNavigation close={() => menu.current.close()} />
          </dialog>
          <div className="portal-location flex-1"><span>Doctor portal</span>{title}</div>
          <Link to="/doctor/patients" aria-label="Find patients" className="flex items-center gap-2 bg-blue-50 text-blue-700 dark:text-blue-300 dark:bg-blue-500/15 rounded-xl p-2.5 text-sm font-semibold">
            <Search size={17} /><span className="hidden sm:inline">Find patients</span>
          </Link>
          <div className="hidden md:block"><ThemeToggle /></div>
        </header>
        <main key={pathname} className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }} className="max-w-7xl mx-auto">
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}

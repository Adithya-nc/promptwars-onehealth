import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, BookHeart, CalendarDays, ChartSpline, Check, ChevronRight,
  FileText, MessageSquare, Pill, ShieldCheck, Stethoscope,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useUserStore } from '../../store/userStore'
import { useAuthStore } from '../../store/authStore'
import { useRecordsStore } from '../../store/recordsStore'
import { useMedicationStore } from '../../store/medicationStore'
import anatomy from '../../assets/anatomy.webp'
import passport from '../../assets/tools/passport.svg'
import heart from '../../assets/tools/heart.svg'
import pills from '../../assets/tools/medications.svg'
import firstAid from '../../assets/tools/emergency.svg'
import './dashboard.css'

const shortcuts = [
  ['/symptoms', 'Check symptoms', 'Explore the 3D map', heart],
  ['/reports', 'Analyze a report', 'Upload a lab report', passport],
  ['/medications', 'Medications', 'Manage your schedule', pills],
  ['/emergency', 'Emergency card', 'Allergies and contacts', firstAid],
]

const metrics = {
  bloodSugar: { label: 'Blood sugar', unit: 'mg/dL', series: [['fasting', 'Fasting']] },
  bloodPressure: { label: 'Blood pressure', unit: 'mmHg', series: [['systolic', 'Systolic'], ['diastolic', 'Diastolic']] },
  weight: { label: 'Weight', unit: 'kg', series: [['value', 'Weight']] },
  cholesterol: { label: 'Cholesterol', unit: 'mg/dL', series: [['total', 'Total']] },
}

function monthLabel(date) {
  const [year, month] = date.split('-')
  return new Date(Number(year), Number(month) - 1).toLocaleDateString('en', { month: 'short', year: '2-digit' })
}

function Trends() {
  const [metric, setMetric] = useState('bloodSugar')
  const data = useRecordsStore(s => s.trends[metric]) || []
  const { unit, series } = metrics[metric]
  const latest = data.at(-1)
  return (
    <section className="oh-panel dash-panel">
      <div className="dash-heading">
        <h2><ChartSpline /> Health trends</h2>
        <span className="sample-tag">Sample data</span>
      </div>
      <div className="metric-list" role="group" aria-label="Health trend">
        {Object.entries(metrics).map(([key, { label }]) => (
          <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>{label}</button>
        ))}
      </div>
      {latest ? (
        <>
          <div className="latest-reading" aria-live="polite">
            <strong>{series.map(([key]) => latest[key]).join('/')}</strong> {unit}
            <span>{monthLabel(latest.date)}</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={data} margin={{ left: -26, right: 14, top: 10 }}>
              <defs>
                <linearGradient id="reading" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#258eff" stopOpacity=".26" />
                  <stop offset="100%" stopColor="#258eff" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="4 4" />
              <XAxis dataKey="date" tickFormatter={monthLabel} tickLine={false} axisLine={false}
                tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} minTickGap={10} dy={6} />
              <YAxis domain={['auto', 'auto']} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} />
              <Tooltip labelFormatter={monthLabel} contentStyle={{ borderRadius: 14, background: 'var(--color-surface)', borderColor: 'var(--color-border)', fontSize: 13 }} />
              {series.map(([key, label], index) => (
                <Area key={key} dataKey={key} name={label} unit={' ' + unit} type="linear"
                  fill={index ? 'none' : 'url(#reading)'} stroke={index ? '#10b89d' : '#287bff'} strokeWidth={3}
                  dot={{ r: 3.5, fill: 'var(--color-surface)', strokeWidth: 2 }} isAnimationActive={false} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </>
      ) : <p>No readings available.</p>}
    </section>
  )
}

function MedicationList() {
  const medications = useMedicationStore(s => s.medications)
  const synced = useMedicationStore(s => s.lastSynced)
  const markTaken = useMedicationStore(s => s.markTaken)
  const undoTaken = useMedicationStore(s => s.undoTaken)
  const active = medications.filter(m => m.status === 'active')
  const taken = active.filter(m => m.taken_today).length
  return (
    <section className="oh-panel dash-panel">
      <div className="dash-heading">
        <h2><Pill /> Today’s medications</h2>
        <Link to="/medications">View all <ChevronRight size={15} /></Link>
      </div>
      {!synced && <p className="sample-notice">Unsynced list. May include sample medications.</p>}
      {active.length > 0 ? (
        <>
          <div className="med-total">{taken} of {active.length} marked taken
            <b>{Math.round(taken / active.length * 100)}%</b>
          </div>
          <progress aria-label="Medications marked taken" value={taken} max={active.length} />
          <ul className="med-list">
            {active.slice(0, 4).map(med => (
              <li key={med.id}>
                <span className="dose-icon"><Pill size={18} /></span>
                <div>
                  <strong>{med.name}</strong>
                  <small>{[med.dosage, med.timing?.join(', ') || med.frequency?.replaceAll('_', ' ')].filter(Boolean).join(' · ')}</small>
                </div>
                <button aria-label={`Mark ${med.name} taken`} aria-pressed={Boolean(med.taken_today)}
                  title={med.taken_today ? 'Undo taken' : 'Mark taken'}
                  onClick={() => med.taken_today ? undoTaken(med.id) : markTaken(med.id)}>
                  {med.taken_today ? <><Check size={14} /> Taken</> : 'Mark taken'}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="dash-empty">
          <img src={pills} alt="" width="64" height="64" />
          <strong>No active medications</strong>
          <Link to="/medications">Manage medications <ArrowRight size={16} /></Link>
        </div>
      )}
    </section>
  )
}

export default function Dashboard() {
  const fetchProfile = useUserStore(s => s.fetchProfile)
  const fetchRecords = useRecordsStore(s => s.fetchRecords)
  const fetchMedications = useMedicationStore(s => s.fetchMedications)
  const profile = useUserStore(s => s.profile)
  const user = useAuthStore(s => s.user)
  useEffect(() => {
    fetchProfile()
    fetchRecords()
    fetchMedications()
  }, [fetchProfile, fetchRecords, fetchMedications])

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = (profile?.name || user?.name || '').trim().split(/\s+/)[0]

  return (
    <div className="page-container dash">
      <section className="dash-welcome">
        <img src={anatomy} alt="" />
        <div>
          <p><CalendarDays size={16} />{now.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
          <h1>{greeting}{firstName && <>, <span>{firstName}</span></>}</h1>
          <div className="welcome-actions">
            <Link to="/passport"><BookHeart size={18} /> Open passport <ArrowRight size={16} /></Link>
            <Link to="/doctor-access"><ShieldCheck size={17} /> Manage access</Link>
          </div>
        </div>
      </section>

      <nav className="dash-tools" aria-label="Quick actions">
        {shortcuts.map(([link, title, text, art]) => (
          <Link key={link} to={link}>
            <img src={art} width="54" height="54" alt="" />
            <span><strong>{title}</strong><small>{text}</small></span>
            <ArrowUpRight size={16} />
          </Link>
        ))}
      </nav>

      <div className="dash-grid"><Trends /><MedicationList /></div>
      <nav className="oh-panel dash-more" aria-label="More health tools">
        <Link to="/health-report"><FileText /> Create a health report <ChevronRight /></Link>
        <Link to="/risk"><Stethoscope /> Explore risk factors <ChevronRight /></Link>
        <Link to="/feedback-analytics"><MessageSquare /> Rate a visit <ChevronRight /></Link>
      </nav>
    </div>
  )
}

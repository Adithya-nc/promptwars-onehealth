import PortalHeading from '../layout/PortalHeading'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { useState, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import {
  Search, Plus, ChevronRight, FileText, Pill,
  Stethoscope, Syringe, Activity,
  UploadCloud, Calendar, User, Building2, StickyNote,
  TrendingUp, TrendingDown, Minus, Sparkles, BookHeart, ShieldCheck,
  Copy
} from 'lucide-react'
import { useRecordsStore, isSampleRecord } from '../../store/recordsStore'
import { useUserStore } from '../../store/userStore'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { RecordTypeBadge } from '../ui/Badge'
import { Avatar, ProgressBar, EmptyState, Alert } from '../ui/index'
import { useToast } from '../ui/Toast'
import { formatDate, getRecordTypeLabel } from '../../utils/formatters'
import { cn } from '../../utils/formatters'

const RECORD_ICONS = {
  report:        <FileText size={18} />,
  prescription:  <Pill size={18} />,
  diagnosis:     <Stethoscope size={18} />,
  vaccination:   <Syringe size={18} />,
  symptom_check: <Activity size={18} />,
  treatment:     <Activity size={18} />,
  followup:      <Calendar size={18} />,
}

const ICON_BG = {
  report:       'bg-blue-100 text-blue-600',
  prescription: 'bg-emerald-100 text-emerald-600',
  diagnosis:    'bg-purple-100 text-purple-600',
  vaccination:  'bg-orange-100 text-orange-600',
  symptom_check:'bg-amber-100 text-amber-600',
  followup:     'bg-slate-100 text-slate-600',
}

// Upload Modal
function UploadModal({ isOpen, onClose }) {
  const [step, setStep] = useState('idle') // idle | uploading | done
  const [files, setFiles] = useState([])
  const [form, setForm] = useState({ type: 'report', date: '', doctor: '', hospital: '', notes: '' })
  const addRecord = useRecordsStore(s => s.addRecord)
  const toast = useToast()

  const onDrop = useCallback((accepted) => {
    setFiles(accepted)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'] },
    maxSize: 20 * 1024 * 1024,
    multiple: false,
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStep('uploading')
    // Simulate upload
    await new Promise(r => setTimeout(r, 1500))

    const currentProfile = useUserStore.getState().profile
    const patientId = currentProfile?.patient_id || 'OH-P-AAAB2C3'

    const newRecord = {
      id: `rec-${Date.now()}`,
      type: form.type,
      date: form.date || new Date().toISOString().split('T')[0],
      title: files[0]?.name || `${getRecordTypeLabel(form.type)} Record`,
      patient_id: patientId,
      metadata: { doctor_name: form.doctor, hospital: form.hospital, notes: form.notes, patient_id: patientId },
      ai_analysis: null,
    }
    addRecord(newRecord)
    setStep('done')
    toast.success('Record Added', 'Your health record has been added to your passport.')
    setTimeout(() => { setStep('idle'); setFiles([]); setForm({ type: 'report', date: '', doctor: '', hospital: '', notes: '' }); onClose() }, 1000)
  }

  const uploading = step === 'uploading'
  const done = step === 'done'

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Health Record" description="Upload a medical record to your Health Passport." size="md">
      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        {/* Record Type */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-[var(--color-text-primary)]">Record Type <span className="text-[var(--color-danger)]">*</span></label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'report', label: 'Lab Report', icon: <FileText size={14} /> },
              { id: 'prescription', label: 'Prescription', icon: <Pill size={14} /> },
              { id: 'diagnosis', label: 'Diagnosis', icon: <Stethoscope size={14} /> },
              { id: 'vaccination', label: 'Vaccination', icon: <Syringe size={14} /> },
              { id: 'treatment', label: 'Treatment', icon: <Activity size={14} /> },
              { id: 'followup', label: 'Follow-Up', icon: <Calendar size={14} /> },
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setForm(f => ({ ...f, type: t.id }))}
                className={cn(
                  'flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-medium transition-all',
                  form.type === t.id
                    ? 'border-[var(--color-primary)] bg-blue-50 text-[var(--color-primary)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
                )}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={cn(
            'relative rounded-xl border-2 border-dashed transition-all cursor-pointer p-8 text-center',
            isDragActive
              ? 'border-[var(--color-primary)] bg-blue-50'
              : files.length
              ? 'border-emerald-300 bg-emerald-50'
              : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)] bg-[var(--color-surface-2)]'
          )}
        >
          <input {...getInputProps()} />
          {files.length ? (
            <div className="flex items-center justify-center gap-3">
              <div className="p-3 rounded-xl bg-emerald-100">
                <FileText size={24} className="text-emerald-600" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">{files[0].name}</p>
                <p className="text-xs text-[var(--color-text-muted)]">{(files[0].size / 1024).toFixed(0)} KB</p>
              </div>
            </div>
          ) : (
            <div>
              <UploadCloud size={36} className="mx-auto mb-3 text-[var(--color-text-muted)]" />
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                {isDragActive ? 'Drop your file here' : 'Drag & drop or click to browse'}
              </p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">PDF, JPG, PNG · Max 20 MB</p>
            </div>
          )}
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-2 gap-4">
          <Input label="Date of Record" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          <Input label="Doctor Name" placeholder="Dr. Smith" value={form.doctor} onChange={e => setForm(f => ({ ...f, doctor: e.target.value }))} />
        </div>
        <Input label="Hospital / Lab" placeholder="City Hospital" value={form.hospital} onChange={e => setForm(f => ({ ...f, hospital: e.target.value }))} />
        <Input label="Notes (Optional)" placeholder="Any additional details..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />

        {/* Upload Progress */}
        {uploading && (
          <div className="space-y-2">
            <ProgressBar value={75} color="primary" label="Uploading..." showPercent />
          </div>
        )}

        {done && (
          <Alert type="success" title="Record saved successfully!">
            Your record has been added to your Health Passport.
          </Alert>
        )}

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1" isLoading={uploading} disabled={done}>
            {done ? 'Saved!' : 'Upload & Save'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// Record Detail Modal
function RecordDetail({ record, isOpen, onClose }) {
  if (!record) return null
  const ai = record.ai_analysis

  const statusConfig = {
    normal:   { label: 'Normal',   color: 'text-emerald-700 bg-emerald-50', icon: <Minus size={12} /> },
    high:     { label: 'High ↑',   color: 'text-red-700 bg-red-50',         icon: <TrendingUp size={12} /> },
    low:      { label: 'Low ↓',    color: 'text-blue-700 bg-blue-50',       icon: <TrendingDown size={12} /> },
    critical: { label: 'Critical', color: 'text-red-900 bg-red-100',        icon: <TrendingUp size={12} /> },
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={record.title} size="lg">
      <div className="p-6 space-y-5">
        {/* Meta */}
        <div className="flex flex-wrap items-center gap-4 p-4 bg-[var(--color-surface-2)] rounded-xl">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 font-mono text-xs font-bold border border-blue-200/60 dark:border-blue-500/20">
            <span className="text-[10px] text-slate-500 uppercase font-sans font-semibold">Patient ID:</span>
            <span>{record.patient_id || record.metadata?.patient_id || 'OH-P-AAAB2C3'}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Calendar size={14} className="text-[var(--color-text-muted)]" />
            <span className="text-[var(--color-text-secondary)]">{formatDate(record.date)}</span>
          </div>
          {record.metadata?.doctor_name && (
            <div className="flex items-center gap-2 text-sm">
              <User size={14} className="text-[var(--color-text-muted)]" />
              <span className="text-[var(--color-text-secondary)]">{record.metadata.doctor_name}</span>
            </div>
          )}
          {record.metadata?.hospital && (
            <div className="flex items-center gap-2 text-sm">
              <Building2 size={14} className="text-[var(--color-text-muted)]" />
              <span className="text-[var(--color-text-secondary)]">{record.metadata.hospital}</span>
            </div>
          )}
          <RecordTypeBadge type={record.type} />
        </div>

        {/* AI Analysis */}
        {ai && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-purple-100">
                <Sparkles size={14} className="text-purple-600" />
              </div>
              <h3 className="font-semibold text-[var(--color-text-primary)]">AI Analysis</h3>
            </div>

            {/* AI Summary */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
              <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">{ai.summary}</p>
            </div>

            {/* Extracted Values Table */}
            {ai.extracted_values?.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Extracted Values</h4>
                <div className="rounded-xl border border-[var(--color-border)] overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--color-surface-2)]">
                      <tr>
                        {['Parameter', 'Your Value', 'Reference Range', 'Status'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      {ai.extracted_values.map((v, i) => {
                        const s = statusConfig[v.status] || statusConfig.normal
                        return (
                          <tr key={i} className="bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)] transition-colors">
                            <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">{v.parameter}</td>
                            <td className="px-4 py-3 font-data font-semibold text-[var(--color-text-primary)]">{v.value} {v.unit}</td>
                            <td className="px-4 py-3 text-[var(--color-text-secondary)]">{v.reference_range}</td>
                            <td className="px-4 py-3">
                              <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold', s.color)}>
                                {s.icon} {s.label}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Suggested Actions */}
            {ai.suggested_actions?.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-[var(--color-text-primary)] mb-2">Suggested Actions</h4>
                <ul className="space-y-2">
                  {ai.suggested_actions.map((action, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[var(--color-text-primary)]">
                      <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-white text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-bold">
                        {i + 1}
                      </span>
                      {action}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {record.metadata?.notes && (
          <div className="p-4 bg-[var(--color-surface-2)] rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <StickyNote size={14} className="text-[var(--color-text-muted)]" />
              <span className="text-sm font-medium text-[var(--color-text-secondary)]">Notes</span>
            </div>
            <p className="text-sm text-[var(--color-text-primary)]">{record.metadata.notes}</p>
          </div>
        )}

        {record.type === 'report' && (
          <Link to="/reports" className="inline-flex items-center gap-2 font-semibold text-[var(--color-primary)]">
            <Sparkles size={16} /> Open report analyzer
          </Link>
        )}
      </div>
    </Modal>
  )
}

// Timeline Card
function TimelineCard({ record, onClick, index }) {
  const iconBg = ICON_BG[record.type] || 'bg-slate-100 text-slate-600'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3 }}
      onClick={() => onClick(record)}
      className="flex items-start gap-4 p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] cursor-pointer hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5 transition-all duration-200 group"
    >
      <div className={cn('p-2.5 rounded-xl flex-shrink-0', iconBg)}>
        {RECORD_ICONS[record.type]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mb-1">
          <h3 className="font-semibold text-[var(--color-text-primary)] text-sm truncate">{record.title}</h3>
          <RecordTypeBadge type={record.type} />
          {record.ai_analysis && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
              <Sparkles size={8} /> AI Analyzed
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-x-3 text-xs text-[var(--color-text-muted)]">
          <span>{formatDate(record.date)}</span>
          {record.metadata?.doctor_name && <span>· {record.metadata.doctor_name}</span>}
          {record.metadata?.hospital && <span>· {record.metadata.hospital}</span>}
        </div>
        {record.ai_analysis?.summary && (
          <p className="text-xs text-[var(--color-text-secondary)] mt-1 line-clamp-2">{record.ai_analysis.summary}</p>
        )}
      </div>
      <ChevronRight size={16} className="text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] flex-shrink-0 mt-1" />
    </motion.div>
  )
}

function PassportOverview({ profile, records, filters }) {
  const user = useAuthStore(s => s.user)
  const name = profile?.name || user?.name || 'Patient'
  const patientId = profile?.patient_id || user?.patient_id
  const toast = useToast()

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(patientId)
      toast.success('Patient ID copied')
    } catch {
      toast.error('Copy unavailable', 'Select and copy the ID manually.')
    }
  }

  return (
    <section className="passport-overview">
      <div>
        <div className="flex items-center gap-4 min-w-0">
          <Avatar name={name} src={profile?.avatar || user?.avatar} size="xl" />
          <div className="min-w-0 break-words">
            <h2>{name}</h2>
            <p>{profile?.email || user?.email}</p>
            {patientId && (
              <button type="button" onClick={copyId} aria-label={`Copy patient ID ${patientId}`}>
                {patientId} <Copy size={14} />
              </button>
            )}
          </div>
        </div>
        <Link className="portal-link" to="/doctor-access"><ShieldCheck size={17} /> Manage access</Link>
      </div>
      <dl>
        {filters.slice(1).map(({ label, value }) => (
          <div key={value}>
            <dt>{label}</dt>
            <dd>{records.filter(record => record.type === value).length}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function Passport() {
  const activeFilter = useRecordsStore(s => s.activeFilter)
  const searchQuery = useRecordsStore(s => s.searchQuery)
  const getFilteredRecords = useRecordsStore(s => s.getFilteredRecords)
  const setFilter = useRecordsStore(s => s.setFilter)
  const setSearch = useRecordsStore(s => s.setSearch)
  const fetchRecords = useRecordsStore(s => s.fetchRecords)
  const profile = useUserStore(s => s.profile)
  const records = useRecordsStore(s => s.records)
  const fetchProfile = useUserStore(s => s.fetchProfile)

  const [uploadOpen, setUploadOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState(null)

  useEffect(() => {
    fetchRecords()
    fetchProfile()
  }, [fetchRecords, fetchProfile])

  const filtered = getFilteredRecords()

  const filters = [
    { value: 'all',         label: 'All' },
    { value: 'report',      label: 'Reports' },
    { value: 'prescription',label: 'Prescriptions' },
    { value: 'diagnosis',   label: 'Diagnoses' },
    { value: 'vaccination', label: 'Vaccinations' },
  ]

  return (
    <div className="page-container py-6 space-y-6">
      <PortalHeading icon={BookHeart} title="Health Passport" description="Your complete lifelong medical record">
        <Button leftIcon={<Plus size={16} />} onClick={() => setUploadOpen(true)}>
          Add Record
        </Button>
      </PortalHeading>

      {records.some(isSampleRecord) && (
        <p className="portal-notice">This passport includes sample records.</p>
      )}
      <PassportOverview profile={profile} records={records} filters={filters} />

      {/* Search & Filters */}
      <div className="flex flex-col xl:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="search"
            placeholder="Search your health records..."
            value={searchQuery}
            onChange={e => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)]"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {filters.map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all',
                activeFilter === f.value
                  ? 'bg-[var(--color-primary)] text-white shadow-sm'
                  : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<FileText size={28} />}
            title="No records found"
            description={searchQuery ? 'Try a different search term.' : 'Add your first health record to get started.'}
            action={<Button leftIcon={<Plus size={16} />} onClick={() => setUploadOpen(true)}>Add first record</Button>}
          />
        ) : (
          filtered.map((record, i) => (
            <TimelineCard key={record.id} record={record} index={i} onClick={setSelectedRecord} />
          ))
        )}
      </div>

      {/* Modals */}
      <UploadModal isOpen={uploadOpen} onClose={() => setUploadOpen(false)} />
      <RecordDetail record={selectedRecord} isOpen={!!selectedRecord} onClose={() => setSelectedRecord(null)} />
    </div>
  )
}

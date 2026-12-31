import { lazy, Suspense, useState, useRef } from 'react'
import { z } from 'zod'
import { motion } from 'framer-motion'
import {
  Stethoscope, Send, Sparkles, AlertTriangle, Save,
  RefreshCw, X, HelpCircle, Info, ShieldAlert,
  Phone, CheckCircle2, Search, Activity
} from 'lucide-react'
import { Button } from '../ui/Button'
import { GlassCard } from '../ui/index'
import { useUserStore } from '../../store/userStore'
import { useRecordsStore } from '../../store/recordsStore'
import { useToast } from '../ui/Toast'
import { SYMPTOM_CATEGORIES, DURATION_OPTIONS } from '../../utils/constants'
import { cn } from '../../utils/formatters'
import api from '../../services/api'

const BodyMap = lazy(() => import('./BodyMap').catch(() => ({
  default: () => <p role="status">The 3D map could not load.</p>
})))

const nonempty = z.string().trim().min(1)
const assessment = z.object({
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  urgency: nonempty,
  severity_explanation: nonempty,
  possible_conditions: z.array(z.object({ name: nonempty, explanation: nonempty })),
  recommendations: z.array(nonempty).min(1),
  warning_signs: z.array(nonempty).min(1),
  seek_emergency: z.boolean(),
  disclaimer: nonempty,
}).refine(result => result.seek_emergency === (result.severity === 'critical'))

function historyLabels(items) {
  if (!Array.isArray(items)) return []
  return items.map(item => typeof item === 'string' ? item : item?.name)
    .filter(label => typeof label === 'string' && label.trim())
}

export default function SymptomAnalyzer() {
  const profile = useUserStore(s => s.profile)
  const p = profile?.profile ?? profile
  const history = {
    chronic_diseases: historyLabels(p?.chronic_diseases),
    allergies: historyLabels(p?.allergies),
  }
  const historySummary = [
    history.chronic_diseases.length > 0 && 'Conditions: ' + history.chronic_diseases.join(', '),
    history.allergies.length > 0 && 'Allergies: ' + history.allergies.join(', '),
  ].filter(Boolean).join(' · ')
  const addRecord = useRecordsStore(s => s.addRecord)
  const toast = useToast()

  // State management
  const [selectedSymptoms, setSelectedSymptoms] = useState([])
  const [duration, setDuration] = useState('')
  const [severityLevel, setSeverityLevel] = useState('')
  const [course, setCourse] = useState('')
  const [customInput, setCustomInput] = useState('')
  const [activeCategory, setActiveCategory] = useState('General')
  const [includeContext, setIncludeContext] = useState(false)

  // AI analysis lifecycle
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState('')
  const [unassessed, setUnassessed] = useState(null)
  const [triageResult, setTriageResult] = useState(null)
  const [activeTab, setActiveTab] = useState('all')

  // Interactive follow-up questions
  const [followUpQuery, setFollowUpQuery] = useState('')
  const [followUpList, setFollowUpList] = useState([])
  const [askingFollowUp, setAskingFollowUp] = useState(false)

  const resultsRef = useRef(null)
  const categories = Object.keys(SYMPTOM_CATEGORIES)

  function clearError() {
    setAnalysisError('')
    setUnassessed(null)
  }

  const toggleSymptom = (symptom) => {
    clearError()
    setSelectedSymptoms(prev =>
      prev.includes(symptom) ? prev.filter(s => s !== symptom) : [...prev, symptom]
    )
  }

  const handleAddCustomSymptom = (e) => {
    e?.preventDefault()
    if (!customInput.trim()) return
    clearError()
    const cleaned = customInput.trim()
    if (!selectedSymptoms.includes(cleaned)) {
      setSelectedSymptoms(prev => [...prev, cleaned])
    }
    setCustomInput('')
  }

  const durationLabel = DURATION_OPTIONS.find(option => option.value === duration)?.label
  const followUpRequest = useRef(null)

  const handleStartAnalysis = async () => {
    const symptoms = [...new Set([...selectedSymptoms, customInput.trim()].filter(Boolean))]
    if (!symptoms.length || isAnalyzing) return
    if (!durationLabel || !severityLevel) {
      setAnalysisError('Choose how long you’ve had symptoms and how severe they feel.')
      return
    }

    setSelectedSymptoms(symptoms)
    setCustomInput('')
    clearError()
    setIsAnalyzing(true)
    try {
      const shareHistory = includeContext && Boolean(historySummary)
      const { data } = await api.post('/ai/analyze-symptoms', {
        symptoms,
        duration: durationLabel,
        severity: severityLevel,
        ...(course && { course }),
        include_context: shareHistory,
        ...(shareHistory && { history }),
      }, { timeout: 30000 })
      const result = assessment.parse(data)
      setTriageResult({ ...result, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) })
      requestAnimationFrame(() => resultsRef.current?.focus())
    } catch {
      setUnassessed(symptoms)
      setAnalysisError('AI assessment unavailable. Try again or contact a clinician. Seek urgent care for severe or worsening symptoms. For possible emergencies, call local emergency services now.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleSaveToPassport = () => {
    if (!triageResult) return
    const recId = `rec-${Date.now()}`
    addRecord({
      id: recId,
      type: 'symptom_check',
      date: new Date().toISOString().split('T')[0],
      title: `AI Symptom Triage: ${selectedSymptoms.slice(0, 3).join(', ')}`,
      metadata: {
        doctor_name: 'oneHealth AI',
        hospital: 'Digital Triage Protocol',
        notes: `Duration: ${durationLabel} · Severity: ${severityLevel} · Urgency: ${triageResult.urgency || triageResult.severity}`
      },
      ai_analysis: {
        summary: triageResult.severity_explanation,
        suggested_actions: triageResult.recommendations
      }
    })
    toast.success('Saved to Passport', 'This clinical triage dossier is now recorded in your Health Passport.')
  }

  const handleReset = (edit = false) => {
    if (!edit) {
      setSelectedSymptoms([])
      setDuration('')
      setCourse('')
      setSeverityLevel('')
      setIncludeContext(false)
      setActiveCategory('General')
    }
    followUpRequest.current?.abort()
    setAskingFollowUp(false)
    setActiveTab('all')
    clearError()
    setTriageResult(null)
    setFollowUpList([])
    setFollowUpQuery('')
    resultsRef.current?.closest('main')?.scrollTo?.({ top: 0 })
  }

  const handleSendFollowUp = async (e) => {
    e.preventDefault()
    if (!followUpQuery.trim()) return
    const query = followUpQuery.trim()
    setFollowUpQuery('')
    setAskingFollowUp(true)
    const controller = new AbortController()
    followUpRequest.current = controller
    try {
      const { data } = await api.post('/ai/chat', {
        question: query,
        symptom_followup: true,
        context: JSON.stringify({ symptoms: selectedSymptoms, duration: durationLabel, severity: severityLevel, course,
          assessment: triageResult.severity_explanation }),
      }, { signal: controller.signal, timeout: 30000 })
      const answer = nonempty.parse(data.answer)
      if (!controller.signal.aborted) setFollowUpList(prev => [...prev, { question: query, answer }])
    } catch {
      if (!controller.signal.aborted) setFollowUpList(prev => [...prev, {
        question: query, answer: 'Follow-up unavailable. Please contact a clinician for guidance.'
      }])
    } finally {
      if (!controller.signal.aborted) setAskingFollowUp(false)
    }
  }

  const severityTheme = {
    low: {
      border: 'border-emerald-300 dark:border-emerald-500/30',
      bg: 'bg-emerald-50 dark:bg-emerald-950/20',
      text: 'text-emerald-700 dark:text-emerald-400',
      badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
    },
    medium: {
      border: 'border-amber-300 dark:border-amber-500/30',
      bg: 'bg-amber-50 dark:bg-amber-950/20',
      text: 'text-amber-700 dark:text-amber-400',
      badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
    },
    critical: {
      border: 'border-red-400 dark:border-red-500/40',
      bg: 'bg-red-50 dark:bg-red-950/30',
      text: 'text-red-700 dark:text-red-400',
      badge: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300'
    },
    high: {
      border: 'border-red-400 dark:border-red-500/40',
      bg: 'bg-red-50 dark:bg-red-950/30',
      text: 'text-red-700 dark:text-red-400',
      badge: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300'
    }
  }

  const currentTheme = triageResult
    ? (severityTheme[triageResult.severity] || severityTheme.medium)
    : severityTheme.medium

  return (
    <div className="page-container py-6 space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--color-border)]/50 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
              <Stethoscope size={22} />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-[var(--color-text-primary)] tracking-tight">
                Symptom checker
              </h1>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] font-medium mt-0.5">
                Describe what you feel and where. AI can suggest next steps, but only a clinician can diagnose you.
              </p>
            </div>
          </div>
        </div>

        {triageResult && (
          <Button
            variant="outline"
            leftIcon={<RefreshCw size={14} />}
            onClick={() => handleReset()}
            className="h-10 text-xs font-bold bg-white/60 dark:bg-slate-900/60"
          >
            New Symptom Check
          </Button>
        )}
      </div>

      <fieldset hidden={Boolean(triageResult)} onChange={clearError} disabled={isAnalyzing} className="min-w-0 space-y-4">
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-900 dark:bg-red-950/40 dark:text-red-200">
          For chest pain, trouble breathing, sudden weakness on one side or other emergency symptoms, call local emergency services now. Do not wait for this check.
        </p>
      <GlassCard className="p-6 relative overflow-hidden shadow-xl border-white/20 dark:border-white/5 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-border)]/40 pb-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center">1</span>
            <h2 className="text-base font-black text-[var(--color-text-primary)]">What symptoms do you have?</h2>
          </div>
          <span className="text-xs font-bold text-[var(--color-text-muted)]">
            {selectedSymptoms.length} symptom{selectedSymptoms.length === 1 ? '' : 's'} added
          </span>
        </div>

        {/* Selected Symptoms Badges */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider">Your symptoms</p>
          <div className="flex flex-wrap gap-2 min-h-[44px] p-3 rounded-2xl bg-[var(--color-surface-2)]/60 border border-[var(--color-border)]/40 items-center">
            {selectedSymptoms.length === 0 ? (
              <span className="text-xs text-[var(--color-text-muted)] italic">No symptoms selected yet. Choose from categories below or type your own.</span>
            ) : (
              selectedSymptoms.map(sym => (
                <span
                  key={sym}
                  className="inline-flex max-w-full [overflow-wrap:anywhere] items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-sm"
                >
                  {sym}
                  <button
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className="hover:bg-blue-700 rounded-full p-0.5 transition-colors focus:outline-none focus:ring-1 focus:ring-white"
                    aria-label={`Remove ${sym}`}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Custom Symptom Search Input */}
        <form onSubmit={handleAddCustomSymptom} className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" aria-hidden="true" />
            <input
              id="custom-symptom-input"
              type="text"
              aria-label="Custom symptom input"
              value={customInput}
              onChange={e => setCustomInput(e.target.value)}
              placeholder="e.g. left knee pain after running"
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <Button type="submit" variant="outline" className="h-11 px-4 text-xs font-bold" aria-label="Add custom symptom">
            Add
          </Button>
        </form>

        {/* Categories Tab Selector */}
        <div className="space-y-3 pt-2">
          <div className="flex gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  'px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider whitespace-nowrap transition-all',
                  activeCategory === cat
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] border border-[var(--color-border)]/40'
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Quick chips in active category */}
          <div className="flex flex-wrap gap-2">
            {(SYMPTOM_CATEGORIES[activeCategory] || []).map(chip => {
              const active = selectedSymptoms.includes(chip)
              return (
                <button
                  key={chip}
                  aria-pressed={active}
                  type="button"
                  onClick={() => toggleSymptom(chip)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-bold border transition-all',
                    active
                      ? 'bg-blue-500/15 border-blue-500 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-blue-400'
                  )}
                >
                  {active ? '✓ ' : '+ '} {chip}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <label htmlFor="symptom-course" className="text-sm font-semibold">How are your symptoms changing?</label>
          <select id="symptom-course" value={course} onChange={e => setCourse(e.target.value)}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 text-sm">
            <option value="">Not sure</option>
            <option value="improving">Getting better</option>
            <option value="unchanged">Staying the same</option>
            <option value="worsening">Getting worse</option>
          </select>
        </div>

        {/* STEP 2: Duration, Severity & Medical Passport Context */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[var(--color-border)]/40">
          {/* Duration */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)] block mb-2">
              Symptom Duration
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {DURATION_OPTIONS.map(d => (
                <button
                  key={d.value}
                  aria-pressed={duration === d.value}
                  type="button"
                  onClick={() => { clearError(); setDuration(d.value) }}
                  className={cn(
                    'px-2.5 py-2 rounded-xl text-xs font-bold border transition-all text-center',
                    duration === d.value
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-[var(--color-surface-2)]/60 border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]'
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Severity */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)] block mb-2">
              Perceived Severity
            </label>
            <div className="space-y-1.5">
              {[
                { id: 'mild', label: 'Mild', desc: 'Noticeable, normal daily activity possible' },
                { id: 'moderate', label: 'Moderate', desc: 'Disrupts normal activity, requires rest' },
                { id: 'severe', label: 'Severe', desc: 'Acute distress or pronounced pain' },
              ].map(s => (
                <button
                  key={s.id}
                  aria-pressed={severityLevel === s.id}
                  type="button"
                  onClick={() => { clearError(); setSeverityLevel(s.id) }}
                  className={cn(
                    'w-full p-2 rounded-xl text-left border transition-all text-xs flex items-center justify-between',
                    severityLevel === s.id
                      ? 'bg-blue-50/60 dark:bg-blue-900/20 border-blue-500 font-bold text-blue-700 dark:text-blue-300'
                      : 'bg-[var(--color-surface-2)]/40 border-[var(--color-border)] text-[var(--color-text-secondary)]'
                  )}
                >
                  <span>{s.label}</span>
                  <span className="text-[10px] text-[var(--color-text-muted)] font-normal">{s.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Medical Context Box */}
          <div className="flex flex-col justify-between">
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)] block mb-2">
                Optional history
              </label>
              <div className="p-3 rounded-2xl bg-[var(--color-surface-2)]/80 border border-[var(--color-border)]/50 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="sync-context-checkbox" className="font-bold text-[var(--color-text-primary)] cursor-pointer">Include in this check</label>
                  <input
                    id="sync-context-checkbox"
                    type="checkbox"
                    disabled={!historySummary}
                    checked={includeContext && Boolean(historySummary)}
                    onChange={e => setIncludeContext(e.target.checked)}
                    aria-label="Include in this check with Health Passport"
                    className="rounded accent-blue-600 cursor-pointer"
                  />
                </div>
                <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">
                  {historySummary ? 'If selected, these details go to the AI provider (Groq). ' + historySummary : 'No conditions or allergies available to share.'}
                </p>
              </div>
            </div>

            {/* Launch Action Button */}
            <div className="pt-4">
              <Button
                onClick={handleStartAnalysis}
                disabled={isAnalyzing || (!selectedSymptoms.length && !customInput.trim())}
                isLoading={isAnalyzing}
                className="w-full h-12 text-sm font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 border-none shadow-xl shadow-blue-500/20 text-white"
                leftIcon={<Sparkles size={18} className="animate-pulse" aria-hidden="true" />}
              >
                {isAnalyzing ? 'Checking symptoms…' : 'Analyze with AI'}
              </Button>
              <p className="mt-2 text-xs text-[var(--color-text-secondary)]">Groq processes your symptom report. Leave out names and contact details.</p>
            </div>
          </div>
        </div>

        {analysisError && <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{analysisError}</p>}
      </GlassCard>
      </fieldset>
      {unassessed && (
        <div className="space-y-3">
          <p className="text-sm font-semibold [overflow-wrap:anywhere]">Your entries only · {unassessed.join(', ')} · {durationLabel} · {severityLevel}</p>
          <Suspense fallback={<p role="status">Loading symptom map…</p>}>
            <BodyMap symptoms={unassessed} />
          </Suspense>
        </div>
      )}

      {/* STEP 3: Complete, Dedicated AI Triage Results View */}
      {triageResult && (
        <motion.div
          ref={resultsRef}
          tabIndex={-1}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="space-y-6 pt-2 scroll-mt-4 outline-none [overflow-wrap:anywhere]"
        >
          {/* Top Triage Urgency Hero */}
          <GlassCard className={cn('p-6 md:p-8 rounded-3xl border-2 shadow-2xl relative overflow-hidden', currentTheme.border, currentTheme.bg)}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--color-border)]/50 pb-5">
              <div className="flex items-center gap-3">
                <div className={cn('p-3 rounded-2xl shadow-md', triageResult.seek_emergency ? 'bg-red-600 text-white animate-bounce' : 'bg-blue-600 text-white')}>
                  {triageResult.seek_emergency ? <ShieldAlert size={28} /> : <Activity size={28} />}
                </div>
                <div>
                  <span className={cn('text-xs font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full', currentTheme.badge)}>
                    {triageResult.severity.toUpperCase()} PRIORITY TRIAGE
                  </span>
                  <h2 className="text-2xl font-black text-[var(--color-text-primary)] mt-1">
                    {triageResult.urgency || 'Clinical Assessment Summary'}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!triageResult.seek_emergency && <Button
                  size="sm"
                  onClick={handleSaveToPassport}
                  leftIcon={<Save size={14} />}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-10 px-4 shadow-md shadow-blue-500/20"
                >
                  Save to Passport
                </Button>}
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<RefreshCw size={14} />}
                  onClick={() => handleReset(true)}
                  className="font-bold h-10 px-4 bg-white/70 dark:bg-slate-900/70"
                >
                  Edit symptoms
                </Button>
              </div>
            </div>

            {/* Severity explanation narrative */}
            <div className="mt-5 space-y-2">
              <p className="text-sm font-semibold text-[var(--color-text-primary)] leading-relaxed">
                {triageResult.severity_explanation}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--color-text-muted)] pt-1">
                <span>Reported: <strong>{selectedSymptoms.join(', ')}</strong></span>
                <span>·</span>
                <span>Duration: <strong>{durationLabel} · {severityLevel}{course && ' · ' + course}</strong></span>
                <span>·</span>
                <span>Timestamp: <strong>{triageResult.time}</strong></span>
              </div>
            </div>

            {/* Emergency Alert Banner if critical */}
            {triageResult.seek_emergency && (
              <div className="mt-5 p-4 rounded-2xl bg-red-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg shadow-red-600/20">
                <div className="flex items-center gap-3">
                  <Phone size={24} className="animate-pulse flex-shrink-0" />
                  <div>
                    <h3 className="font-black text-sm text-white">Get emergency help</h3>
                    <p className="text-xs text-red-100 mt-0.5 font-medium">Call your local emergency number. Do not drive yourself.</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="tel:112"
                    className="px-4 py-2 bg-white text-red-600 font-black rounded-xl text-xs hover:bg-red-50 shadow-md transition-colors"
                  >
                    112 (India)
                  </a>
                  <a
                    href="tel:108"
                    className="px-4 py-2 bg-red-800 text-white font-black rounded-xl text-xs hover:bg-red-900 border border-red-700 shadow-md transition-colors"
                  >
                    108 (India ambulance)
                  </a>
                </div>
              </div>
            )}
          </GlassCard>

          <Suspense fallback={<p role="status">Loading symptom map…</p>}>
            <BodyMap symptoms={selectedSymptoms} />
          </Suspense>

          {/* Categorized Report Tabs */}
          <div className="flex gap-2 border-b border-[var(--color-border)]/50 pb-2 overflow-x-auto scrollbar-thin">
            {[
              { id: 'all', label: 'Overview' },
              ...(triageResult.possible_conditions.length ? [{ id: 'conditions', label: 'Possible causes' }] : []),
              { id: 'careplan', label: 'Next steps' },
              { id: 'warnings', label: 'Warning signs' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all',
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-[var(--color-surface)] border border-[var(--color-border)]/60 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Section 1: Possible Conditions */}
          {triageResult.possible_conditions.length > 0 && (activeTab === 'all' || activeTab === 'conditions') && (
            <GlassCard className="p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-purple-600" />
                  <h3 className="text-base font-black text-[var(--color-text-primary)]">
                    Possible causes to discuss with a clinician
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(triageResult.possible_conditions || []).map((c, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-[var(--color-surface-2)]/60 border border-[var(--color-border)]/50 flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-sm text-[var(--color-text-primary)]">{c.name}</h4>
                      </div>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-2 leading-relaxed font-medium">
                        {c.explanation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* Section 2: Care Plan & Actionable Recommendations */}
          {(activeTab === 'all' || activeTab === 'careplan') && (
            <GlassCard className="p-6 space-y-4 shadow-xl">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-600" />
                <h3 className="text-base font-black text-[var(--color-text-primary)]">
                  Next steps
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(triageResult.recommendations || []).map((rec, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/15 border border-emerald-200/50 dark:border-emerald-900/30 flex items-start gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <p className="text-xs text-[var(--color-text-primary)] font-semibold leading-relaxed">
                      {rec}
                    </p>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* Section 4: Critical Warning Signs */}
          {(activeTab === 'all' || activeTab === 'warnings') && (
            <GlassCard className="p-6 space-y-4 shadow-xl border-amber-200/50 dark:border-amber-900/30">
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} className="text-amber-600" />
                <h3 className="text-base font-black text-[var(--color-text-primary)]">
                  Warning signs
                </h3>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] font-medium">
                Immediately seek in-person clinical evaluation if any of the following symptoms emerge:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(triageResult.warning_signs || []).map((w, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/40 dark:border-amber-900/20 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 font-semibold"
                  >
                    <span className="text-amber-600 dark:text-amber-400 font-bold">⚠</span>
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {!triageResult.seek_emergency && (
          <GlassCard className="p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2">
              <HelpCircle size={18} className="text-indigo-600" />
              <h3 className="text-base font-black text-[var(--color-text-primary)]">
                Ask a Follow-Up Question
              </h3>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] font-medium">
              Ask about the assessment. For new or worsening symptoms, seek medical advice.
            </p>

            {followUpList.map((item, idx) => (
              <div key={idx} className="space-y-2 p-3.5 rounded-2xl bg-[var(--color-surface-2)]/60 border border-[var(--color-border)]/40 text-xs">
                <p className="font-bold text-[var(--color-text-primary)]">Q: {item.question}</p>
                <p className="text-[var(--color-text-secondary)] leading-relaxed font-medium">A: {item.answer}</p>
              </div>
            ))}

            <form onSubmit={handleSendFollowUp} className="flex gap-2">
              <input
                type="text"
                aria-label="Follow-up question"
                value={followUpQuery}
                onChange={e => setFollowUpQuery(e.target.value)}
                placeholder="What should I tell my doctor?"
                className="min-w-0 flex-1 h-11 px-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <Button
                type="submit"
                disabled={askingFollowUp || !followUpQuery.trim()}
                className="h-11 px-4 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
                leftIcon={<Send size={14} />}
              >
                {askingFollowUp ? 'Thinking...' : 'Ask'}
              </Button>
            </form>
          </GlassCard>
          )}

          {/* Mandatory Clinical Disclaimer */}
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/30 flex items-start gap-3">
            <Info size={18} className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 dark:text-amber-300 font-semibold leading-relaxed">
              <strong>Medical Disclaimer:</strong> {triageResult.disclaimer || 'AI-assisted triage guidance only. Not a substitute for professional clinical judgment, diagnosis, or treatment. In emergencies, contact emergency services immediately.'}
            </p>
          </div>
        </motion.div>
      )}
    </div>
  )
}

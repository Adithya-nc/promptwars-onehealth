import { useState } from 'react'
import { useStore } from 'zustand'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowLeft, 
  Stethoscope, 
  Pill, 
  Save, 
  Plus,
  Trash2,
  CalendarDays,
  FileText
} from 'lucide-react'
import { GlassCard, Button, Input } from '../../components/ui'
import { createConsultationStore, useConsultationStore } from '../../store/doctorStore'
import doctorService from '../../services/doctorService'

export function ActiveConsultation() {
  const { id } = useParams()
  const navigate = useNavigate()
  const sampleName = useLocation().state?.sampleName
  const [localVisit] = useState(createConsultationStore)
  const activeId = useConsultationStore(s => s.activePatientId)
  const store = useStore(sampleName || activeId !== id ? localVisit : useConsultationStore)
  
  const [symptomInput, setSymptomInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState(null)

  // Determine displayed patient info
  const patientName = sampleName || store.activePatient?.name || 'Patient'
  const patientId = store.activePatientId || id

  const handleAddSymptom = (e) => {
    e.preventDefault()
    if (symptomInput.trim() && !store.symptoms.includes(symptomInput.trim())) {
      store.addSymptom(symptomInput.trim())
      setSymptomInput('')
    }
  }

  const handleCompleteVisit = async () => {
    if (!patientId || sampleName) return
    setSaving(true)
    setSaveMsg(null)
    try {
      await doctorService.saveConsultation({
        patient_id: patientId,
        diagnosis: store.diagnosis,
        severity: store.severity,
        symptoms: store.symptoms,
        doctor_notes: store.doctorNotes,
        prescriptions: store.prescriptions,
        ai_summary: store.aiSummary,
      })
      setSaveMsg({ type: 'success', text: 'Consultation saved successfully.' })
      setTimeout(() => {
        store.resetConsultation()
        navigate('/doctor/patients')
      }, 1500)
    } catch (err) {
      setSaveMsg({
        type: 'error',
        text: err.response?.data?.error?.message || 'Failed to save consultation.'
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-20">
      
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" aria-label="Go back" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Stethoscope className="w-6 h-6 text-blue-600" /> Active consultation
            </h1>
            <p className="text-sm text-[var(--color-text-secondary)] break-words">{patientName} ({patientId})</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          {saveMsg && (
            <span className={`text-xs font-semibold ${saveMsg.type === 'success' ? 'text-emerald-600' : 'text-red-600'}`}>
              {saveMsg.text}
            </span>
          )}
          {sampleName ? <p className="portal-notice">Sample visit. Changes stay in this preview.</p> : (
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20"
            onClick={handleCompleteVisit}
            disabled={saving}
          >
            <Save className="w-4 h-4 mr-2" /> {saving ? 'Saving...' : 'Complete Visit'}
          </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Data Entry */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Diagnosis & Symptoms */}
          <GlassCard className="p-6">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Diagnosis & Symptoms</h3>
            
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Primary Diagnosis Title</label>
                <Input 
                  value={store.diagnosis} 
                  onChange={(e) => store.updateDiagnosisField('diagnosis', e.target.value)}
                  placeholder="e.g. Acute Bronchitis"
                  className="bg-slate-50 dark:bg-slate-800"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Severity</label>
                  <select 
                    value={store.severity}
                    onChange={(e) => store.updateDiagnosisField('severity', e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none dark:text-white"
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Add Symptoms</label>
                  <form onSubmit={handleAddSymptom} className="relative">
                    <Input 
                      value={symptomInput}
                      onChange={(e) => setSymptomInput(e.target.value)}
                      placeholder="Type and press enter..."
                      className="bg-slate-50 dark:bg-slate-800 pr-10"
                    />
                    <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 p-1 rounded-md">
                      <Plus className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>
              
              {/* Symptom Chips */}
              <div className="flex flex-wrap gap-2 pt-2">
                <AnimatePresence>
                  {store.symptoms.map(sym => (
                    <motion.span 
                      key={sym} 
                      initial={{ opacity: 0, scale: 0.8 }} 
                      animate={{ opacity: 1, scale: 1 }} 
                      exit={{ opacity: 0, scale: 0.8 }}
                      layout
                      className="px-3 py-1 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300 rounded-full text-sm font-medium flex items-center gap-1 border border-indigo-100 dark:border-indigo-500/20"
                    >
                      {sym}
                      <button type="button" onClick={() => store.removeSymptom(sym)} className="hover:text-red-500 transition-colors">
                        <Trash2 className="w-3 h-3 ml-1" />
                      </button>
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Raw Doctor Notes</label>
                <textarea 
                  value={store.doctorNotes}
                  onChange={(e) => store.updateDiagnosisField('doctorNotes', e.target.value)}
                  placeholder="Record observations from this visit."
                  className="w-full h-32 px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none dark:text-white"
                ></textarea>
              </div>
            </div>
          </GlassCard>

          {/* Prescription Builder */}
          <GlassCard className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Pill className="w-5 h-5 text-emerald-500" /> Prescription Builder
              </h3>
              <Button size="sm" variant="outline" onClick={() => store.addPrescription({ name: '', dosage: '1 tablet', frequency: 'twice_daily', instructions: '' })}>
                <Plus className="w-4 h-4 mr-1" /> Add Med
              </Button>
            </div>

            {store.prescriptions.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <p className="text-slate-500 dark:text-slate-400">No medications prescribed yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {store.prescriptions.map((med, idx) => (
                    <motion.div 
                      key={idx} 
                      initial={{ opacity: 0, y: 15, scale: 0.95 }} 
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -15, scale: 0.95 }}
                      layout
                      className="flex flex-col sm:flex-row gap-3 items-end p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 flex-1 w-full">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-500 mb-1">Medicine Name</label>
                          <Input
                            placeholder="e.g. Amoxicillin"
                            value={med.name || ''}
                            onChange={(e) => store.updatePrescription(idx, 'name', e.target.value)}
                            className="h-9 text-sm bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">Dosage</label>
                          <Input
                            placeholder="500mg"
                            value={med.dosage || ''}
                            onChange={(e) => store.updatePrescription(idx, 'dosage', e.target.value)}
                            className="h-9 text-sm bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">Frequency</label>
                          <Input
                            placeholder="twice_daily"
                            value={med.frequency ?? med.freq ?? ''}
                            onChange={(e) => store.updatePrescription(idx, 'frequency', e.target.value)}
                            className="h-9 text-sm bg-white dark:bg-slate-900"
                          />
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 shrink-0" onClick={() => store.removePrescription(idx)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
            
          </GlassCard>
        </div>

        <div className="space-y-6">
          <GlassCard className="p-6">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-blue-600" /> Visit summary
            </h2>
            <dl className="space-y-4 text-sm break-words">
              {[
                ['Diagnosis', store.diagnosis],
                ['Severity', store.severity],
                ['Symptoms', store.symptoms.join(', ')],
                ['Prescriptions', store.prescriptions.map(m => m.name).filter(Boolean).join(', ')],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[var(--color-text-secondary)]">{label}</dt>
                  <dd className="mt-1 font-semibold">{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </GlassCard>

          {/* Follow Up */}
          <GlassCard className="p-6">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <CalendarDays className="w-5 h-5 text-blue-600" /> Follow-Up Plan
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Schedule Date</label>
                <Input type="date" className="bg-slate-50 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Required Tests</label>
                <Input placeholder="e.g. Complete Blood Count" className="bg-slate-50 dark:bg-slate-800" />
              </div>
            </div>
          </GlassCard>

        </div>
      </div>

    </div>
  )
}

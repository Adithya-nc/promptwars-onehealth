import { useEffect } from 'react'
import { useAuthStore } from '../../store/authStore'
import { motion } from 'framer-motion'
import {
  Phone, AlertTriangle, Heart, Pill,
  Printer, Siren
} from 'lucide-react'
import { useUserStore } from '../../store/userStore'
import { useMedicationStore, isSampleMedication } from '../../store/medicationStore'
import { Button } from '../ui/Button'
import { GlassCard } from '../ui/Card'
import { cn, getAge } from '../../utils/formatters'

function DataSection({ icon: Icon, title, children, iconColor = 'text-[var(--color-primary)]', bgColor = 'bg-blue-50' }) {
  return (
    <GlassCard className="overflow-hidden border border-white/20 dark:border-white/5 p-0 relative shadow-lg">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--color-border)]/50 bg-white/40 dark:bg-slate-900/40">
        <motion.div 
          whileHover={{ rotate: [0, -10, 10, 0] }}
          className={cn('p-2.5 rounded-xl shadow-sm', bgColor)}
        >
          <Icon size={18} className={iconColor} />
        </motion.div>
        <h3 className="font-black text-base text-[var(--color-text-primary)]">{title}</h3>
      </div>
      <div className="p-5 relative z-10">{children}</div>
    </GlassCard>
  )
}

function ContactButton({ contact, index }) {
  return (
    <motion.a
      href={`tel:${contact.phone}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.03, y: -2 }}
      whileTap={{ scale: 0.97 }}
      transition={{ delay: index * 0.08, type: 'spring', stiffness: 300, damping: 20 }}
      className="flex items-center justify-between p-4 rounded-2xl bg-[var(--color-surface-2)]/60 hover:bg-green-50/50 dark:hover:bg-green-500/5 hover:border-green-500/30 border border-transparent transition-all duration-300 group"
    >
      <div className="flex-1 min-w-0">
        <p className="font-black text-base text-[var(--color-text-primary)] truncate">{contact.name}</p>
        <p className="text-[10px] text-[var(--color-text-muted)] font-black uppercase tracking-widest mt-0.5">{contact.relationship}</p>
        <p className="text-sm text-[var(--color-text-secondary)] font-semibold mt-1">{contact.phone}</p>
      </div>
      <motion.div 
        whileHover={{ rotate: 15 }}
        className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-500/10 group-hover:bg-green-600 flex items-center justify-center transition-colors duration-300 shadow-md group-hover:shadow-green-500/20"
      >
        <Phone size={20} className="text-green-600 dark:text-green-400 group-hover:text-white transition-colors" />
      </motion.div>
    </motion.a>
  )
}

export default function Emergency() {
  const profile = useUserStore(s => s.profile)
  const p = profile?.profile
  const account = useAuthStore(s => s.user)
  const name = profile?.name || account?.name || 'Name not set'
  const fetchProfile = useUserStore(s => s.fetchProfile)
  const fetchMedications = useMedicationStore(s => s.fetchMedications)
  const synced = useMedicationStore(s => s.lastSynced)
  useEffect(() => {
    fetchProfile()
    fetchMedications()
  }, [fetchProfile, fetchMedications])
  const medications = useMedicationStore(s => s.medications)
  const activeMeds = medications.filter(m => m.status === 'active' && !isSampleMedication(m))

  const bloodGroupColors = {
    'O+': 'from-red-500 to-rose-600 shadow-rose-500/25',
    'O-': 'from-red-500 to-rose-600 shadow-rose-500/25',
    'A+': 'from-red-500 to-orange-600 shadow-orange-500/25',
    'A-': 'from-red-500 to-orange-600 shadow-orange-500/25',
    'B+': 'from-red-500 to-pink-600 shadow-pink-500/25',
    'B-': 'from-red-500 to-pink-600 shadow-pink-500/25',
    'AB+': 'from-red-500 to-purple-600 shadow-purple-500/25',
    'AB-': 'from-red-500 to-purple-600 shadow-purple-500/25',
  }
  const bgGradient = bloodGroupColors[p?.blood_group] || 'from-red-500 to-rose-600 shadow-rose-500/25'

  return (
    <div className="emergency-card pb-8">
      {/* Emergency contacts */}
      <div className="bg-gradient-to-r from-red-700 to-red-600 text-white relative overflow-hidden shadow-lg shadow-red-700/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.1),transparent)] pointer-events-none" />
        <div className="page-container py-8 relative z-10">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-white/15">
                <AlertTriangle size={30} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl text-white font-black tracking-tight">Emergency card</h1>
                <p className="text-red-100 text-sm font-semibold opacity-90">Medical information for first responders</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 print:hidden">
              <a
                href="tel:112"
                className="flex items-center gap-1.5 px-3 min-h-11 bg-white/20 hover:bg-white/30 rounded-xl text-white font-bold text-xs border border-white/30 shadow-sm transition-all"
              >
                <Phone size={14} className="text-white" /> Call 112
              </a>
              <a
                href="tel:108"
                className="flex items-center gap-1.5 px-3 min-h-11 bg-white/20 hover:bg-white/30 rounded-xl text-white font-bold text-xs border border-white/30 shadow-sm transition-all"
              >
                <Siren size={14} className="text-white" /> Call 108 (Ambulance)
              </a>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={() => window.print()}
                  className="bg-white/20 hover:bg-white/30 border-white/30 text-white border h-10 px-4"
                  leftIcon={<Printer size={16} />}
                >
                  Print card
                </Button>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      <div className="page-container py-6 space-y-6">
        {/* Patient Identity */}
        <div
          className="rounded-2xl border-2 border-red-500/40 bg-[var(--color-surface)]/60 backdrop-blur-xl overflow-hidden shadow-2xl relative"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent dark:from-white/5 pointer-events-none" />
          <div className="bg-red-500/[0.03] dark:bg-red-500/5 px-6 py-6 flex flex-col sm:flex-row items-center sm:justify-between gap-6 relative z-10">
            <div className="flex items-center gap-5">
              <motion.div 
                whileHover={{ rotate: 10, scale: 1.05 }}
                className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-100 to-red-200 dark:from-red-950/20 dark:to-red-900/20 flex items-center justify-center text-3xl font-black text-red-800 dark:text-red-400 flex-shrink-0 shadow-inner"
              >
                {name.split(' ').slice(0, 2).map(n => n[0]).join('')}
              </motion.div>
              <div>
                <h2 className="text-3xl font-black text-[var(--color-text-primary)]">{name}</h2>
                <div className="flex flex-wrap gap-2.5 mt-1.5 items-center">
                  {p?.dob && <span className="text-sm font-semibold text-[var(--color-text-secondary)]">{getAge(p.dob)} years old</span>}
                  {p?.dob && p?.gender && <span aria-hidden>·</span>}
                  {p?.gender && <span className="text-sm font-semibold text-[var(--color-text-secondary)]">{p.gender}</span>}
                </div>
              </div>
            </div>
            
            {/* HUGE Blood Group Indicator */}
            <div className="flex-shrink-0 text-center">
              <motion.div 
                whileHover={{ scale: 1.08 }}
                className={cn('bg-gradient-to-br text-white w-24 h-24 rounded-2xl flex items-center justify-center shadow-lg border border-white/20', bgGradient)}
              >
                <div>
                  <p className="text-4xl font-black leading-none">{p?.blood_group || <span className="text-base">Not set</span>}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider opacity-85 mt-1.5">Blood Type</p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* 2-column grid on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
          {/* Allergies */}
          <DataSection icon={AlertTriangle} title="Known Allergies" iconColor="text-red-600" bgColor="bg-red-50 dark:bg-red-500/10">
            {p?.allergies?.length > 0 ? (
              <div className="flex flex-wrap gap-2.5">
                {p.allergies.map(a => (
                  <motion.span 
                    key={a} 
                    whileHover={{ scale: 1.05 }}
                    className="px-4 py-2 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 rounded-2xl font-bold text-sm border border-red-200 dark:border-red-500/10 shadow-sm"
                  >
                    ⚠ {a}
                  </motion.span>
                ))}
              </div>
            ) : (
              <p className="text-[var(--color-text-muted)] font-semibold text-sm">No allergy information recorded.</p>
            )}
          </DataSection>

          {/* Chronic Diseases */}
          <DataSection icon={Heart} title="Chronic Conditions" iconColor="text-orange-600" bgColor="bg-orange-50 dark:bg-orange-500/10">
            {p?.chronic_diseases?.length > 0 ? (
              <ul className="space-y-3 font-semibold text-sm">
                {p.chronic_diseases.map(d => (
                  <motion.li 
                    key={d} 
                    whileHover={{ x: 2 }}
                    className="flex items-center gap-2.5 text-[var(--color-text-primary)]"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500 flex-shrink-0" />
                    {d}
                  </motion.li>
                ))}
              </ul>
            ) : (
              <p className="text-[var(--color-text-muted)] font-semibold text-sm">No chronic health conditions recorded.</p>
            )}
          </DataSection>

          {/* Current Medications */}
          <DataSection icon={Pill} title="Current Medications" iconColor="text-blue-600" bgColor="bg-blue-50 dark:bg-blue-500/10">
            <div className="space-y-3">
              {!synced && <p className="text-sm font-medium">Medication list not verified. Confirm current medications with the patient.</p>}
              {activeMeds.length > 0 ? (
                activeMeds.map((med) => (
                  <motion.div 
                    key={med.id} 
                    whileHover={{ y: -2 }}
                    className="p-4 bg-[var(--color-surface-2)]/60 border border-[var(--color-border)]/50 rounded-2xl transition-all duration-300"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-sm text-[var(--color-text-primary)]">{med.name}</p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
                        {med.timing?.[0] || 'Daily'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1 font-medium">{med.dosage} · {med.instructions || 'Take as prescribed'}</p>
                  </motion.div>
                ))
              ) : synced && (
                <p className="text-[var(--color-text-muted)] font-semibold text-sm">No active prescription medications recorded.</p>
              )}
            </div>
          </DataSection>

          {/* Emergency Contacts */}
          <DataSection icon={Phone} title="Emergency Contacts" iconColor="text-green-600" bgColor="bg-green-50 dark:bg-green-500/10">
            <div className="space-y-3">
              {!p?.emergency_contacts?.length && <p className="text-sm text-[var(--color-text-muted)]">No emergency contacts recorded.</p>}
              {p?.emergency_contacts?.map((c, i) => (
                <ContactButton key={i} contact={c} index={i} />
              ))}
            </div>
          </DataSection>
        </div>
      </div>
    </div>
  )
}

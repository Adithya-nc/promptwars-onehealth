import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Mail, 
  Phone, 
  MapPin, 
  Award, 
  BookOpen, 
  ShieldCheck,
  Edit2,
  Save,
  X
} from 'lucide-react'
import { GlassCard, Button, Input } from '../../components/ui'
import { useAuthStore } from '../../store/authStore'
import doctorService from '../../services/doctorService'

export function Profile() {
  const { user, token, setUser } = useAuthStore()
  const rawName = user?.name || 'Practitioner'
  const doctorName = rawName.toLowerCase().startsWith('dr') ? rawName : `Dr. ${rawName}`
  const docProfile = user?.doctor_profile || {}
  const specialisation = docProfile.specialisation || user?.specialization || 'General Medicine'
  const hospital = docProfile.hospital || user?.hospital || 'City General Hospital'
  const email = user?.email || 'doctor@hospital.com'
  const phone = user?.phone || '+91 98765 43210'
  const experience = docProfile.experience || user?.experience || '5+ Years'
  const bio = docProfile.bio || user?.bio || `${doctorName} is a licensed medical specialist dedicated to evidence-based clinical care and patient safety.`

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState(null)
  const [form, setForm] = useState({
    name: rawName,
    phone,
    hospital,
    specialisation,
    experience,
    bio,
  })

  const handleToggleEdit = () => {
    if (!editing) {
      setForm({ name: rawName, phone, hospital, specialisation, experience, bio })
      setSaveMsg(null)
    }
    setEditing(!editing)
  }

  const handleSave = async () => {
    setSaving(true)
    setSaveMsg(null)
    try {
      const res = await doctorService.updateDoctorProfile(form)
      if (res.doctor) {
        setUser(res.doctor, token, 'doctor')
      } else {
        setUser({
          ...user,
          name: form.name,
          phone: form.phone,
          doctor_profile: {
            ...docProfile,
            specialisation: form.specialisation,
            hospital: form.hospital,
            experience: form.experience,
            bio: form.bio,
          }
        }, token, 'doctor')
      }
      setEditing(false)
      setSaveMsg('Profile updated and synced.')
      setTimeout(() => setSaveMsg(null), 3000)
    } catch (err) {
      setSaveMsg(err.response?.data?.error?.message || 'Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100, damping: 15 } }
  }

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6 max-w-5xl mx-auto pb-12"
    >
      
      {/* Profile Header */}
      <motion.div variants={itemVariants}>
        <GlassCard className="p-0 overflow-hidden relative border-0 shadow-lg">
          <div className="h-48 bg-gradient-to-r from-blue-600 to-indigo-600 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
          </div>
          
          <div className="px-8 pb-8">
            <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end -mt-16 relative z-10">
              <motion.div 
                whileHover={{ scale: 1.05, rotate: 2 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                className="relative group cursor-pointer"
              >
                <img 
                  src={user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctorName)}&background=0D8ABC&color=fff`} 
                  alt="Profile" 
                  className="w-32 h-32 rounded-full border-4 border-white dark:border-slate-900 shadow-xl"
                />
                <button className="absolute bottom-0 right-0 p-2 bg-blue-600 text-white rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
                  <Edit2 className="w-4 h-4" />
                </button>
              </motion.div>
              
              <div className="flex-1 mb-2">
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{doctorName}</h1>
                <p className="text-blue-600 dark:text-blue-400 font-medium text-lg">{specialisation}</p>
              </div>
              
              <div className="flex items-center gap-2 mb-2">
                {saveMsg && (
                  <span className="text-xs font-semibold text-emerald-600">{saveMsg}</span>
                )}
                {editing ? (
                  <>
                    <Button variant="outline" onClick={handleToggleEdit} disabled={saving}>
                      <X className="w-4 h-4 mr-1" /> Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white shadow-md">
                      <Save className="w-4 h-4 mr-1" /> {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </>
                ) : (
                  <Button onClick={handleToggleEdit} className="bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 shadow-md hover:-translate-y-0.5 transition-all">
                    Edit Profile
                  </Button>
                )}
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Col: Contact & Info */}
        <div className="space-y-6">
          <motion.div variants={itemVariants}>
            <GlassCard className="p-6">
              <h3 className="font-bold text-slate-900 dark:text-white mb-4">Contact Information</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                  <Mail className="w-5 h-5 text-slate-400" />
                  <span className="text-sm">{email}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                  <Phone className="w-5 h-5 text-slate-400" />
                  <span className="text-sm">{phone}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                  <MapPin className="w-5 h-5 text-slate-400" />
                  <span className="text-sm">{hospital}</span>
                </div>
              </div>
            </GlassCard>
          </motion.div>

          <motion.div variants={itemVariants}>
            <GlassCard className="p-6 bg-gradient-to-br from-blue-50/50 to-indigo-50/50 dark:from-blue-900/10 dark:to-indigo-900/10 border-blue-100 dark:border-blue-900/30">
              <h3 className="font-bold text-slate-900 dark:text-white mb-4">Verification Status</h3>
              <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
                <div className="p-2 bg-emerald-100 dark:bg-emerald-500/20 rounded-full">
                  <ShieldCheck className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <p className="font-bold">Verified Practitioner</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{docProfile.registration_number || user?.medicalCouncilNumber || 'MCR-12345678'}</p>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>

        {/* Right Col: Details */}
        <div className="md:col-span-2 space-y-6">
          <motion.div variants={itemVariants}>
            <GlassCard className="p-6">
              <h3 className="font-bold text-slate-900 dark:text-white mb-6">Professional Details</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {editing && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                      <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="bg-white dark:bg-slate-900 font-semibold" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Hospital / Clinic</label>
                      <Input value={form.hospital} onChange={e => setForm(f => ({ ...f, hospital: e.target.value }))} className="bg-white dark:bg-slate-900 font-semibold" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                      <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="bg-white dark:bg-slate-900 font-semibold" />
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Specialization</label>
                  <Input
                    value={editing ? form.specialisation : specialisation}
                    onChange={e => setForm(f => ({ ...f, specialisation: e.target.value }))}
                    readOnly={!editing}
                    className={editing ? 'bg-white dark:bg-slate-900 font-semibold' : 'bg-slate-50 dark:bg-slate-800 font-semibold'}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Years of Experience</label>
                  <Input
                    value={editing ? form.experience : experience}
                    onChange={e => setForm(f => ({ ...f, experience: e.target.value }))}
                    readOnly={!editing}
                    className={editing ? 'bg-white dark:bg-slate-900 font-semibold' : 'bg-slate-50 dark:bg-slate-800 font-semibold'}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Short Biography</label>
                  <textarea 
                    value={editing ? form.bio : bio}
                    onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                    className={`w-full h-24 px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none dark:text-white text-xs leading-relaxed ${editing ? 'bg-white dark:bg-slate-900' : 'bg-slate-50 dark:bg-slate-800'}`}
                    readOnly={!editing}
                  ></textarea>
                </div>
              </div>
            </GlassCard>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <motion.div variants={itemVariants}>
              <GlassCard className="p-6">
                <h4 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-500" /> Education
                </h4>
                <ul className="space-y-4">
                  <li className="relative pl-4 border-l-2 border-indigo-200 dark:border-indigo-800">
                    <p className="font-bold text-sm text-slate-900 dark:text-white">MD in Cardiology</p>
                    <p className="text-xs text-slate-500">Harvard Medical School, 2014</p>
                  </li>
                  <li className="relative pl-4 border-l-2 border-indigo-200 dark:border-indigo-800">
                    <p className="font-bold text-sm text-slate-900 dark:text-white">MBBS</p>
                    <p className="text-xs text-slate-500">University of California, 2010</p>
                  </li>
                </ul>
              </GlassCard>
            </motion.div>

            <motion.div variants={itemVariants}>
              <GlassCard className="p-6">
                <h4 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" /> Awards
                </h4>
                <ul className="space-y-4">
                  <li className="relative pl-4 border-l-2 border-amber-200 dark:border-amber-800">
                    <p className="font-bold text-sm text-slate-900 dark:text-white">Excellence in Patient Care</p>
                    <p className="text-xs text-slate-500">American Heart Association, 2023</p>
                  </li>
                  <li className="relative pl-4 border-l-2 border-amber-200 dark:border-amber-800">
                    <p className="font-bold text-sm text-slate-900 dark:text-white">Best Researcher Award</p>
                    <p className="text-xs text-slate-500">Cardiology Society, 2021</p>
                  </li>
                </ul>
              </GlassCard>
            </motion.div>
          </div>

        </div>
      </div>

    </motion.div>
  )
}

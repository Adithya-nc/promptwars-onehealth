import Brand from '../../../components/ui/Brand'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { useAuthStore } from '../../../store/authStore'
import { Button, Input, GlassCard } from '../../../components/ui'
import doctorService from '../../../services/doctorService'
import { HealthcareBackground } from '../../../components/layout/HealthcareBackground'

export function DoctorLogin() {
  const navigate = useNavigate()
  const setUser = useAuthStore(state => state.setUser)
  const [isLoading, setLoading] = useState(false)
  
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await doctorService.loginDoctor({ email, password })
      const doc = res.doctor || { name: email.split('@')[0], email, role: 'doctor' }
      setUser(doc, res.token || 'mock-token', 'doctor')
      navigate('/doctor/dashboard')
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Login failed. Please check credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300">
      {/* Healthcare Clinical Themed Background */}
      <HealthcareBackground variant="doctor" />

      <div className="w-full max-w-5xl relative z-10 flex flex-col md:flex-row min-h-[600px]">
        {/* Left Side: Branding / Info */}
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="hidden md:flex md:w-1/2 bg-gradient-to-br from-[#061933] to-[#0a386e] p-9 lg:p-12 text-white flex-col justify-between relative overflow-hidden rounded-3xl md:rounded-r-none md:rounded-l-3xl shadow-xl"
        >
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl opacity-50 translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl opacity-50 -translate-x-1/2 translate-y-1/2" />
          
          <div className="relative z-10">
            <Link className="inline-flex mb-12" to="/"><Brand pro inverse /></Link>
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="text-3xl lg:text-4xl text-white font-bold leading-tight mb-8"
            >
              Your patients and their records in one place.
            </motion.h1>
            
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="space-y-4 text-blue-100/90 text-sm font-medium"
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                <span>AI-powered consultation summaries</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                <span>Shared patient health passports</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                <span>Patient feedback and analytics</span>
              </div>
            </motion.div>
          </div>
          
          <div className="relative z-10 text-xs text-blue-200/70">
            OneHealth Pro
          </div>
        </motion.div>

        {/* Right Side: Login Form */}
        <motion.div 
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="md:w-1/2"
        >
          <GlassCard className="h-full rounded-3xl md:rounded-l-none md:rounded-r-3xl flex flex-col justify-center p-6 lg:p-12 relative z-10 border-l-0 dark:border-white/5">
            <Link className="inline-flex mb-8 md:hidden" to="/"><Brand pro /></Link>

            <div className="max-w-md w-full mx-auto">
              <div>
                <h2 className="text-3xl font-black text-[var(--color-text-primary)] mb-2">Welcome back, Doctor</h2>
                <p className="text-[var(--color-text-secondary)] text-sm mb-8">Sign in to access your dashboard and patient records.</p>
                
                {error && (
                  <div role="alert" className="p-3 mb-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl text-xs text-red-600 font-semibold">
                    {error}
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-5">
                  <Input label="Professional Email" type="email" autoComplete="username"
                    placeholder="doctor@hospital.com" value={email} onChange={e => setEmail(e.target.value)} required />
                  <Input label="Password" type="password" autoComplete="current-password"
                    placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />

                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/10 hover:shadow-xl hover:shadow-blue-500/20 transition-all duration-300"
                      isLoading={isLoading}
                    >
                      Sign In
                      <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </motion.div>
                </form>
                
                <p className="mt-8 text-center text-sm text-[var(--color-text-secondary)]">
                  New to OneHealth?{' '}
                  <Link to="/doctor/register" className="font-semibold text-blue-600 hover:text-blue-500 hover:underline">
                    Register your practice
                  </Link>
                </p>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  )
}

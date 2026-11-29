import { create } from 'zustand'
import { persist } from 'zustand/middleware'

function clearSessionCaches() {
  try {
    localStorage.removeItem('onehealth-user')
    localStorage.removeItem('onehealth-records')
    localStorage.removeItem('onehealth-medications')
  } catch {
    // Ignore in non-browser context
  }
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      role: 'patient', // 'patient' | 'doctor' | 'admin'
      token: null,
      isAuthenticated: false,
      isLoading: false,

      setUser: (user, token, role) => {
        const prevUid = get().user?.uid
        if (prevUid && user?.uid && prevUid !== user.uid) {
          clearSessionCaches()
        }
        set({
          user,
          token,
          role: role || 'patient',
          isAuthenticated: !!user,
        })
      },

      logout: () => {
        clearSessionCaches()
        set({
          user: null,
          token: null,
          role: 'patient',
          isAuthenticated: false,
        })
      },

      setLoading: (isLoading) => set({ isLoading }),
    }),
    { name: 'onehealth-auth', partialize: (s) => ({ user: s.user, role: s.role, isAuthenticated: s.isAuthenticated, token: s.token }) }
  )
)

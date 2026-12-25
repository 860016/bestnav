import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { API_BASE } from '../services/api'

interface AuthState {
  token: string | null
  username: string | null
  isAuthenticated: boolean
  isFirstLogin: boolean
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
  changePassword: (oldPassword: string, newPassword: string) => Promise<boolean>
  clearFirstLogin: () => void
  verifyToken: () => Promise<boolean>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      username: null,
      isAuthenticated: false,
      isFirstLogin: false,

      login: async (username: string, password: string) => {
        try {
          const response = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
            signal: AbortSignal.timeout(10000),
          })

          if (!response.ok) {
            return false
          }

          const data = await response.json()
          set({
            token: data.token,
            username: data.username,
            isAuthenticated: true,
            isFirstLogin: data.isFirstLogin || false,
          })
          return true
        } catch {
          return false
        }
      },

      logout: () => {
        set({
          token: null,
          username: null,
          isAuthenticated: false,
          isFirstLogin: false,
        })
      },

      changePassword: async (oldPassword: string, newPassword: string) => {
        try {
          const { token } = get()
          const response = await fetch(`${API_BASE}/api/auth/change-password`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ oldPassword, newPassword }),
            signal: AbortSignal.timeout(10000),
          })

          if (!response.ok) return false

          const data = await response.json()
          if (data.token) {
            set({ token: data.token, isFirstLogin: false })
          } else {
            set({ isFirstLogin: false })
          }
          return true
        } catch {
          return false
        }
      },

      clearFirstLogin: () => {
        set({ isFirstLogin: false })
      },

      verifyToken: async () => {
        const { token } = get()
        if (!token) return false

        try {
          const response = await fetch(`${API_BASE}/api/auth/verify`, {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(5000),
          })
          if (response.ok) return true
          // Token invalid — logout
          set({ token: null, username: null, isAuthenticated: false })
          return false
        } catch {
          // Backend unreachable — keep existing auth state
          return true
        }
      },
    }),
    {
      name: 'best-nav-auth',
    }
  )
)

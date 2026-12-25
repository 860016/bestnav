import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type LayoutMode = 'grid' | 'list' | 'compact'

const MOBILE_BREAKPOINT = 768

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false
  return window.innerWidth <= MOBILE_BREAKPOINT
}

interface LayoutModeState {
  mode: LayoutMode
  statusExpanded: boolean
  setMode: (mode: LayoutMode) => void
  toggleStatus: () => void
}

export const useLayoutModeStore = create<LayoutModeState>()(
  persist(
    (set) => ({
      mode: isMobileDevice() ? 'compact' : 'grid',
      statusExpanded: true,
      setMode: (mode) => set({ mode }),
      toggleStatus: () => set((s) => ({ statusExpanded: !s.statusExpanded })),
    }),
    { name: 'best-nav-layout-mode' }
  )
)

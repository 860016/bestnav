import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemePreset = 'dark' | 'light'

interface ThemeState {
  theme: ThemePreset
  setTheme: (theme: ThemePreset) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'light',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'theme-storage',
      migrate: (persistedState: unknown) => {
        const state = persistedState as { theme?: string }
        // 旧版有 ocean/forest/sunset/nord 等主题，统一迁移为 dark
        if (state.theme && !['dark', 'light'].includes(state.theme)) {
          state.theme = 'dark'
        }
        return state
      },
      version: 2,
    }
  )
)

/** 获取主题的基础模式（dark/light），用于组件逻辑判断 */
export function getBaseMode(theme: ThemePreset): 'dark' | 'light' {
  return theme === 'light' ? 'light' : 'dark'
}

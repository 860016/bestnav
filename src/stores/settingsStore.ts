import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BackgroundSettings, CardConfig } from '../types'
import { DEFAULT_CARD_CONFIG } from '../types'
import { getAuthHeaders } from '../services/api'
import { enqueueSave } from './saveQueue'

interface SettingsState {
  background: BackgroundSettings
  cardConfig: CardConfig[]
  updateBackground: (settings: Partial<BackgroundSettings>) => void
  resetBackground: () => void
  updateCardConfig: (id: string, updates: Partial<CardConfig>) => void
  toggleCardVisibility: (id: string) => void
  reorderCards: (cards: CardConfig[]) => void
  ensureNewCards: () => void
  loadFromBackend: () => Promise<void>
}

// ── Debounced backend save (read-merge-write 避免覆盖其他 store) ──
let saveTimer: ReturnType<typeof setTimeout> | null = null

async function mergeAndSaveToBackend(settingsData: { background: BackgroundSettings; cardConfig: CardConfig[] }) {
  try {
    const headers = getAuthHeaders()
    if (!headers.Authorization) return

    let existingData: Record<string, unknown> = {}
    try {
      const loadRes = await fetch('/api/data/load', { headers })
      if (loadRes.ok) {
        const { data } = await loadRes.json()
        if (data && typeof data === 'object') existingData = data as Record<string, unknown>
      }
    } catch { /* 首次加载无数据 */ }

    const mergedData = { ...existingData, settings: settingsData }

    const res = await fetch('/api/data/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ data: mergedData }),
    })
    if (!res.ok) {
      console.warn('设置数据后端同步失败')
    }
  } catch {
    console.warn('设置数据后端同步失败')
  }
}

function debouncedSaveToBackend(data: { background: BackgroundSettings; cardConfig: CardConfig[] }) {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => enqueueSave(() => mergeAndSaveToBackend(data)), 2000)
}

function syncToBackend() {
  const { background, cardConfig } = useSettingsStore.getState()
  debouncedSaveToBackend({ background, cardConfig })
}

// 页面关闭前强制同步
window.addEventListener('beforeunload', () => {
  if (saveTimer) {
    clearTimeout(saveTimer)
    try {
      const headers = getAuthHeaders()
      if (headers.Authorization) {
        const state = useSettingsStore.getState()
        mergeAndSaveToBackend({ background: state.background, cardConfig: state.cardConfig })
      }
    } catch { /* ignore */ }
  }
})

const DEFAULT_BACKGROUND: BackgroundSettings = {
  type: 'solid',
  value: '#ffffff',
  enableRotation: false,
  rotationInterval: 300000,
  blur: 0,
  opacity: 1,
  overlayColor: '',
  fitMode: 'cover'
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      background: DEFAULT_BACKGROUND,
      cardConfig: DEFAULT_CARD_CONFIG,

      updateBackground: (settings) => {
        set((state) => ({
          background: { ...state.background, ...settings }
        }))
        syncToBackend()
      },

      resetBackground: () => {
        set({ background: DEFAULT_BACKGROUND })
        syncToBackend()
      },

      updateCardConfig: (id, updates) => {
        set((state) => ({
          cardConfig: state.cardConfig.map((config) =>
            config.id === id ? { ...config, ...updates } : config
          )
        }))
        syncToBackend()
      },

      toggleCardVisibility: (id) => {
        set((state) => ({
          cardConfig: state.cardConfig.map((config) =>
            config.id === id ? { ...config, visible: !config.visible } : config
          )
        }))
        syncToBackend()
      },

      reorderCards: (cards) => {
        set({
          cardConfig: cards.map((card, index) => ({
            ...card,
            order: index
          }))
        })
        syncToBackend()
      },

      ensureNewCards: () => {
        const current = get().cardConfig
        const currentIds = new Set(current.map(c => c.id))
        const newCards = DEFAULT_CARD_CONFIG.filter(c => !currentIds.has(c.id))
        if (newCards.length > 0) {
          set({ cardConfig: [...current, ...newCards] })
          syncToBackend()
        }
      },

      loadFromBackend: async () => {
        try {
          const headers = getAuthHeaders()
          if (!headers.Authorization) return

          const res = await fetch('/api/data/load', { headers })
          if (!res.ok) return

          const { data } = await res.json()
          if (data?.settings) {
            const s = data.settings
            if (s.background) set({ background: { ...DEFAULT_BACKGROUND, ...s.background } })
            if (s.cardConfig) {
              // 合并：保留本地新增的默认卡片，应用后端的可见性/顺序
              const backendIds = new Set(s.cardConfig.map((c: CardConfig) => c.id))
              const localOnly = get().cardConfig.filter(c => !backendIds.has(c.id))
              set({ cardConfig: [...s.cardConfig, ...localOnly] })
            }
          }
        } catch {
          // 后端不可达，使用本地数据
        }
      }
    }),
    {
      name: 'best-nav-settings',
      version: 2,
      onRehydrateStorage: () => (state) => {
        if (state && state.ensureNewCards) {
          setTimeout(() => state.ensureNewCards(), 0)
        }
      },
      migrate: (persisted: unknown, version: number) => {
        const state = persisted as { cardConfig?: CardConfig[]; background?: BackgroundSettings }
        // 已移除的卡片 id 列表
        const removedCardIds = ['clash', 'openclash', 'openclaw', 'commands', 'activity', 'note', 'countdown', 'status-dashboard']
        if (state.cardConfig) {
          const defaultIds = DEFAULT_CARD_CONFIG.map(c => c.id)
          const existingIds = state.cardConfig.map((c: CardConfig) => c.id)
          const missingIds = defaultIds.filter(id => !existingIds.includes(id))

          // 过滤掉已移除的卡片
          const migratedCards = state.cardConfig
            .filter((card: CardConfig) => !removedCardIds.includes(card.id))
            .map((card: CardConfig) => ({
              ...card,
              rowSpan: card.rowSpan ?? 1,
              visible: card.visible ?? true
            }))

          missingIds.forEach((id: string) => {
            const defaultCard = DEFAULT_CARD_CONFIG.find(c => c.id === id)
            if (defaultCard) {
              migratedCards.push({ ...defaultCard })
            }
          })

          // 版本 0->1: 迁移卡片配置
          // 版本 1->2: 重置背景为白色默认值（旧版默认是暗色渐变）
          let background = {
            ...DEFAULT_BACKGROUND,
            ...(state.background || {}),
            fitMode: state.background?.fitMode ?? 'cover',
          }

          // 如果是旧版本（version < 2），且背景是旧的暗色渐变，重置为白色
          if (version < 2) {
            const oldValue = state.background?.value
            if (oldValue === 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)') {
              background = { ...DEFAULT_BACKGROUND }
            }
          }

          return {
            ...state,
            cardConfig: migratedCards,
            background,
          }
        }
        return persisted as SettingsState
      }
    }
  )
)

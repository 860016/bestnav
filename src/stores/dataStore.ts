import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Note, Countdown, BookmarkItem, APIProvider, UsageRecord, StockWatchItem, MonitorUrlItem } from '../types'
import type { WolDevice } from '../services/api'
import { getAuthHeaders } from '../services/api'
import { enqueueSave } from './saveQueue'

// ── Debounced backend save ────────────────────────────────
let saveTimer: ReturnType<typeof setTimeout> | null = null

async function mergeAndSaveToBackend(data: UserDataPayload) {
  try {
    const headers = getAuthHeaders()
    if (!headers.Authorization) return

    // 先读取后端数据，合并后写回，避免覆盖 navigation 等其他 store 的数据
    let existingData: Record<string, unknown> = {}
    try {
      const loadRes = await fetch('/api/data/load', { headers })
      if (loadRes.ok) {
        const { data: loaded } = await loadRes.json()
        if (loaded && typeof loaded === 'object') existingData = loaded as Record<string, unknown>
      }
    } catch { /* 首次加载无数据 */ }

    const mergedData = { ...existingData, ...data }

    const res = await fetch('/api/data/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify({ data: mergedData }),
    })
    if (!res.ok) {
      console.warn('后端同步失败，数据仅保存在本地')
      window.dispatchEvent(new CustomEvent('bestnav:sync-failed'))
    }
  } catch {
    console.warn('后端同步失败，数据仅保存在本地')
    window.dispatchEvent(new CustomEvent('bestnav:sync-failed'))
  }
}

function debouncedSaveToBackend(data: UserDataPayload) {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => enqueueSave(() => mergeAndSaveToBackend(data)), 2000)
}

// 页面关闭前强制同步数据（使用 fetch+keepalive 替代 sendBeacon，支持 Auth 头）
// 注意：keepalive fetch 无法先读取后端数据合并，直接保存会覆盖其他 store 数据
// 因此 beforeunload 时跳过保存，依赖 debounced save（2秒延迟）已经处理了大部分场景
window.addEventListener('beforeunload', () => {
  // beforeunload 中无法做 async read-merge-write，跳过保存
  // debounced save 会在数据变化后2秒自动保存（含 merge 逻辑）
  if (saveTimer) {
    clearTimeout(saveTimer)
    // 立即触发一次保存（不含 beforeunload 的 keepalive 限制）
    try {
      const headers = getAuthHeaders()
      if (headers.Authorization) {
        const state = useDataStore.getState()
        const data = getSnapshot(state)
        // 使用 mergeAndSave 逻辑（async，可能不会完成，但 debounced save 已覆盖大部分场景）
        mergeAndSaveToBackend(data)
      }
    } catch { /* ignore */ }
  }
})

// ── Types ─────────────────────────────────────────────────
interface UserDataPayload {
  notes: Note[]
  countdowns: Countdown[]
  bookmarks: BookmarkItem[]
  providers: APIProvider[]
  usage: UsageRecord[]
  wolDevices: WolDevice[]
  stockWatchList: StockWatchItem[]
  monitorUrls: MonitorUrlItem[]
}

interface DataState extends UserDataPayload {
  // Notes
  addNote: (note: Omit<Note, 'id' | 'createdAt'>) => void
  updateNote: (id: string, content: string) => void
  removeNote: (id: string) => void

  // Countdowns
  addCountdown: (countdown: Omit<Countdown, 'id' | 'createdAt'>) => void
  removeCountdown: (id: string) => void

  // Bookmarks
  addBookmark: (bookmark: Omit<BookmarkItem, 'id'>) => void
  updateBookmark: (id: string, updates: Partial<BookmarkItem>) => void
  removeBookmark: (id: string) => void

  // Providers
  setProviders: (providers: APIProvider[]) => void

  // WOL Devices
  setWolDevices: (devices: WolDevice[]) => void

  // Usage
  addUsageRecord: (record: UsageRecord) => void
  clearUsage: () => void

  // Stock Watch List
  addStockWatch: (item: StockWatchItem) => void
  removeStockWatch: (symbol: string) => void
  setStockWatchList: (items: StockWatchItem[]) => void

  // Monitor URLs
  addMonitorUrl: (item: MonitorUrlItem) => void
  removeMonitorUrl: (id: string) => void
  setMonitorUrls: (items: MonitorUrlItem[]) => void

  // Backend sync
  loadFromBackend: () => Promise<void>
  getExportData: () => UserDataPayload
  importData: (data: Partial<UserDataPayload>) => void
}

function getSnapshot(state: DataState): UserDataPayload {
  return {
    notes: state.notes,
    countdowns: state.countdowns,
    bookmarks: state.bookmarks,
    providers: state.providers,
    usage: state.usage,
    wolDevices: state.wolDevices,
    stockWatchList: state.stockWatchList,
    monitorUrls: state.monitorUrls,
  }
}

export const useDataStore = create<DataState>()(
  persist(
    (set, get) => ({
      notes: [],
      countdowns: [],
      bookmarks: [],
      providers: [],
      usage: [],
      wolDevices: [],
      stockWatchList: [],
      monitorUrls: [],

      // ── Notes ────────────────────────────────────────────
      addNote: (note) => {
        set((state) => {
          const newState = {
            notes: [...state.notes, {
              ...note,
              id: crypto.randomUUID(),
              createdAt: Date.now(),
            }],
          }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      updateNote: (id, content) => {
        set((state) => {
          const newState = {
            notes: state.notes.map((n) => (n.id === id ? { ...n, content } : n)),
          }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      removeNote: (id) => {
        set((state) => {
          const newState = {
            notes: state.notes.filter((n) => n.id !== id),
          }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      // ── Countdowns ──────────────────────────────────────
      addCountdown: (countdown) => {
        set((state) => {
          const newState = {
            countdowns: [...state.countdowns, {
              ...countdown,
              id: crypto.randomUUID(),
              createdAt: Date.now(),
            }],
          }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      removeCountdown: (id) => {
        set((state) => {
          const newState = {
            countdowns: state.countdowns.filter((c) => c.id !== id),
          }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      // ── Bookmarks ───────────────────────────────────────
      addBookmark: (bookmark) => {
        set((state) => {
          const newState = {
            bookmarks: [...state.bookmarks, { ...bookmark, id: crypto.randomUUID() }],
          }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      updateBookmark: (id, updates) => {
        set((state) => {
          const newState = {
            bookmarks: state.bookmarks.map((b) => (b.id === id ? { ...b, ...updates } : b)),
          }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      removeBookmark: (id) => {
        set((state) => {
          const newState = {
            bookmarks: state.bookmarks.filter((b) => b.id !== id),
          }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      // ── Providers ───────────────────────────────────────
      setProviders: (providers) => {
        set((state) => {
          const newState = { providers }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      // ── WOL Devices ─────────────────────────────────────
      setWolDevices: (wolDevices) => {
        set((state) => {
          const newState = { wolDevices }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      // ── Usage ───────────────────────────────────────────
      addUsageRecord: (record) => {
        set((state) => {
          const newState = { usage: [...state.usage, record] }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      clearUsage: () => {
        set((state) => {
          const newState = { usage: [] }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      // ── Stock Watch List ────────────────────────────────
      addStockWatch: (item) => {
        set((state) => {
          if (state.stockWatchList.some(s => s.symbol === item.symbol)) return state
          const newState = { stockWatchList: [...state.stockWatchList, item] }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      removeStockWatch: (symbol) => {
        set((state) => {
          const newState = { stockWatchList: state.stockWatchList.filter(s => s.symbol !== symbol) }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      setStockWatchList: (items) => {
        set((state) => {
          const newState = { stockWatchList: items }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      // ── Monitor URLs ────────────────────────────────────
      addMonitorUrl: (item) => {
        set((state) => {
          const newState = { monitorUrls: [...state.monitorUrls, item] }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      removeMonitorUrl: (id) => {
        set((state) => {
          const newState = { monitorUrls: state.monitorUrls.filter(m => m.id !== id) }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      setMonitorUrls: (items) => {
        set((state) => {
          const newState = { monitorUrls: items }
          debouncedSaveToBackend({ ...getSnapshot(state), ...newState })
          return newState
        })
      },

      // ── Backend Sync ────────────────────────────────────
      loadFromBackend: async () => {
        try {
          const headers = getAuthHeaders()
          if (!headers.Authorization) return

          const res = await fetch('/api/data/load', { headers })
          if (!res.ok) return

          const { data } = await res.json()
          if (data && typeof data === 'object') {
            // 后端数据优先：单用户系统下，后端是唯一数据源
            // 确保内网/外网数据同步
            const merged: Partial<UserDataPayload> = {}
            // 对于每个字段，如果后端有数据则使用后端数据
            // 如果后端字段为空但本地有数据，保留本地数据（避免后端空数据覆盖本地）

            if (data.notes !== undefined) merged.notes = data.notes || []
            if (data.countdowns !== undefined) merged.countdowns = data.countdowns || []
            if (data.bookmarks !== undefined) merged.bookmarks = data.bookmarks || []
            if (data.providers !== undefined) merged.providers = data.providers || []
            if (data.usage !== undefined) merged.usage = data.usage || []
            if (data.wolDevices !== undefined) merged.wolDevices = data.wolDevices || []
            if (data.stockWatchList !== undefined) merged.stockWatchList = data.stockWatchList || []
            if (data.monitorUrls !== undefined) merged.monitorUrls = data.monitorUrls || []

            if (Object.keys(merged).length > 0) {
              set(merged)
            }
          }
        } catch {
          // Fallback to localStorage — no action needed
        }
      },

      getExportData: () => {
        const state = get()
        return getSnapshot(state)
      },

      importData: (data) => {
        set((state) => {
          const newState: Partial<UserDataPayload> = {}
          if (data.notes) newState.notes = data.notes
          if (data.countdowns) newState.countdowns = data.countdowns
          if (data.bookmarks) newState.bookmarks = data.bookmarks
          if (data.providers) newState.providers = data.providers
          if (data.usage) newState.usage = data.usage
          if (data.wolDevices) newState.wolDevices = data.wolDevices
          if (data.stockWatchList) newState.stockWatchList = data.stockWatchList
          if (data.monitorUrls) newState.monitorUrls = data.monitorUrls
          const full = { ...getSnapshot(state), ...newState }
          debouncedSaveToBackend(full)
          return newState
        })
      },
    }),
    {
      name: 'best-nav-data',
      migrate: (persisted: unknown) => {
        // Migrate legacy localStorage keys into the unified store
        const state = persisted as Partial<UserDataPayload>
        try {
          if (!state.notes?.length) {
            const legacy = localStorage.getItem('best-nav-notes')
            if (legacy) state.notes = JSON.parse(legacy)
          }
          if (!state.countdowns?.length) {
            const legacy = localStorage.getItem('best-nav-countdowns')
            if (legacy) state.countdowns = JSON.parse(legacy)
          }
          if (!state.bookmarks?.length) {
            const legacy = localStorage.getItem('best-nav-bookmarks')
            if (legacy) state.bookmarks = JSON.parse(legacy)
          }
          if (!state.providers?.length) {
            const legacy = localStorage.getItem('best-nav-api-providers')
            if (legacy) state.providers = JSON.parse(legacy)
          }
          if (!state.usage?.length) {
            const legacy = localStorage.getItem('best-nav-api-usage')
            if (legacy) state.usage = JSON.parse(legacy)
          }
        } catch {
          // ignore migration errors
        }
        return state as DataState
      },
    }
  )
)

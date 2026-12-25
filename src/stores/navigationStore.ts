import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { NavigationItem, Category } from '../types'
import { DEFAULT_CATEGORIES } from '../types'
import { getAuthHeaders } from '../services/api'
import { enqueueSave } from './saveQueue'

// ── Debounced backend save ────────────────────────────────
let saveTimer: ReturnType<typeof setTimeout> | null = null

async function mergeAndSaveToBackend(navigationData: { items: NavigationItem[]; categories: Category[]; networkMode: string }) {
  try {
    const headers = getAuthHeaders()
    if (!headers.Authorization) return

    // 先读取当前后端数据，合并 navigation 字段后写回，避免覆盖 dataStore 的数据
    let existingData: Record<string, unknown> = {}
    try {
      const loadRes = await fetch('/api/data/load', { headers })
      if (loadRes.ok) {
        const { data } = await loadRes.json()
        if (data && typeof data === 'object') existingData = data as Record<string, unknown>
      }
    } catch { /* 首次加载无数据 */ }

    const mergedData = { ...existingData, navigation: navigationData }

    const res = await fetch('/api/data/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ data: mergedData }),
    })
    if (!res.ok) {
      console.warn('导航数据后端同步失败')
    }
  } catch {
    console.warn('导航数据后端同步失败')
  }
}

function debouncedSaveToBackend(data: { items: NavigationItem[]; categories: Category[]; networkMode: string }) {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => enqueueSave(() => mergeAndSaveToBackend(data)), 2000)
}

// 点击计数单独使用更长延迟的 debounce，避免高频点击导致过多请求
let clickSyncTimer: ReturnType<typeof setTimeout> | null = null
function debouncedClickSync() {
  if (clickSyncTimer) clearTimeout(clickSyncTimer)
  clickSyncTimer = setTimeout(() => {
    const { items, categories, networkMode } = useNavigationStore.getState()
    enqueueSave(() => mergeAndSaveToBackend({ items, categories, networkMode }))
  }, 5000)
}

// 页面关闭前强制同步
// 注意：beforeunload 中无法做 async read-merge-write，直接保存会覆盖其他 store 数据
// 因此 beforeunload 时跳过保存，依赖 debounced save（2秒延迟）已经处理了大部分场景
window.addEventListener('beforeunload', () => {
  if (saveTimer || clickSyncTimer) {
    clearTimeout(saveTimer!)
    clearTimeout(clickSyncTimer!)
    // 立即触发一次 mergeAndSave（async，可能不会完成，但 debounced save 已覆盖大部分场景）
    try {
      const headers = getAuthHeaders()
      if (headers.Authorization) {
        const state = useNavigationStore.getState()
        mergeAndSaveToBackend({ items: state.items, categories: state.categories, networkMode: state.networkMode })
      }
    } catch { /* ignore */ }
  }
})

function syncToBackend() {
  const { items, categories, networkMode } = useNavigationStore.getState()
  debouncedSaveToBackend({ items, categories, networkMode })
}

interface NavigationState {
  items: NavigationItem[]
  categories: Category[]
  networkMode: 'intranet' | 'public'

  addItem: (item: Omit<NavigationItem, 'id' | 'createdAt' | 'updatedAt' | 'clickCount' | 'lastClickedAt'>) => void
  updateItem: (id: string, updates: Partial<NavigationItem>) => void
  removeItem: (id: string) => void
  reorderItems: (categoryId: string, itemIds: string[]) => void

  addCategory: (category: Omit<Category, 'id'> & { id?: string }) => void
  updateCategory: (id: string, updates: Partial<Category>) => void
  removeCategory: (id: string) => void
  toggleCategoryCollapse: (id: string) => void

  setNetworkMode: (mode: 'intranet' | 'public') => void

  recordClick: (id: string) => void

  getVisibleItems: (isLoggedIn: boolean) => NavigationItem[]
  getDisplayUrl: (item: NavigationItem) => string
  getAutoIcon: (url: string) => string

  loadFromBackend: () => Promise<void>
}

const DEFAULT_ITEMS: NavigationItem[] = [
  {
    id: '1',
    name: 'Emby',
    description: '媒体服务器',
    intranetUrl: 'http://nas.example.local:8096',
    publicUrl: 'https://emby.example.com',
    iconType: 'preset',
    iconPreset: 'film',
    category: 'media',
    order: 0,
    showWhenLoggedOut: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    clickCount: 0,
    lastClickedAt: 0
  },
  {
    id: '2',
    name: 'qBittorrent',
    description: 'BT下载工具',
    intranetUrl: 'http://nas.example.local:8080',
    publicUrl: 'https://qb.example.com',
    iconType: 'preset',
    iconPreset: 'download',
    category: 'download',
    order: 0,
    showWhenLoggedOut: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    clickCount: 0,
    lastClickedAt: 0
  },
  {
    id: '3',
    name: 'Portainer',
    description: 'Docker管理面板',
    intranetUrl: 'http://nas.example.local:9000',
    publicUrl: 'https://portainer.example.com',
    iconType: 'preset',
    iconPreset: 'settings',
    category: 'system',
    order: 0,
    showWhenLoggedOut: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    clickCount: 0,
    lastClickedAt: 0
  }
]

export const useNavigationStore = create<NavigationState>()(
  persist(
    (set, get) => ({
      items: DEFAULT_ITEMS,
      categories: DEFAULT_CATEGORIES,
      networkMode: 'intranet',

      addItem: (item) => {
        const newItem: NavigationItem = {
          ...item,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          clickCount: 0,
          lastClickedAt: 0
        }
        set((state) => ({ items: [...state.items, newItem] }))
        syncToBackend()
      },

      updateItem: (id, updates) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, ...updates, updatedAt: Date.now() } : item
          )
        }))
        syncToBackend()
      },

      removeItem: (id) => {
        set((state) => ({ items: state.items.filter((item) => item.id !== id) }))
        syncToBackend()
      },

      reorderItems: (categoryId, itemIds) => {
        set((state) => ({
          items: state.items.map((item) => {
            if (item.category === categoryId) {
              const newOrder = itemIds.indexOf(item.id)
              return { ...item, order: newOrder >= 0 ? newOrder : item.order }
            }
            return item
          })
        }))
        syncToBackend()
      },

      addCategory: (category) => {
        const newCategory: Category = {
          ...category,
          id: category.id || crypto.randomUUID()
        }
        set((state) => ({ categories: [...state.categories, newCategory] }))
        syncToBackend()
      },

      updateCategory: (id, updates) => {
        set((state) => ({
          categories: state.categories.map((cat) =>
            cat.id === id ? { ...cat, ...updates } : cat
          )
        }))
        syncToBackend()
      },

      removeCategory: (id) => {
        // 删除分类时，将该分类下的 item 移到第一个分类（而非删除 item）
        set((state) => {
          const remainingCats = state.categories.filter((cat) => cat.id !== id)
          const fallbackCat = remainingCats[0]?.id || ''
          return {
            categories: remainingCats,
            items: state.items.map((item) =>
              item.category === id ? { ...item, category: fallbackCat } : item
            ),
          }
        })
        syncToBackend()
      },

      toggleCategoryCollapse: (id) => {
        set((state) => ({
          categories: state.categories.map((cat) =>
            cat.id === id ? { ...cat, isCollapsed: !cat.isCollapsed } : cat
          )
        }))
        syncToBackend()
      },

      setNetworkMode: (mode) => {
        set({ networkMode: mode })
        syncToBackend()
      },

      recordClick: (id) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id
              ? { ...item, clickCount: (item.clickCount || 0) + 1, lastClickedAt: Date.now() }
              : item
          )
        }))
        // 点击计数使用更长延迟的 debounce 同步，平衡频率与多设备一致性
        debouncedClickSync()
      },

      getVisibleItems: (isLoggedIn) => {
        const { items } = get()
        if (isLoggedIn) return items
        return items.filter((item) => item.showWhenLoggedOut)
      },

      getDisplayUrl: (item) => {
        const { networkMode } = get()
        if (networkMode === 'intranet' && item.intranetUrl) {
          return item.intranetUrl
        }
        if (networkMode === 'public' && item.publicUrl) {
          return item.publicUrl
        }
        return item.intranetUrl || item.publicUrl || ''
      },

      getAutoIcon: (url) => {
        if (!url) return 'globe'
        try {
          const domain = new URL(url).hostname
          // 使用国内可访问的 favicon 服务，优先 DuckDuckGo，兜底 Google
          return `https://icons.duckduckgo.com/ip3/${domain}.ico`
        } catch {
          return 'globe'
        }
      },

      loadFromBackend: async () => {
        try {
          const headers = getAuthHeaders()
          if (!headers.Authorization) return

          const res = await fetch('/api/data/load', { headers })
          if (!res.ok) return

          const { data } = await res.json()
          if (data?.navigation) {
            // 后端数据优先：单用户系统下，后端是唯一数据源
            // 确保内网/外网数据同步
            if (data.navigation.items !== undefined) {
              set({
                items: data.navigation.items || [],
                categories: data.navigation.categories || [],
                networkMode: data.navigation.networkMode || 'online',
              })
            }
          }
        } catch {
          // 后端不可达，使用本地数据
        }
      },
    }),
    {
      name: 'best-nav-navigation',
      migrate: (persistedState: unknown) => {
        const state = persistedState as { items?: NavigationItem[] }
        if (state.items) {
          state.items = state.items.map((item) => ({
            ...item,
            clickCount: item.clickCount ?? 0,
            lastClickedAt: item.lastClickedAt ?? 0,
          }))
        }
        return state
      },
      version: 1
    }
  )
)

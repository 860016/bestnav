import { create } from 'zustand'
import { fetchStockQuotes } from '../services/api'
import type { StockQuote } from '../services/api'

interface StockCacheState {
  quotes: StockQuote[]
  lastFetchAt: number
  loading: boolean
  fetchQuotes: (symbols: string[], force?: boolean) => Promise<void>
}

// 缓存有效期：30秒（与定时刷新间隔一致）
const CACHE_TTL = 30 * 1000

export const useStockCacheStore = create<StockCacheState>((set, get) => ({
  quotes: [],
  lastFetchAt: 0,
  loading: false,

  fetchQuotes: async (symbols: string[], force = false) => {
    if (symbols.length === 0) {
      set({ quotes: [], lastFetchAt: Date.now() })
      return
    }

    const { loading, lastFetchAt } = get()
    const now = Date.now()

    // 如果正在加载，跳过
    if (loading) return

    // 如果缓存未过期且非强制刷新，跳过
    if (!force && now - lastFetchAt < CACHE_TTL && get().quotes.length > 0) return

    set({ loading: true })
    try {
      const data = await fetchStockQuotes(symbols)
      set({ quotes: data, lastFetchAt: Date.now(), loading: false })
    } catch {
      set({ loading: false })
    }
  },
}))

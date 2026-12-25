const CACHE_PREFIX = 'best-nav-cache-v4-'
const DEFAULT_TTL = 5 * 60 * 1000
// 缓存过期后仍可使用的宽限期（stale-while-revalidate）
const STALE_GRACE = 60 * 1000

function getUserId(): string {
  try {
    const stored = localStorage.getItem('best-nav-auth')
    if (stored) {
      const parsed = JSON.parse(stored)
      return parsed?.state?.username || 'anonymous'
    }
  } catch { /* ignore */ }
  return 'anonymous'
}

interface CacheItem<T> {
  data: T
  timestamp: number
  ttl: number
}

export class ApiCache {
  private static instance: ApiCache

  static getInstance(): ApiCache {
    if (!ApiCache.instance) {
      ApiCache.instance = new ApiCache()
    }
    return ApiCache.instance
  }

  private getCacheKey(key: string): string {
    return `${CACHE_PREFIX}${getUserId()}-${key}`
  }

  /**
   * 获取缓存数据。
   * - 未过期：直接返回
   * - 已过期但在宽限期内：返回过期数据（由 fetchWithCache 后台刷新）
   * - 超出宽限期：返回 null
   */
  get<T>(key: string): T | null {
    try {
      const item = localStorage.getItem(this.getCacheKey(key))
      if (!item) return null

      const cached: CacheItem<T> = JSON.parse(item)
      const now = Date.now()
      const age = now - cached.timestamp

      // 超出 TTL + 宽限期，彻底失效
      if (age > cached.ttl + STALE_GRACE) {
        this.remove(key)
        return null
      }

      return cached.data
    } catch {
      return null
    }
  }

  /** 检查缓存是否已过期（但可能仍在宽限期内） */
  isStale(key: string): boolean {
    try {
      const item = localStorage.getItem(this.getCacheKey(key))
      if (!item) return true

      const cached: CacheItem<unknown> = JSON.parse(item)
      return Date.now() - cached.timestamp > cached.ttl
    } catch {
      return true
    }
  }

  set<T>(key: string, data: T, ttl: number = DEFAULT_TTL): void {
    try {
      const item: CacheItem<T> = {
        data,
        timestamp: Date.now(),
        ttl
      }
      localStorage.setItem(this.getCacheKey(key), JSON.stringify(item))
    } catch (e) {
      console.warn('Cache set failed:', e)
    }
  }

  remove(key: string): void {
    localStorage.removeItem(this.getCacheKey(key))
  }

  clear(): void {
    const keys = Object.keys(localStorage)
    keys.forEach(key => {
      if (key.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(key)
      }
    })
  }

  clearForUser(): void {
    const prefix = `${CACHE_PREFIX}${getUserId()}-`
    const keys = Object.keys(localStorage)
    keys.forEach(key => {
      if (key.startsWith(prefix)) {
        localStorage.removeItem(key)
      }
    })
  }

  /**
   * stale-while-revalidate 策略：
   * 1. 缓存未过期 → 直接返回缓存
   * 2. 缓存已过期但在宽限期内 → 先返回过期数据，后台刷新
   * 3. 无缓存 → 等待网络请求
   */
  async fetchWithCache<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number = DEFAULT_TTL
  ): Promise<T> {
    const cached = this.get<T>(key)

    if (cached !== null) {
      // 如果缓存已过期（但在宽限期内），后台刷新
      if (this.isStale(key)) {
        fetcher().then(data => this.set(key, data, ttl)).catch(() => { /* ignore */ })
      }
      return cached
    }

    // 无缓存，等待网络请求
    const data = await fetcher()
    // 不缓存明确标记为错误且无有效数据的响应
    // DockerStats: isOnline=false + error → 短暂缓存（避免频繁重试）
    // WeatherForecast: forecast=[] + error → 不缓存（下次重试）
    if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>
      if ('error' in obj && obj.error) {
        // 有 error 字段，检查是否同时有有效业务数据
        const hasValidData = ('isOnline' in obj && obj.isOnline === true) ||
          ('forecast' in obj && Array.isArray(obj.forecast) && obj.forecast.length > 0) ||
          ('containers' in obj && Array.isArray(obj.containers) && obj.containers.length > 0)
        if (!hasValidData) {
          // Docker 连接失败时短暂缓存 30 秒，避免频繁重试
          if ('isOnline' in obj && obj.isOnline === false) {
            this.set(key, data, 30 * 1000)
          }
          return data
        }
      }
    }
    this.set(key, data, ttl)
    return data
  }
}

export const apiCache = ApiCache.getInstance()

export const CACHE_KEYS = {
  SYSTEM_STATS: 'system-stats',
  IP_INFO: 'ip-info',
  WEATHER: 'weather',
  WEATHER_FORECAST: 'weather-forecast',
  DOCKER_STATS: 'docker-stats',
  PING_RESULTS: 'ping-results',
  STORAGE_INFO: 'storage-info',
} as const

export const CACHE_TTL = {
  SYSTEM_STATS: 5 * 1000,
  IP_INFO: 60 * 1000,
  WEATHER: 10 * 60 * 1000,
  WEATHER_FORECAST: 10 * 60 * 1000,
  DOCKER_STATS: 60 * 1000,
  PING_RESULTS: 30 * 1000,
  STORAGE_INFO: 30 * 1000,
} as const

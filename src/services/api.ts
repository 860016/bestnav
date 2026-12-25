import type {
  SystemStats,
  DockerStats,
  WeatherInfo,
  WeatherForecast,
  PingResult,
  IpInfo,
} from '../types'
import { apiCache, CACHE_KEYS, CACHE_TTL } from './cache'

// ── API Base URL ──────────────────────────────────────────
function getApiBase(): string {
  if (import.meta.env.VITE_API_BASE) {
    return import.meta.env.VITE_API_BASE
  }
  // 默认使用同源请求：
  // - 开发模式：由 vite proxy 将 /api 转发到后端
  // - 生产模式：由 nginx 将 /api 反向代理到后端
  try {
    const url = new URL(window.location.href)
    return url.origin
  } catch {
    return 'http://localhost:3001'
  }
}

export const API_BASE = getApiBase()

// ── Auth Token ────────────────────────────────────────────
export function getAuthHeaders(): Record<string, string> {
  try {
    const stored = localStorage.getItem('best-nav-auth')
    if (stored) {
      const parsed = JSON.parse(stored)
      const token = parsed?.state?.token
      if (token) {
        return { Authorization: `Bearer ${token}` }
      }
    }
  } catch {
    // ignore
  }
  return {}
}

// ── Fetch Helper ──────────────────────────────────────────
async function apiFetch<T>(
  path: string,
  options?: { timeout?: number; skipAuth?: boolean }
): Promise<T> {
  const { timeout = 10000, skipAuth = false } = options || {}

  const url = `${API_BASE}${path}`
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(skipAuth ? {} : getAuthHeaders()),
  }

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(timeout),
  })

  if (response.status === 401 && !skipAuth) {
    // Token expired — clear auth state, let UI handle re-login gracefully
    const hadToken = !!getAuthHeaders().Authorization
    if (hadToken) {
      localStorage.removeItem('best-nav-auth')
      // Dispatch custom event so App can handle re-login without full page reload
      window.dispatchEvent(new CustomEvent('bestnav:auth-expired'))
    }
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`)
  }

  return response.json()
}

// ── API Functions ─────────────────────────────────────────

/** 获取系统资源信息 */
export async function fetchSystemStats(): Promise<SystemStats> {
  return apiCache.fetchWithCache(
    CACHE_KEYS.SYSTEM_STATS,
    () => apiFetch<SystemStats>('/api/system'),
    CACHE_TTL.SYSTEM_STATS
  )
}

/** 获取网络接口统计 */
export async function fetchNetworkStats(): Promise<{ interfaces: { name: string; rxBytes: number; txBytes: number }[]; timestamp: number }> {
  return apiFetch('/api/system/network', { timeout: 5000 })
}

/** 获取 Docker 容器状态 */
export async function fetchDockerStats(): Promise<DockerStats> {
  return apiCache.fetchWithCache(
    CACHE_KEYS.DOCKER_STATS,
    () => apiFetch<DockerStats>('/api/docker', { timeout: 30000 }),
    CACHE_TTL.DOCKER_STATS
  )
}

/** Docker 容器操作：启动/停止/重启 */
export async function dockerContainerAction(name: string, action: 'start' | 'stop' | 'restart'): Promise<{ success: boolean; message: string }> {
  const headers = { 'Content-Type': 'application/json', ...getAuthHeaders() }
  const res = await fetch(`${API_BASE}/api/docker/${encodeURIComponent(name)}/${action}`, {
    method: 'POST',
    headers,
    signal: AbortSignal.timeout(30000),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: `操作失败: ${res.status}` }))
    throw new Error(err.message || `操作失败: ${res.status}`)
  }
  return res.json()
}

/** 获取系统监听端口 */
export interface PortScanResult {
  port: number
  protocol: string
  bindAddr: string
  process: string
}
export async function fetchPortScan(): Promise<{ ports: PortScanResult[] }> {
  return apiCache.fetchWithCache(
    'port-scan',
    () => apiFetch<{ ports: PortScanResult[] }>('/api/network/ports', { timeout: 10000 }),
    30 * 1000
  )
}

/** 获取 IP 信息 */
export async function fetchIpInfo(): Promise<IpInfo> {
  return apiCache.fetchWithCache(
    CACHE_KEYS.IP_INFO,
    () => apiFetch<IpInfo>('/api/ip', { timeout: 15000 }),
    CACHE_TTL.IP_INFO
  )
}

/** 获取天气信息 */
export async function fetchWeather(city?: string): Promise<WeatherInfo> {
  const cacheKey = city ? `${CACHE_KEYS.WEATHER}-${city}` : CACHE_KEYS.WEATHER
  return apiCache.fetchWithCache(
    cacheKey,
    () => {
      const params = city ? `?city=${encodeURIComponent(city)}` : ''
      return apiFetch<WeatherInfo>(`/api/weather${params}`, { timeout: 15000 })
    },
    CACHE_TTL.WEATHER
  )
}

/** 执行 Ping 测试 */
export async function fetchWeatherForecast(city?: string): Promise<WeatherForecast> {
  const cacheKey = city ? `${CACHE_KEYS.WEATHER_FORECAST}-${city}` : CACHE_KEYS.WEATHER_FORECAST
  return apiCache.fetchWithCache(
    cacheKey,
    () => {
      const params = city ? `?city=${encodeURIComponent(city)}` : ''
      return apiFetch<WeatherForecast>(`/api/weather/forecast${params}`, { timeout: 15000 })
    },
    CACHE_TTL.WEATHER_FORECAST
  )
}

/** 执行 Ping 测试 */
export async function fetchPing(): Promise<PingResult[]> {
  return apiCache.fetchWithCache(
    CACHE_KEYS.PING_RESULTS,
    () => apiFetch<PingResult[]>('/api/ping', { timeout: 30000 }),
    CACHE_TTL.PING_RESULTS
  )
}

/** 健康检测（支持内网 TCP 检测） */
export async function healthCheck(urls: string[]): Promise<{ url: string; online: boolean; responseTime?: number }[]> {
  const headers = getAuthHeaders()
  const res = await fetch(`${API_BASE}/api/health-check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ urls }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) return urls.map(url => ({ url, online: false }))
  return res.json()
}

/** SSL 证书检测 */
export async function sslCheck(urls: string[]): Promise<SslCheckResult[]> {
  const headers = { 'Content-Type': 'application/json', ...getAuthHeaders() }
  const res = await fetch(`${API_BASE}/api/ssl-check`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ urls }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`SSL 检测失败: ${res.status}`)
  return res.json()
}

/** WOL 远程唤醒 */
export async function wakeOnLan(mac: string, broadcastIp?: string): Promise<{ success: boolean; message: string }> {
  const headers = { 'Content-Type': 'application/json', ...getAuthHeaders() }
  const res = await fetch(`${API_BASE}/api/wol`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ mac, broadcastIp }),
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: `唤醒失败: ${res.status}` }))
    throw new Error(err.message || `唤醒失败: ${res.status}`)
  }
  return res.json()
}

/** 创建分享配置 */
export async function createShare(data: { categories: unknown[]; items: unknown[] }): Promise<{ shareId: string; url: string }> {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json', ...getAuthHeaders() }
  const res = await fetch(`${API_BASE}/api/share/create`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: '创建分享失败' }))
    throw new Error(err.error || '创建分享失败')
  }
  return res.json()
}

/** 获取分享配置（无需认证） */
export async function getShare(shareId: string): Promise<{ categories: unknown[]; items: unknown[] }> {
  const response = await fetch(`${API_BASE}/api/share/${shareId}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: '获取分享失败' }))
    throw new Error(err.error || '获取分享失败')
  }
  return response.json()
}

/** 获取快捷命令列表 */
export async function fetchCommandList(): Promise<{ commands: CommandItem[] }> {
  return apiFetch('/api/commands/list')
}

/** 执行快捷命令 */
export async function executeCommand(commandId: string, host?: string): Promise<CommandResult> {
  const headers = getAuthHeaders()
  const res = await fetch('/api/commands/execute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ commandId, host }),
    signal: AbortSignal.timeout(60000),
  })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

/** 获取存储空间信息 */
export async function fetchStorageInfo(): Promise<StorageInfo> {
  return apiCache.fetchWithCache(
    CACHE_KEYS.STORAGE_INFO,
    () => apiFetch<StorageInfo>('/api/storage'),
    CACHE_TTL.STORAGE_INFO
  )
}

/** 获取活动日志 */
export async function fetchActivities(limit = 30): Promise<ActivityListResponse> {
  return apiFetch(`/api/activity?limit=${limit}`)
}

/** 清除活动日志 */
export async function clearActivities(): Promise<{ success: boolean }> {
  const headers = getAuthHeaders()
  const res = await fetch('/api/activity', {
    method: 'DELETE',
    headers,
  })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

/** 上传背景图 */
export async function uploadBackground(file: File): Promise<UploadBackgroundResult> {
  const formData = new FormData()
  formData.append('image', file)
  const headers = getAuthHeaders()
  const res = await fetch(`${API_BASE}/api/upload/background`, {
    method: 'POST',
    headers,
    body: formData,
    signal: AbortSignal.timeout(30000),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `上传失败: ${res.status}` }))
    throw new Error(err.error || '上传失败')
  }
  return res.json()
}

/** 删除背景图 */
export async function deleteBackground(filename: string): Promise<{ success: boolean }> {
  const headers = getAuthHeaders()
  const res = await fetch(`${API_BASE}/api/upload/background/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
    headers,
  })
  if (!res.ok) throw new Error(`删除失败: ${res.status}`)
  return res.json()
}

/** 获取背景图列表 */
export async function listBackgrounds(): Promise<BackgroundListResult> {
  return apiFetch('/api/upload/list')
}

// ── New Types ─────────────────────────────────────────────
export interface CommandItem {
  id: string
  label: string
  description: string
  icon: string
  category: string
  needsHost: boolean
  dangerous: boolean
  confirmMessage: string | null
}

export interface CommandResult {
  success: boolean
  output: string
  error: string
  commandId: string
}

export interface StoragePartition {
  device: string
  mount: string
  fileSystem: string
  label: string
  total: number
  used: number
  free: number
  percentage: number
  type?: string
  mediaType?: string
  ioStats?: { readBytes: number; writeBytes: number }
  inodes?: { total: number; used: number; free: number }
}

export interface StorageSummary {
  totalPartitions: number
  totalUsed: number
  totalSize: number
  totalFree: number
  totalPercentage: number
}

export interface StorageInfo {
  partitions: StoragePartition[]
  summary: StorageSummary | null
}

export interface ActivityRecord {
  id: string
  type: string
  title: string
  detail: string
  status: string
  timestamp: number
}

export interface ActivityListResponse {
  activities: ActivityRecord[]
}

export interface UploadBackgroundResult {
  success: boolean
  filename: string
  url: string
  size: number
}

export interface BackgroundImageItem {
  filename: string
  url: string
}

export interface BackgroundListResult {
  images: BackgroundImageItem[]
}

// ── Visitor API ───────────────────────────────────────────
export interface VisitorStats {
  totalVisits: number
  todayVisits: number
  totalUniqueVisitors: number
  todayUniqueVisitors: number
}

export interface VisitorRecord {
  ip: string
  firstVisit: number
  lastVisit: number
  visitCount: number
  userAgent: string
  lastPath: string
}

export async function pingVisitor(path?: string): Promise<VisitorStats> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  const authHeaders = getAuthHeaders()
  if (authHeaders.Authorization) headers.Authorization = authHeaders.Authorization

  const res = await fetch(`${API_BASE}/api/visitor/ping`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ path: path || '/' }),
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export async function fetchVisitorStats(): Promise<VisitorStats> {
  return apiFetch('/api/visitor/stats')
}

export async function fetchVisitorList(limit = 50): Promise<{ visitors: VisitorRecord[] }> {
  return apiFetch(`/api/visitor/list?limit=${limit}`)
}

// Re-export types for convenience
export type {
  SystemStats,
  DockerStats,
  WeatherInfo,
  WeatherForecast,
  PingResult,
  IpInfo,
}

// ── Service Monitor Types ─────────────────────────────────
export interface SslCheckResult {
  url: string
  hostname?: string
  issuer?: string
  validFrom?: string | null
  validTo?: string
  daysLeft?: number
  status?: 'safe' | 'warning' | 'expired'
  error?: string
}

export interface WolDevice {
  id: string
  name: string
  mac: string
  broadcastIp?: string
}

// ── Stock API ────────────────────────────────────────────
export interface StockQuote {
  symbol: string
  name: string
  current: string
  open: string
  prevClose: string
  high: string
  low: string
  change: string
  changePercent: string
  volume: number
  amount: number
  isUp: boolean
  isDown: boolean
}

export interface StockSearchResult {
  symbol: string
  name: string
  type: string
}

export async function fetchStockQuotes(symbols: string[]): Promise<StockQuote[]> {
  if (symbols.length === 0) return []
  try {
    const res = await fetch(`${API_BASE}/api/stock/quote?symbols=${symbols.join(',')}`, {
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.stocks || []
  } catch {
    return []
  }
}

export async function searchStock(keyword: string): Promise<StockSearchResult[]> {
  if (!keyword.trim()) return []
  try {
    const res = await fetch(`${API_BASE}/api/stock/search?keyword=${encodeURIComponent(keyword)}`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.results || []
  } catch {
    return []
  }
}

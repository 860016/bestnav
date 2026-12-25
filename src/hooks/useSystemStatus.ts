import { useState, useEffect, useCallback } from 'react'
import { fetchSystemStats, fetchWeather, fetchIpInfo, type WeatherInfo, type IpInfo } from '../services/api'

export interface SystemStatusData {
  cpu: number
  cpuCores: number
  memory: { used: number; total: number; percentage: number }
  disk: { used: number; total: number; percentage: number }
  network: { up: number; down: number }
  uptime: number
  temperature: number
  hostname: string
  isOnline: boolean
  weather: WeatherInfo | null
  ip: IpInfo | null
}

const INITIAL_DATA: SystemStatusData = {
  cpu: 0,
  cpuCores: 0,
  memory: { used: 0, total: 0, percentage: 0 },
  disk: { used: 0, total: 0, percentage: 0 },
  network: { up: 0, down: 0 },
  uptime: 0,
  temperature: -1,
  hostname: '',
  isOnline: true,
  weather: null,
  ip: null,
}

function toNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number') return val
  return parseFloat(String(val)) || fallback
}

const GB = 1024 ** 3

export function useSystemStatus(intervalMs = 10000) {
  const [data, setData] = useState<SystemStatusData>(INITIAL_DATA)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const refresh = useCallback(async (showLoading = false) => {
    if (showLoading) setIsRefreshing(true)
    try {
      const [sys, weather, ip] = await Promise.allSettled([
        fetchSystemStats(),
        fetchWeather(),
        fetchIpInfo(),
      ])

      setData((prev) => ({
        ...prev,
        ...(sys.status === 'fulfilled'
          ? {
              cpu: toNumber(sys.value.cpu),
              cpuCores: sys.value.cpuCores || navigator?.hardwareConcurrency || 4,
              memory: {
                used: sys.value.memory.used / GB,
                total: sys.value.memory.total / GB,
                percentage: toNumber(sys.value.memory.percentage),
              },
              disk: {
                used: sys.value.disk.used / GB,
                total: sys.value.disk.total / GB,
                percentage: toNumber(sys.value.disk.percentage),
              },
              network: { up: sys.value.network?.up ?? 0, down: sys.value.network?.down ?? 0 },
              uptime: sys.value.uptime,
              temperature: sys.value.temperature ?? -1,
              hostname: sys.value.hostname,
              isOnline: true,
            }
          : { isOnline: false }),
        weather: weather.status === 'fulfilled' ? weather.value : null,
        ip: ip.status === 'fulfilled' ? ip.value : null,
      }))
    } catch {
      setData((prev) => ({ ...prev, isOnline: false }))
    }
    setIsRefreshing(false)
  }, [])

  useEffect(() => {
    refresh()
    const interval = setInterval(() => refresh(), intervalMs)
    return () => clearInterval(interval)
  }, [refresh, intervalMs])

  return { data, refresh, isRefreshing }
}

/** 根据百分比返回状态颜色 */
export function getStatusColor(percent: number): string {
  if (percent < 50) return '#10b981'
  if (percent < 80) return '#f59e0b'
  return '#ef4444'
}

/** 格式化运行时间 */
export function formatUptime(seconds: number, locale: 'zh' | 'en' = 'zh'): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (locale === 'en') {
    if (days > 0) return `${days}d ${hours}h`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }
  if (days > 0) return `${days}天 ${hours}小时`
  if (hours > 0) return `${hours}小时`
  return `${minutes}分钟`
}

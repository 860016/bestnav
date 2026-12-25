import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Server, Cpu, HardDrive, Wifi, Thermometer, Clock,
  Cloud, Droplets, MapPin, Globe, ChevronDown, ChevronUp,
  ArrowUp, ArrowDown, Monitor, Container, DollarSign, Signal, TrendingUp, TrendingDown
} from 'lucide-react'
import { useLayoutModeStore } from '../../stores/layoutModeStore'
import { useSettingsStore } from '../../stores/settingsStore'
import { useSystemStatus, getStatusColor, formatUptime } from '../../hooks/useSystemStatus'
import { useDataStore } from '../../stores/dataStore'
import { useStockCacheStore } from '../../stores/stockCacheStore'
import { fetchDockerStats, fetchPing } from '../../services/api'
import type { DockerStats, PingResult } from '../../types'
import styles from './StatusBar.module.css'

export function StatusBar() {
  const { statusExpanded, toggleStatus } = useLayoutModeStore()
  const { data } = useSystemStatus(10000)
  const providers = useDataStore((s) => s.providers)
  const usageHistory = useDataStore((s) => s.usage)
  const cardConfig = useSettingsStore((s) => s.cardConfig)
  const stockWatchList = useDataStore((s) => s.stockWatchList)
  const { quotes: stockQuotes, fetchQuotes: fetchStockQuotes } = useStockCacheStore()

  // 根据卡片可见性决定是否显示对应信息
  const cardVisible = (id: string) => cardConfig.find(c => c.id === id)?.visible ?? true
  const [dockerStats, setDockerStats] = useState<DockerStats | null>(null)
  const [avgPing, setAvgPing] = useState<number>(-1)

  // 定期获取 Docker 状态
  useEffect(() => {
    const loadDocker = async () => {
      try {
        const data = await fetchDockerStats()
        setDockerStats(data)
      } catch { /* ignore */ }
    }
    loadDocker()
    const timer = setInterval(loadDocker, 30000)
    return () => clearInterval(timer)
  }, [])

  // 定期获取 Ping 平均值
  useEffect(() => {
    const loadPing = async () => {
      try {
        const results: PingResult[] = await fetchPing()
        const alive = results.filter(p => p.alive)
        if (alive.length > 0) {
          setAvgPing(Math.round(alive.reduce((a, b) => a + b.ping, 0) / alive.length))
        } else {
          setAvgPing(-1)
        }
      } catch { /* ignore */ }
    }
    loadPing()
    const timer = setInterval(loadPing, 60000)
    return () => clearInterval(timer)
  }, [])

  // 定期获取股票行情（使用全局缓存，避免切换模式时重复请求）
  useEffect(() => {
    const symbols = stockWatchList.map(s => s.symbol)
    fetchStockQuotes(symbols)
    const timer = setInterval(() => fetchStockQuotes(symbols), 30000)
    return () => clearInterval(timer)
  }, [stockWatchList, fetchStockQuotes])

  // 股票滚动索引：3秒切换一次，从第一个开始，无缝循环
  const [stockIndex, setStockIndex] = useState(0)
  useEffect(() => {
    if (stockQuotes.length <= 1) {
      setStockIndex(0)
      return
    }
    const timer = setInterval(() => {
      setStockIndex(prev => (prev + 1) % stockQuotes.length)
    }, 3000)
    return () => clearInterval(timer)
  }, [stockQuotes.length])

  // Token 今日消耗
  const todayStr = new Date().toISOString().split('T')[0]
  const todayCost = usageHistory.filter(r => r.date === todayStr).reduce((sum, r) => sum + r.cost, 0)

  return (
    <div className={styles.wrapper}>
      {/* Compact status bar - always visible */}
      <div className={styles.bar} onClick={toggleStatus}>
        <div className={styles.barLeft}>
          <span className={`${styles.dot} ${data.isOnline ? styles.dotOnline : styles.dotOffline}`} />

          {cardVisible('system') && (
            <>
              <span className={styles.tag}>
                <Cpu style={{ width: '12px', height: '12px' }} />
                <span style={{ color: getStatusColor(data.cpu) }}>{data.cpu.toFixed(0)}%</span>
              </span>

              <span className={styles.tag}>
                <HardDrive style={{ width: '12px', height: '12px' }} />
                <span style={{ color: getStatusColor(data.memory.percentage) }}>
                  {data.memory.used.toFixed(1)}/{data.memory.total.toFixed(0)}G
                </span>
              </span>

              <span className={styles.tag}>
                <HardDrive style={{ width: '12px', height: '12px', color: '#8b5cf6' }} />
                <span style={{ color: getStatusColor(data.disk.percentage) }}>
                  {data.disk.percentage.toFixed(0)}%
                </span>
              </span>
            </>
          )}

          {cardVisible('network') && (
            <span className={styles.tag}>
              <Wifi style={{ width: '12px', height: '12px', color: '#22c55e' }} />
              <ArrowUp style={{ width: '10px', height: '10px', color: '#10b981' }} />
              <span>{data.network.up.toFixed(1)}K</span>
              <ArrowDown style={{ width: '10px', height: '10px', color: '#06b6d4' }} />
              <span>{data.network.down.toFixed(1)}K</span>
            </span>
          )}

          {cardVisible('network') && avgPing >= 0 && (
            <span className={styles.tag}>
              <Signal style={{ width: '12px', height: '12px', color: avgPing < 100 ? '#10b981' : avgPing < 300 ? '#f59e0b' : '#ef4444' }} />
              <span style={{ color: avgPing < 100 ? '#10b981' : avgPing < 300 ? '#f59e0b' : '#ef4444' }}>{avgPing}ms</span>
            </span>
          )}

          {cardVisible('system') && data.temperature >= 0 && (
            <span className={styles.tag}>
              <Thermometer style={{ width: '12px', height: '12px', color: data.temperature > 60 ? '#ef4444' : '#f59e0b' }} />
              <span>{data.temperature}°C</span>
            </span>
          )}

          <span className={styles.tag}>
            <Clock style={{ width: '12px', height: '12px', color: '#22c55e' }} />
            <span>{formatUptime(data.uptime, 'en')}</span>
          </span>

          {cardVisible('weather') && data.weather && (
            <span className={styles.tag}>
              <Cloud style={{ width: '12px', height: '12px', color: '#60a5fa' }} />
              <span>{data.weather.temperature}°C</span>
            </span>
          )}

          {cardVisible('ip') && data.ip && (
            <span className={styles.tag}>
              <Globe style={{ width: '12px', height: '12px', color: '#a78bfa' }} />
              <span>{data.ip.publicIp}</span>
            </span>
          )}

          {cardVisible('system') && data.hostname && (
            <span className={styles.tag}>
              <Monitor style={{ width: '12px', height: '12px', color: '#6b7280' }} />
              <span>{data.hostname}</span>
            </span>
          )}

          {cardVisible('ip') && data.ip?.isp && (
            <span className={styles.tag}>
              <Wifi style={{ width: '12px', height: '12px', color: '#f59e0b' }} />
              <span>{data.ip.isp}</span>
            </span>
          )}

          {cardVisible('docker') && dockerStats?.isOnline && (
            <span className={styles.tag}>
              <Container style={{ width: '12px', height: '12px', color: '#06b6d4' }} />
              <span style={{ color: '#10b981' }}>{dockerStats.runningContainers}</span>
              <span>/</span>
              <span>{dockerStats.totalContainers}</span>
            </span>
          )}

          {cardVisible('token') && providers.length > 0 && todayCost > 0 && (
            <span className={styles.tag}>
              <DollarSign style={{ width: '12px', height: '12px', color: '#10b981' }} />
              <span>${todayCost.toFixed(3)}</span>
            </span>
          )}

          {cardVisible('stock') && stockQuotes.length > 0 && (
            <span className={styles.stockScroller}>
              <AnimatePresence mode="wait">
                <motion.span
                  key={stockQuotes[stockIndex]?.symbol}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className={styles.tag}
                >
                  {stockQuotes[stockIndex]?.isUp ? (
                    <TrendingUp style={{ width: '12px', height: '12px', color: '#ef4444' }} />
                  ) : stockQuotes[stockIndex]?.isDown ? (
                    <TrendingDown style={{ width: '12px', height: '12px', color: '#10b981' }} />
                  ) : (
                    <TrendingUp style={{ width: '12px', height: '12px', color: '#f59e0b' }} />
                  )}
                  <span style={{ color: stockQuotes[stockIndex]?.isUp ? '#ef4444' : stockQuotes[stockIndex]?.isDown ? '#10b981' : 'var(--text-secondary)' }}>
                    {(stockQuotes[stockIndex]?.name || '').length > 4 ? (stockQuotes[stockIndex]?.name || '').slice(0, 4) : stockQuotes[stockIndex]?.name}{' '}
                    {parseFloat(stockQuotes[stockIndex]?.changePercent || '0') > 0 ? '+' : ''}{stockQuotes[stockIndex]?.changePercent}%
                  </span>
                </motion.span>
              </AnimatePresence>
            </span>
          )}
        </div>

        <button className={styles.toggleBtn}>
          {statusExpanded ? <ChevronUp style={{ width: '14px', height: '14px' }} /> : <ChevronDown style={{ width: '14px', height: '14px' }} />}
        </button>
      </div>

      {/* Expanded detail panel */}
      <AnimatePresence>
        {statusExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            className={styles.expanded}
          >
            <div className={styles.expandedGrid}>
              {/* Server */}
              <div className={styles.expandedCard}>
                <div className={styles.expandedCardHeader}>
                  <Server style={{ width: '16px', height: '16px', color: '#10b981' }} />
                  <span>服务器</span>
                  <span className={`${styles.dot} ${data.isOnline ? styles.dotOnline : styles.dotOffline}`} />
                </div>
                <div className={styles.expandedCardBody}>
                  <div className={styles.metricRow}>
                    <span>CPU</span>
                    <div className={styles.miniBar}>
                      <div className={styles.miniBarFill} style={{ width: `${data.cpu}%`, background: getStatusColor(data.cpu) }} />
                    </div>
                    <span style={{ color: getStatusColor(data.cpu) }}>{data.cpu.toFixed(1)}%</span>
                  </div>
                  <div className={styles.metricRow}>
                    <span>内存</span>
                    <div className={styles.miniBar}>
                      <div className={styles.miniBarFill} style={{ width: `${data.memory.percentage}%`, background: getStatusColor(data.memory.percentage) }} />
                    </div>
                    <span style={{ color: getStatusColor(data.memory.percentage) }}>{data.memory.used.toFixed(1)}/{data.memory.total.toFixed(0)}G</span>
                  </div>
                  <div className={styles.metricRow}>
                    <span>磁盘</span>
                    <div className={styles.miniBar}>
                      <div className={styles.miniBarFill} style={{ width: `${data.disk.percentage}%`, background: getStatusColor(data.disk.percentage) }} />
                    </div>
                    <span style={{ color: getStatusColor(data.disk.percentage) }}>{data.disk.percentage.toFixed(0)}%</span>
                  </div>
                  <div className={styles.metricRow}>
                    <span>运行</span>
                    <span>{formatUptime(data.uptime)}</span>
                  </div>
                </div>
              </div>

              {/* Network */}
              <div className={styles.expandedCard}>
                <div className={styles.expandedCardHeader}>
                  <Wifi style={{ width: '16px', height: '16px', color: '#22c55e' }} />
                  <span>网络</span>
                </div>
                <div className={styles.expandedCardBody}>
                  <div className={styles.metricRow}>
                    <ArrowUp style={{ width: '12px', height: '12px', color: '#10b981' }} />
                    <span>上传</span>
                    <span>{data.network.up.toFixed(1)} KB/s</span>
                  </div>
                  <div className={styles.metricRow}>
                    <ArrowDown style={{ width: '12px', height: '12px', color: '#06b6d4' }} />
                    <span>下载</span>
                    <span>{data.network.down.toFixed(1)} KB/s</span>
                  </div>
                  {data.ip && (
                    <>
                      <div className={styles.metricRow}>
                        <Globe style={{ width: '12px', height: '12px', color: '#a78bfa' }} />
                        <span>IP</span>
                        <span>{data.ip.publicIp}</span>
                      </div>
                      <div className={styles.metricRow}>
                        <MapPin style={{ width: '12px', height: '12px', color: '#f59e0b' }} />
                        <span>位置</span>
                        <span>{data.ip.location}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Weather */}
              {data.weather && (
                <div className={styles.expandedCard}>
                  <div className={styles.expandedCardHeader}>
                    <Cloud style={{ width: '16px', height: '16px', color: '#60a5fa' }} />
                    <span>天气</span>
                  </div>
                  <div className={styles.expandedCardBody}>
                    <div className={styles.weatherTemp}>{data.weather.temperature}°C</div>
                    <div className={styles.metricRow}>
                      <span>天气</span>
                      <span>{data.weather.condition}</span>
                    </div>
                    <div className={styles.metricRow}>
                      <Droplets style={{ width: '12px', height: '12px', color: '#06b6d4' }} />
                      <span>湿度</span>
                      <span>{data.weather.humidity}%</span>
                    </div>
                    <div className={styles.metricRow}>
                      <Wind style={{ width: '12px', height: '12px', color: '#a1a1aa' }} />
                      <span>风速</span>
                      <span>{data.weather.wind}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Wind(props: React.SVGProps<SVGSVGElement> & { style?: React.CSSProperties }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
      <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
      <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
    </svg>
  )
}

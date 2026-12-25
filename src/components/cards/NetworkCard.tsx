import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Wifi, ArrowUp, ArrowDown, RefreshCw, HardDrive } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useSystemStatus } from '../../hooks/useSystemStatus'
import { fetchNetworkStats, fetchStorageInfo, type StoragePartition, type StorageSummary } from '../../services/api'
import { flipVariants } from './variants'

interface NetworkSample {
  time: string
  upload: number
  download: number
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`
}

function getUsageColor(pct: number): string {
  if (pct < 60) return '#10b981'
  if (pct < 85) return '#f59e0b'
  return '#ef4444'
}

function getUsageGradient(pct: number): string {
  if (pct < 60) return 'rgba(16, 185, 129, 0.12)'
  if (pct < 85) return 'rgba(245, 158, 11, 0.12)'
  return 'rgba(239, 68, 68, 0.12)'
}

function getPartitionIcon(partition: StoragePartition): string {
  const mount = partition.mount
  if (mount === '/' || mount === 'C:' || mount.startsWith('C:\\')) return '\uD83E\uDFE4'
  if (mount.match(/^[D-Z]:/) || mount.startsWith('/mnt')) return '\uD83D\uDCBE'
  if (mount.startsWith('/home')) return '\uD83C\uDFE0'
  if (partition.type?.includes('可移动') || partition.type?.includes('USB')) return '\uD83D\uDCBB'
  return '\uD83D\uDCC0'
}

export function NetworkCard() {
  const { refresh, isRefreshing } = useSystemStatus(5000)
  const [networkHistory, setNetworkHistory] = useState<NetworkSample[]>([])
  const [showStorage, setShowStorage] = useState(false)
  const [partitions, setPartitions] = useState<StoragePartition[]>([])
  const [summary, setSummary] = useState<StorageSummary | null>(null)
  const [storageRefreshing, setStorageRefreshing] = useState(false)
  const lastNetRef = useRef<{ rx: number; tx: number; time: number } | null>(null)

  // 带宽采样
  useEffect(() => {
    const sampleNetwork = async () => {
      try {
        const data = await fetchNetworkStats()
        const totalRx = data.interfaces.reduce((sum, i) => sum + i.rxBytes, 0)
        const totalTx = data.interfaces.reduce((sum, i) => sum + i.txBytes, 0)
        const now = Date.now()

        if (lastNetRef.current) {
          const timeDiff = (now - lastNetRef.current.time) / 1000
          if (timeDiff > 0) {
            const uploadSpeed = Math.max(0, (totalTx - lastNetRef.current.tx) / timeDiff / 1024)
            const downloadSpeed = Math.max(0, (totalRx - lastNetRef.current.rx) / timeDiff / 1024)
            const timeLabel = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

            setNetworkHistory(prev => {
              const next = [...prev, { time: timeLabel, upload: Math.round(uploadSpeed * 10) / 10, download: Math.round(downloadSpeed * 10) / 10 }]
              return next.length > 60 ? next.slice(-60) : next
            })
          }
        }

        lastNetRef.current = { rx: totalRx, tx: totalTx, time: now }
      } catch {
        // 忽略采样失败
      }
    }

    sampleNetwork()
    const timer = setInterval(sampleNetwork, 3000)
    return () => clearInterval(timer)
  }, [])

  // 加载存储数据
  const loadStorage = useCallback(async (showRefresh = false) => {
    if (showRefresh) setStorageRefreshing(true)
    try {
      const data = await fetchStorageInfo()
      setPartitions(data.partitions || [])
      setSummary(data.summary || null)
    } catch {
      setPartitions([])
    }
    setStorageRefreshing(false)
  }, [])

  useEffect(() => { loadStorage() }, [loadStorage])

  const latestSample = networkHistory[networkHistory.length - 1]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      onClick={() => setShowStorage(!showStorage)}
      style={{ cursor: 'pointer', perspective: '1000px', height: '100%' }}
    >
      <AnimatePresence mode="wait">
        {!showStorage ? (
          <motion.div
            key="network"
            variants={flipVariants}
            initial="exitFront"
            animate="front"
            exit="exitFront"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px', height: '36px', borderRadius: '10px',
                  background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.2) 0%, rgba(6, 182, 212, 0.15) 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Wifi style={{ width: '18px', height: '18px', color: '#22c55e' }} />
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>实时带宽</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {latestSample ? `${latestSample.download.toFixed(1)} KB/s ↓` : '采样中...'}
                  </div>
                </div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); refresh(true); }}
                disabled={isRefreshing}
                style={{
                  width: '32px', height: '32px', borderRadius: '8px',
                  background: 'var(--bg-surface)', border: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <RefreshCw style={{ width: '14px', height: '14px', color: 'var(--text-muted)', animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }} />
              </button>
            </div>

            {/* 实时速度 */}
            {latestSample && (
              <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                <div style={{ flex: 1, padding: '10px', background: 'rgba(16, 185, 129, 0.08)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ArrowUp style={{ width: '16px', height: '16px', color: '#10b981' }} />
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>上传</div>
                    <div style={{ fontSize: '15px', fontWeight: 600, color: '#10b981' }}>{latestSample.upload.toFixed(1)} <span style={{ fontSize: '10px', fontWeight: 400 }}>KB/s</span></div>
                  </div>
                </div>
                <div style={{ flex: 1, padding: '10px', background: 'rgba(6, 182, 212, 0.08)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ArrowDown style={{ width: '16px', height: '16px', color: '#06b6d4' }} />
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>下载</div>
                    <div style={{ fontSize: '15px', fontWeight: 600, color: '#06b6d4' }}>{latestSample.download.toFixed(1)} <span style={{ fontSize: '10px', fontWeight: 400 }}>KB/s</span></div>
                  </div>
                </div>
              </div>
            )}

            {/* 趋势图 */}
            <div style={{ flex: 1, minHeight: 0 }}>
              {networkHistory.length > 1 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={networkHistory} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="netUploadGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="netDownloadGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="time" tick={{ fontSize: 9, fill: 'var(--text-muted)' }} interval="preserveStartEnd" axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={35} unit=" KB" />
                    <Tooltip
                      contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border-default)', borderRadius: '8px', fontSize: '11px' }}
                      labelStyle={{ color: 'var(--text-muted)' }}
                      formatter={(value: number, name: string) => [`${value} KB/s`, name === 'upload' ? '上传' : '下载']}
                    />
                    <Area type="monotone" dataKey="upload" stroke="#10b981" fill="url(#netUploadGrad)" strokeWidth={1.5} dot={false} />
                    <Area type="monotone" dataKey="download" stroke="#06b6d4" fill="url(#netDownloadGrad)" strokeWidth={1.5} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '12px', color: 'var(--text-muted)' }}>
                  带宽数据采样中...
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          /* 翻转面 - 存储空间 */
          <motion.div
            key="storage"
            variants={flipVariants}
            initial="exitBack"
            animate="back"
            exit="exitBack"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HardDrive style={{ width: '16px', height: '16px', color: '#06b6d4' }} />
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>存储空间</span>
                {summary && (
                  <span style={{ fontSize: '11px', fontWeight: 700, color: getUsageColor(summary.totalPercentage), padding: '1px 6px', borderRadius: '4px', background: getUsageGradient(summary.totalPercentage) }}>
                    {summary.totalPercentage}%
                  </span>
                )}
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); loadStorage(true); }}
                disabled={storageRefreshing}
                style={{
                  padding: '4px 10px', borderRadius: '8px',
                  background: 'rgba(6, 182, 212, 0.12)', border: 'none',
                  display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontSize: '11px', color: '#06b6d4',
                }}
              >
                <RefreshCw style={{ width: '11px', height: '11px', animation: storageRefreshing ? 'spin 1s linear infinite' : 'none' }} /> 刷新
              </button>
            </div>

            {/* 分区列表 */}
            <div style={{ flex: 1, overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {partitions.map((p, i) => (
                <motion.div
                  key={`${p.device}-${p.mount}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '6px 10px', background: 'var(--bg-surface)', borderRadius: '8px',
                  }}
                >
                  <span style={{ fontSize: '14px', flexShrink: 0 }}>{getPartitionIcon(p)}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.label || p.mount}</span>
                      <span style={{ fontSize: '9px', padding: '0px 4px', borderRadius: '3px', background: getUsageGradient(p.percentage), color: getUsageColor(p.percentage), fontWeight: 600, flexShrink: 0 }}>{p.percentage}%</span>
                    </div>
                    <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {formatBytes(p.used)} / {formatBytes(p.total)} &middot; {p.fileSystem || '--'}
                    </div>
                    <div style={{ height: '3px', background: 'rgba(128,128,128,0.12)', borderRadius: '1.5px', overflow: 'hidden', marginTop: '3px' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(p.percentage, 100)}%` }}
                        transition={{ duration: 0.4, delay: i * 0.02 }}
                        style={{ height: '100%', borderRadius: '1.5px', background: getUsageColor(p.percentage) }}
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

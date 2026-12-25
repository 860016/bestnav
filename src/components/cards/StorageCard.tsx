import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HardDrive, RefreshCw, ChevronDown } from 'lucide-react'
import { fetchStorageInfo, type StoragePartition, type StorageSummary } from '../../services/api'
import { flipVariants } from './variants'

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

export function StorageCard() {
  const [partitions, setPartitions] = useState<StoragePartition[]>([])
  const [summary, setSummary] = useState<StorageSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null)

  const loadData = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true)
    try {
      const data = await fetchStorageInfo()
      setPartitions(data.partitions || [])
      setSummary(data.summary || null)
    } catch {
      setPartitions([])
    }
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const totalPct = summary?.totalPercentage ?? 0

  // 概览视图
  const OverviewView = () => (
    <div style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px', height: '36px', borderRadius: '10px',
            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(59, 130, 246, 0.15))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <HardDrive style={{ width: '18px', height: '18px', color: '#06b6d4' }} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>存储空间</div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {summary ? `${formatBytes(summary.totalUsed)} / ${formatBytes(summary.totalSize)}` : '...'}
            </div>
          </div>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); loadData(true); }}
          disabled={refreshing}
          style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: 'var(--bg-surface)', border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          }}
        >
          <RefreshCw style={{ width: '14px', height: '14px', color: 'var(--text-muted)', animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
        </button>
      </div>

      {/* 总使用率进度条 */}
      {summary && (
        <div style={{ padding: '8px 10px', background: getUsageGradient(totalPct), borderRadius: '8px', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)' }}>总使用率</span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: getUsageColor(totalPct) }}>{totalPct}%</span>
          </div>
          <div style={{ height: '4px', background: 'rgba(128,128,128,0.2)', borderRadius: '2px', overflow: 'hidden' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${totalPct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              style={{ height: '100%', borderRadius: '2px', background: `linear-gradient(90deg, ${getUsageColor(totalPct)}88, ${getUsageColor(totalPct)})` }}
            />
          </div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '3px' }}>
            可用 {formatBytes(summary.totalFree)}
          </div>
        </div>
      )}

      {/* 分区列表 */}
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '5px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '13px' }}>加载中...</div>
        ) : partitions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '13px' }}>无法获取存储信息</div>
        ) : partitions.slice(0, showDetails ? undefined : 4).map((p, i) => {
          const isExpanded = expandedIndex === i
          return (
            <motion.div
              key={`${p.device}-${p.mount}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              style={{
                padding: '8px 10px', background: 'var(--bg-surface)', borderRadius: '8px',
                cursor: 'pointer', transition: 'background 0.15s',
              }}
              onClick={() => setExpandedIndex(isExpanded ? null : i)}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-muted)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-surface)'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '14px', flexShrink: 0 }}>{getPartitionIcon(p)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.label || p.mount}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                    <div style={{ flex: 1, height: '4px', background: 'rgba(128,128,128,0.15)', borderRadius: '2px', overflow: 'hidden' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(p.percentage, 100)}%` }}
                        transition={{ duration: 0.4, delay: i * 0.03 }}
                        style={{ height: '100%', borderRadius: '2px', background: getUsageColor(p.percentage) }}
                      />
                    </div>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: getUsageColor(p.percentage), flexShrink: 0 }}>{p.percentage}%</span>
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {formatBytes(p.used)} / {formatBytes(p.total)}
                  </div>
                </div>
                <ChevronDown style={{ width: '12px', height: '12px', color: 'var(--text-muted)', flexShrink: 0, transform: isExpanded ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s' }} />
              </div>
              {/* 展开详情 */}
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px' }}
                >
                  {[
                    ['设备', p.device],
                    ['文件系统', p.fileSystem || '--'],
                    ['挂载点', p.mount],
                    ['已用', formatBytes(p.used)],
                    ['可用', formatBytes(p.free)],
                    ['总计', formatBytes(p.total)],
                  ].map(([label, value]) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '55%' }}>{value}</span>
                    </div>
                  ))}
                </motion.div>
              )}
            </motion.div>
          )
        })}
        {!showDetails && partitions.length > 4 && (
          <div style={{ textAlign: 'center', padding: '4px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>还有 {partitions.length - 4} 个分区...</span>
          </div>
        )}
      </div>
    </div>
  )

  // 详情视图（翻转后）
  const DetailView = () => (
    <div style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>全部分区 ({partitions.length})</span>
        <button
          onClick={(e) => { e.stopPropagation(); loadData(true); }}
          disabled={refreshing}
          style={{ padding: '6px 10px', borderRadius: '8px', background: 'rgba(6, 182, 212, 0.12)', border: 'none', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontSize: '12px', color: '#06b6d4' }}
        >
          <RefreshCw style={{ width: '12px', height: '12px' }} /> 刷新
        </button>
      </div>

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
    </div>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6 }}
      onClick={() => setShowDetails(!showDetails)}
      style={{ cursor: 'pointer', perspective: '1000px', height: '100%' }}
    >
      <AnimatePresence mode="wait">
        {!showDetails ? (
          <motion.div key="overview" variants={flipVariants} initial="exitFront" animate="front" exit="exitFront" className="card" style={{ height: '100%' }}>
            <OverviewView />
          </motion.div>
        ) : (
          <motion.div key="details" variants={flipVariants} initial="exitBack" animate="back" exit="exitBack" className="card" style={{ height: '100%' }}>
            <DetailView />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

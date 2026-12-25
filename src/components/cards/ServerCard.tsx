import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Server, Cpu, HardDrive, Wifi, Thermometer, RefreshCw, ArrowUp, ArrowDown, Clock } from 'lucide-react'
import { useSystemStatus, getStatusColor, formatUptime } from '../../hooks/useSystemStatus'
import { flipVariants } from './variants'
import s from './ServerCard.module.css'

export function ServerCard() {
  const { data: stats, refresh, isRefreshing } = useSystemStatus(5000)
  const [showDetails, setShowDetails] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      onClick={() => setShowDetails(!showDetails)}
      style={{ cursor: 'pointer', perspective: '1000px', height: '100%' }}
    >
      <AnimatePresence mode="wait">
        {!showDetails ? (
          <motion.div
            key="overview"
            variants={flipVariants}
            initial="exitFront"
            animate="front"
            exit="exitFront"
            className={`card ${s.card}`}
          >
            <div className={s.header}>
              <div className={s.headerLeft}>
                <div className={s.iconWrapper}>
                  <div className={s.iconBg}>
                    <Server style={{ width: '20px', height: '20px', color: '#10b981' }} />
                  </div>
                  <div className={stats.isOnline ? s.statusDotOnline : s.statusDotOffline} />
                </div>
                <div className={s.headerInfo}>
                  <div className={s.headerLabel}>服务器状态</div>
                  <div className={s.headerTitle}>
                    {stats.isOnline ? '运行中' : '离线'} · {formatUptime(stats.uptime)}
                  </div>
                </div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); refresh(true); }}
                disabled={isRefreshing}
                className={s.refreshBtn}
              >
                <RefreshCw
                  style={{ width: '16px', height: '16px', color: 'var(--text-muted)' }}
                  className={isRefreshing ? s.refreshBtnSpinning : undefined}
                />
              </button>
            </div>

            <div className={s.overviewGrid}>
              {/* CPU */}
              <div className={s.overviewCell}>
                <div className={s.cellHeader}>
                  <div className={s.cellLabel}>
                    <Cpu style={{ width: '14px', height: '14px', color: '#10b981' }} />
                    <span className={s.cellLabelText}>CPU</span>
                  </div>
                  <span className={s.cellValue} style={{ color: getStatusColor(stats.cpu) }}>
                    {stats.cpu.toFixed(1)}%
                  </span>
                </div>
                <div className={s.progressBar}>
                  <motion.div
                    className={s.progressFill}
                    style={{ background: getStatusColor(stats.cpu) }}
                    initial={{ width: 0 }}
                    animate={{ width: `${stats.cpu}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Memory */}
              <div className={s.overviewCell}>
                <div className={s.cellHeader}>
                  <div className={s.cellLabel}>
                    <HardDrive style={{ width: '14px', height: '14px', color: '#06b6d4' }} />
                    <span className={s.cellLabelText}>内存</span>
                  </div>
                  <span className={s.cellValue} style={{ color: getStatusColor(stats.memory.percentage) }}>
                    {stats.memory.percentage.toFixed(0)}%
                  </span>
                </div>
                <div className={s.progressBar}>
                  <motion.div
                    className={s.progressFill}
                    style={{ background: getStatusColor(stats.memory.percentage) }}
                    initial={{ width: 0 }}
                    animate={{ width: `${stats.memory.percentage}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Network */}
              <div className={s.overviewCell}>
                <div className={s.cellLabel} style={{ marginBottom: '4px' }}>
                  <Wifi style={{ width: '12px', height: '12px', color: '#22c55e' }} />
                  <span className={s.cellLabelText}>网络</span>
                </div>
                <div className={s.networkRow}>
                  <span className={s.networkItem}>
                    <ArrowUp style={{ width: '10px', height: '10px', color: '#10b981' }} />
                    {stats.network.up.toFixed(1)}
                  </span>
                  <span className={s.networkItem}>
                    <ArrowDown style={{ width: '10px', height: '10px', color: '#06b6d4' }} />
                    {stats.network.down.toFixed(1)}
                  </span>
                </div>
              </div>

              {/* Temperature */}
              <div className={s.overviewCell}>
                <div className={s.cellLabel} style={{ marginBottom: '4px' }}>
                  <Thermometer style={{ width: '12px', height: '12px', color: stats.temperature > 60 ? '#ef4444' : stats.temperature >= 0 ? '#f59e0b' : 'var(--text-muted)' }} />
                  <span className={s.cellLabelText}>温度</span>
                </div>
                <div className={s.tempValue}>
                  {stats.temperature >= 0 ? `${stats.temperature}°C` : 'N/A'}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="details"
            variants={flipVariants}
            initial="exitBack"
            animate="back"
            exit="exitBack"
            className={`card ${s.card}`}
          >
            <div className={s.detailHeader}>
              <div className={s.detailTitle}>
                系统资源
                <div className={stats.isOnline ? s.detailDotOnline : s.detailDotOffline} />
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); refresh(true); }}
                disabled={isRefreshing}
                className={s.detailRefreshBtn}
              >
                <RefreshCw style={{ width: '12px', height: '12px' }} />
                刷新
              </button>
            </div>

            <div className={s.detailList}>
              {[
                { icon: <Cpu style={{ width: '14px', height: '14px', color: '#10b981' }} />, label: 'CPU 使用率', value: `${stats.cpu.toFixed(1)}%` },
                { icon: <HardDrive style={{ width: '14px', height: '14px', color: '#06b6d4' }} />, label: '内存使用', value: `${stats.memory.used.toFixed(1)} GB / ${stats.memory.total.toFixed(1)} GB` },
                { icon: <HardDrive style={{ width: '14px', height: '14px', color: '#8b5cf6' }} />, label: '磁盘使用', value: `${stats.disk.used.toFixed(1)} GB / ${stats.disk.total.toFixed(1)} GB` },
                { icon: <Clock style={{ width: '14px', height: '14px', color: '#22c55e' }} />, label: '运行时间', value: formatUptime(stats.uptime) },
                { icon: <Server style={{ width: '14px', height: '14px', color: '#f59e0b' }} />, label: '主机名', value: stats.hostname },
              ].map((row) => (
                <div key={row.label} className={s.detailRow}>
                  {row.icon}
                  <div className={s.detailRowContent}>
                    <div className={s.detailRowLabel}>{row.label}</div>
                    <div className={s.detailRowValue}>{row.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

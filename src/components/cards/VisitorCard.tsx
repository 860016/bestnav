import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, Eye, Globe, Clock } from 'lucide-react'
import { pingVisitor, fetchVisitorStats, fetchVisitorList } from '../../services/api'
import type { VisitorStats, VisitorRecord } from '../../services/api'
import { flipVariants } from './variants'

export function VisitorCard() {
  const [stats, setStats] = useState<VisitorStats | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [visitors, setVisitors] = useState<VisitorRecord[]>([])
  const [loading, setLoading] = useState(false)

  const loadStats = useCallback(async () => {
    try {
      const data = await fetchVisitorStats()
      setStats(data)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    pingVisitor(window.location.pathname).then(data => {
      setStats(data)
    }).catch(() => {
      loadStats()
    })
  }, [loadStats])

  useEffect(() => {
    if (!flipped) return
    setLoading(true)
    fetchVisitorList(100)
      .then(data => setVisitors(data.visitors))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [flipped])

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      onClick={() => setFlipped(f => !f)}
      style={{ cursor: 'pointer', perspective: '1000px', height: '100%' }}
    >
      <AnimatePresence mode="wait">
        {!flipped ? (
          <motion.div
            key="stats"
            variants={flipVariants}
            initial="exitFront"
            animate="front"
            exit="exitFront"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            {/* 头部 */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>访客统计</span>
              <div style={{
                width: '40px', height: '40px', borderRadius: '12px',
                background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(99, 102, 241, 0.2) 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Users style={{ width: '20px', height: '20px', color: '#8b5cf6' }} />
              </div>
            </div>

            {/* 统计网格 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', flex: 1, alignContent: 'center' }}>
              <div style={{ padding: '8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <Eye style={{ width: '11px', height: '11px', color: '#8b5cf6' }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>总访问</span>
                </div>
                <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {stats?.totalVisits ?? '...'}
                </div>
              </div>
              <div style={{ padding: '8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <Eye style={{ width: '11px', height: '11px', color: '#10b981' }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>今日访问</span>
                </div>
                <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {stats?.todayVisits ?? '...'}
                </div>
              </div>
              <div style={{ padding: '8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <Users style={{ width: '11px', height: '11px', color: '#3b82f6' }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>独立访客</span>
                </div>
                <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {stats?.totalUniqueVisitors ?? '...'}
                </div>
              </div>
              <div style={{ padding: '8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <Users style={{ width: '11px', height: '11px', color: '#f59e0b' }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>今日访客</span>
                </div>
                <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {stats?.todayUniqueVisitors ?? '...'}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="visitors"
            variants={flipVariants}
            initial="exitBack"
            animate="back"
            exit="exitBack"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            {/* 头部 */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>访客IP</span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>点击翻回</span>
            </div>

            {/* 访客列表 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, overflow: 'auto', minHeight: 0 }}>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '12px' }}>
                  加载中...
                </div>
              ) : visitors.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '12px' }}>
                  暂无访客记录
                </div>
              ) : (
                visitors.map((v, i) => (
                  <motion.div
                    key={v.ip + i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 10px',
                      background: 'var(--bg-surface)',
                      borderRadius: '8px',
                    }}
                  >
                    <div style={{
                      width: '5px', height: '5px', borderRadius: '50%', flexShrink: 0,
                      background: v.visitCount > 10 ? '#f59e0b' : v.visitCount > 3 ? '#10b981' : 'var(--text-muted)',
                    }} />
                    <Globe style={{ width: '12px', height: '12px', color: 'var(--text-muted)', flexShrink: 0 }} />
                    <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontFamily: 'ui-monospace, monospace', flex: 1 }}>
                      {v.ip}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', flexShrink: 0 }}>
                      {v.visitCount}次
                    </span>
                    <Clock style={{ width: '9px', height: '9px', color: 'var(--text-muted)', flexShrink: 0 }} />
                    <span style={{ fontSize: '9px', color: 'var(--text-muted)', flexShrink: 0 }}>
                      {formatTime(v.lastVisit)}
                    </span>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  const now = new Date()
  const today = now.toISOString().slice(0, 10)
  const day = d.toISOString().slice(0, 10)
  if (day === today) return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })
}

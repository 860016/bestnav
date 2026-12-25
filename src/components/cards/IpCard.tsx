import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Wifi, RefreshCw, Signal, Shield, MonitorSmartphone } from 'lucide-react'
import { fetchIpInfo, fetchPing, type IpInfo, type PingResult } from '../../services/api'
import { flipVariants } from './variants'

const PING_ICONS: Record<string, string> = {
  Baidu: '🔍',
  QQ: '💬',
  Alibaba: '🛒',
  Douyin: '🎵',
  GitHub: '🐙',
  Google: '🌐',
  YouTube: '▶️',
  TikTok: '🎶',
  Cloudflare: '☁️',
}

// 通过 WebRTC 获取客户端局域网 IP
function getClientLocalIp(): Promise<string> {
  return new Promise((resolve) => {
    try {
      const pc = new RTCPeerConnection({ iceServers: [] })
      const noop = () => {}
      pc.createDataChannel('')
      pc.createOffer().then(d => pc.setLocalDescription(d)).catch(noop)
      const timer = setTimeout(() => { pc.close(); resolve('获取失败') }, 3000)
      pc.onicecandidate = (e) => {
        if (!e.candidate) return
        const match = e.candidate.candidate.match(/(\d+\.\d+\.\d+\.\d+)/)
        if (match && !match[1].startsWith('0.')) {
          clearTimeout(timer)
          pc.close()
          resolve(match[1])
        }
      }
    } catch {
      resolve('获取失败')
    }
  })
}

export function IpCard() {
  const [ipInfo, setIpInfo] = useState<IpInfo>({ publicIp: '获取中...', localIp: '获取中...', isp: '获取中...', location: '获取中...' })
  const [clientIp, setClientIp] = useState('获取中...')
  const [pingResults, setPingResults] = useState<PingResult[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showPingDetails, setShowPingDetails] = useState(false)
  const [showPublicIp, setShowPublicIp] = useState(true)
  const clientIpFetched = useRef(false)

  const fetchAllData = useCallback(async () => {
    setIsRefreshing(true)

    try {
      const [ipData, pingData] = await Promise.all([
        fetchIpInfo().catch(() => ({
          publicIp: '获取失败', localIp: '获取失败', isp: '未知', location: '未知'
        })),
        fetchPing().catch(() => [])
      ])

      setIpInfo(ipData)
      setPingResults(pingData)
    } catch {
      // handled individually above
    }

    // 获取客户端 IP（仅首次）
    if (!clientIpFetched.current) {
      clientIpFetched.current = true
      const ip = await getClientLocalIp()
      setClientIp(ip)
    }

    setIsRefreshing(false)
  }, [])

  useEffect(() => {
    fetchAllData()
  }, [fetchAllData])

  const getPingColor = (ping: number) => {
    if (ping < 100) return '#10b981'
    if (ping < 300) return '#f59e0b'
    return '#ef4444'
  }

  const alivePings = pingResults.filter(p => p.alive)
  const avgPing = alivePings.length > 0
    ? Math.round(alivePings.reduce((a, b) => a + b.ping, 0) / alivePings.length)
    : 0

  // 将内网IP替换为客户端IP
  const displayLocalIp = clientIp !== '获取失败' ? clientIp : ipInfo.localIp

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      onClick={() => setShowPingDetails(!showPingDetails)}
      style={{ cursor: 'pointer', perspective: '1000px', height: '100%' }}
    >
      <AnimatePresence mode="wait">
        {!showPingDetails ? (
          <motion.div
            key="ip"
            variants={flipVariants}
            initial="exitFront"
            animate="front"
            exit="exitFront"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowPublicIp(!showPublicIp) }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    background: showPublicIp ? 'rgba(59, 130, 246, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                    border: 'none',
                    fontSize: '11px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    color: showPublicIp ? '#3b82f6' : '#10b981'
                  }}
                >
                  {showPublicIp ? '公网' : '浏览器'}
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: showPublicIp
                    ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.25) 0%, rgba(37, 99, 235, 0.2) 100%)'
                    : 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.15) 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Wifi style={{ width: '20px', height: '20px', color: showPublicIp ? '#3b82f6' : 'var(--accent)' }} />
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    {showPublicIp ? '公网 IP' : '浏览器 IP'}
                  </div>
                  <div style={{
                    fontSize: '16px',
                    fontWeight: 600,
                    color: showPublicIp ? '#3b82f6' : 'var(--text-primary)',
                    fontFamily: 'ui-monospace, monospace'
                  }}>
                    {showPublicIp ? ipInfo.publicIp : displayLocalIp}
                  </div>
                </div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); fetchAllData(); }}
                disabled={isRefreshing}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'var(--bg-surface)',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <RefreshCw
                  style={{
                    width: '16px',
                    height: '16px',
                    color: 'var(--text-secondary)',
                    animation: isRefreshing ? 'spin 1s linear infinite' : 'none'
                  }}
                />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', flex: 1, alignContent: 'center' }}>
              <div style={{ padding: '10px', background: 'var(--bg-surface)', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <MonitorSmartphone style={{ width: '11px', height: '11px', color: 'var(--text-muted)', flexShrink: 0 }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>浏览器 IP</span>
                </div>
                <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'ui-monospace, monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{displayLocalIp}</div>
              </div>
              <div style={{ padding: '10px', background: 'var(--bg-surface)', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <Wifi style={{ width: '11px', height: '11px', color: 'var(--text-muted)', flexShrink: 0 }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>运营商</span>
                </div>
                <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ipInfo.isp}</div>
              </div>
              <div style={{ padding: '10px', background: 'var(--bg-surface)', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <Shield style={{ width: '11px', height: '11px', color: 'var(--text-muted)', flexShrink: 0 }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>位置</span>
                </div>
                <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ipInfo.location}</div>
              </div>
              <div style={{ padding: '10px', background: 'var(--bg-surface)', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <Signal style={{ width: '11px', height: '11px', color: 'var(--text-muted)', flexShrink: 0 }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>平均延迟</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Signal style={{ width: '11px', height: '11px', color: getPingColor(avgPing), flexShrink: 0 }} />
                  <span style={{ fontSize: '12px', fontWeight: 500, color: getPingColor(avgPing) }}>
                    {avgPing > 0 ? `${avgPing}ms` : '...'}
                  </span>
                  {avgPing > 0 && (
                    <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>/ {alivePings.length}节点</span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="ping"
            variants={flipVariants}
            initial="exitBack"
            animate="back"
            exit="exitBack"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>网络延迟测试</span>
              <button
                onClick={(e) => { e.stopPropagation(); fetchAllData(); }}
                disabled={isRefreshing}
                style={{
                  padding: '5px 10px',
                  borderRadius: '8px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  cursor: 'pointer',
                  fontSize: '11px',
                  color: 'var(--accent)'
                }}
              >
                <RefreshCw style={{ width: '11px', height: '11px' }} />
                刷新
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', flex: 1, overflow: 'auto', minHeight: 0 }}>
              {pingResults.map((target, index) => (
                <motion.div
                  key={target.host}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.04 }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '5px 10px',
                    background: 'var(--bg-surface)',
                    borderRadius: '7px'
                  }}
                >
                  <span style={{ fontSize: '14px' }}>{PING_ICONS[target.name] || '🌐'}</span>
                  <span style={{ flex: 1, fontSize: '11px', color: 'var(--text-primary)' }}>{target.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Signal style={{ width: '11px', height: '11px', color: target.alive ? getPingColor(target.ping) : '#ef4444' }} />
                    <span style={{ fontSize: '11px', fontWeight: 500, color: target.alive ? getPingColor(target.ping) : '#ef4444' }}>
                      {target.alive ? `${target.ping}ms` : '超时'}
                    </span>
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

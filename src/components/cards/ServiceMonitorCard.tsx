import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, Wifi, Power, Network, RefreshCw, Plus, Trash2, AlertTriangle, CheckCircle, XCircle, Edit3, Search } from 'lucide-react'
import { healthCheck, sslCheck, wakeOnLan, fetchDockerStats, fetchPortScan } from '../../services/api'
import type { SslCheckResult, WolDevice, PortScanResult } from '../../services/api'
import type { DockerContainer } from '../../types'
import { useNavigationStore } from '../../stores/navigationStore'
import { useDataStore } from '../../stores/dataStore'
import { showToast } from '../glass/Toast'
import { GlassModal } from '../glass/GlassModal'
import { GlassButton } from '../glass/GlassButton'
import { useTranslation } from '../../i18n/useTranslation'

type TabId = 'status' | 'ssl' | 'wol' | 'ports'

interface HealthResult {
  url: string
  name: string
  online: boolean
  responseTime: number
}

interface PortInfo {
  port: number
  protocol: string
  bindAddr?: string
  process?: string
  services: { name: string; url: string; source: 'nav' | 'docker' | 'system' }[]
}

const TABS_DEF: { id: TabId; labelKey: string; icon: React.ReactNode }[] = [
  { id: 'status', labelKey: 'monitor.status', icon: <Shield style={{ width: '12px', height: '12px' }} /> },
  { id: 'ssl', labelKey: 'monitor.ssl', icon: <Wifi style={{ width: '12px', height: '12px' }} /> },
  { id: 'wol', labelKey: 'monitor.wol', icon: <Power style={{ width: '12px', height: '12px' }} /> },
  { id: 'ports', labelKey: 'monitor.ports', icon: <Network style={{ width: '12px', height: '12px' }} /> },
]

export function ServiceMonitorCard() {
  const [activeTab, setActiveTab] = useState<TabId>('status')
  const items = useNavigationStore((s) => s.items)
  const wolDevices = useDataStore((s) => s.wolDevices)
  const setWolDevices = useDataStore((s) => s.setWolDevices)
  const monitorUrls = useDataStore((s) => s.monitorUrls)
  const addMonitorUrl = useDataStore((s) => s.addMonitorUrl)
  const removeMonitorUrl = useDataStore((s) => s.removeMonitorUrl)
  const { t } = useTranslation()

  // 健康检测状态
  const [healthResults, setHealthResults] = useState<HealthResult[]>([])
  const [isChecking, setIsChecking] = useState(false)

  // SSL 检测状态
  const [sslResults, setSslResults] = useState<SslCheckResult[]>([])
  const [isSslChecking, setIsSslChecking] = useState(false)

  // WOL 状态
  const [wakingDevice, setWakingDevice] = useState<string | null>(null)
  const [showAddDevice, setShowAddDevice] = useState(false)
  const [newDevice, setNewDevice] = useState({ name: '', mac: '', broadcastIp: '' })

  // 编辑监控URL
  const [showAddUrl, setShowAddUrl] = useState(false)
  const [newUrl, setNewUrl] = useState({ name: '', url: '' })

  // Docker 容器数据（用于端口信息）
  const [dockerContainers, setDockerContainers] = useState<DockerContainer[]>([])
  // 系统端口扫描数据
  const [systemPorts, setSystemPorts] = useState<PortScanResult[]>([])

  // 搜索状态
  const [searchQuery, setSearchQuery] = useState('')
  const MONITOR_THRESHOLD = 20
  const useSearchMode = healthResults.length > MONITOR_THRESHOLD
  const filteredHealthResults = useMemo(() => {
    if (!searchQuery.trim()) return healthResults
    const q = searchQuery.toLowerCase()
    return healthResults.filter(r => r.name.toLowerCase().includes(q) || r.url.toLowerCase().includes(q))
  }, [healthResults, searchQuery])

  // 获取所有监控 URL（导航项 + 自定义URL），按应用名称去重
  const getAllUrls = useCallback(() => {
    const seen = new Map<string, string>() // name -> url，按名称去重
    items.forEach(item => {
      if (!seen.has(item.name)) {
        // 优先使用内网地址
        const url = item.intranetUrl || item.publicUrl
        if (url && url.startsWith('http')) {
          seen.set(item.name, url)
        } else if (item.publicUrl && item.publicUrl.startsWith('http')) {
          seen.set(item.name, item.publicUrl)
        }
      }
    })
    monitorUrls.forEach(m => {
      if (!seen.has(m.name) && m.url.startsWith('http')) {
        seen.set(m.name, m.url)
      }
    })
    return Array.from(seen.values())
  }, [items, monitorUrls])

  // SSL 检测专用：优先使用公网 HTTPS 地址（因为 TLS 连接从服务端发起，可能无法访问内网）
  const getSslUrls = useCallback(() => {
    const seen = new Map<string, string>() // name -> url
    items.forEach(item => {
      if (!seen.has(item.name)) {
        // SSL 检测优先使用公网 HTTPS 地址
        if (item.publicUrl && item.publicUrl.startsWith('https://')) {
          seen.set(item.name, item.publicUrl)
        } else if (item.intranetUrl && item.intranetUrl.startsWith('https://')) {
          seen.set(item.name, item.intranetUrl)
        }
      }
    })
    monitorUrls.forEach(m => {
      if (!seen.has(m.name) && m.url.startsWith('https://')) {
        seen.set(m.name, m.url)
      }
    })
    return Array.from(seen.values())
  }, [items, monitorUrls])

  // URL -> 名称映射
  const getUrlNameMap = useCallback(() => {
    const map: Record<string, string> = {}
    items.forEach(item => {
      const url = item.intranetUrl || item.publicUrl
      if (url) map[url] = item.name
      if (item.publicUrl && item.publicUrl !== url) map[item.publicUrl] = item.name
    })
    monitorUrls.forEach(m => { map[m.url] = m.name })
    return map
  }, [items, monitorUrls])

  // 健康检测
  const runHealthCheck = useCallback(async () => {
    const urls = getAllUrls()
    if (urls.length === 0) return
    setIsChecking(true)
    try {
      const nameMap = getUrlNameMap()
      const results = await healthCheck(urls)
      const healthData: HealthResult[] = results.map(r => ({
        url: r.url,
        name: nameMap[r.url] || (() => { try { return new URL(r.url).hostname } catch { return r.url } })(),
        online: r.online,
        responseTime: r.responseTime || 0,
      }))
      setHealthResults(healthData)
    } catch {
      showToast(t('monitor.checkFailed'))
    } finally {
      setIsChecking(false)
    }
  }, [getAllUrls, getUrlNameMap])

  // SSL 检测
  const runSslCheck = useCallback(async () => {
    const urls = getSslUrls()
    if (urls.length === 0) {
      showToast(t('monitor.noHttps'))
      return
    }
    setIsSslChecking(true)
    try {
      const results = await sslCheck(urls)
      setSslResults(results)
    } catch {
      showToast(t('monitor.sslCheckFailed'))
    } finally {
      setIsSslChecking(false)
    }
  }, [getSslUrls])

  // WOL 唤醒
  const handleWake = async (device: WolDevice) => {
    setWakingDevice(device.id)
    try {
      const result = await wakeOnLan(device.mac, device.broadcastIp)
      showToast(result.message)
    } catch (e) {
      showToast(e instanceof Error ? e.message : t('docker.operationFailed'))
    } finally {
      setWakingDevice(null)
    }
  }

  // 添加 WOL 设备
  const handleAddDevice = () => {
    if (!newDevice.name || !newDevice.mac) {
      showToast(`${t('monitor.deviceName')} & MAC ${t('monitor.macAddress')}`)
      return
    }
    const device: WolDevice = {
      id: crypto.randomUUID(),
      name: newDevice.name,
      mac: newDevice.mac,
      broadcastIp: newDevice.broadcastIp || undefined,
    }
    setWolDevices([...wolDevices, device])
    setNewDevice({ name: '', mac: '', broadcastIp: '' })
    setShowAddDevice(false)
    showToast(`${t('monitor.addDevice')} ${device.name}`)
  }

  // 删除 WOL 设备
  const handleDeleteDevice = (id: string) => {
    setWolDevices(wolDevices.filter(d => d.id !== id))
  }

  // 自动首次检测
  useEffect(() => {
    const urls = getAllUrls()
    if (urls.length === 0) return
    runHealthCheck()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // 获取 Docker 容器数据和系统端口扫描
  useEffect(() => {
    const loadData = async () => {
      try {
        const [dockerData, portData] = await Promise.all([
          fetchDockerStats().catch(() => null),
          fetchPortScan().catch(() => null),
        ])
        if (dockerData?.containers) setDockerContainers(dockerData.containers)
        if (portData?.ports) setSystemPorts(portData.ports)
      } catch { /* ignore */ }
    }
    loadData()
  }, [])

  // 计算已使用端口信息
  const portInfoList = useMemo(() => {
    const portMap = new Map<string, PortInfo>()

    // 从系统端口扫描中获取真实监听端口
    systemPorts.forEach(sp => {
      const key = `${sp.port}-${sp.protocol}`
      if (!portMap.has(key)) {
        portMap.set(key, { port: sp.port, protocol: sp.protocol, bindAddr: sp.bindAddr, process: sp.process, services: [] })
      }
      // 如果有进程名，添加为系统服务
      if (sp.process) {
        const info = portMap.get(key)!
        if (!info.services.some(s => s.name === sp.process && s.source === 'system')) {
          info.services.push({ name: sp.process, url: '', source: 'system' })
        }
      }
    })

    // 从导航项和自定义监控 URL 中提取端口，与系统端口关联
    const allEntries: { name: string; url: string }[] = []
    items.forEach(item => {
      const url = item.intranetUrl || item.publicUrl
      if (url && url.startsWith('http')) allEntries.push({ name: item.name, url })
      if (item.publicUrl && item.publicUrl !== url && item.publicUrl.startsWith('http')) {
        allEntries.push({ name: item.name, url: item.publicUrl })
      }
    })
    monitorUrls.forEach(m => {
      if (m.url.startsWith('http')) allEntries.push({ name: m.name, url: m.url })
    })

    allEntries.forEach(entry => {
      try {
        const parsed = new URL(entry.url)
        const port = parseInt(parsed.port) || (parsed.protocol === 'https:' ? 443 : 80)
        const protocol = parsed.protocol.replace(':', '')
        const key = `${port}-${protocol}`
        if (!portMap.has(key)) {
          // 导航项对应的端口不在系统扫描结果中，可能是外部服务
          portMap.set(key, { port, protocol, services: [] })
        }
        portMap.get(key)!.services.push({ name: entry.name, url: entry.url, source: 'nav' })
      } catch { /* ignore invalid URL */ }
    })

    // 从 Docker 容器中提取端口
    dockerContainers.forEach(container => {
      if (container.ports) {
        container.ports.forEach(p => {
          const port = p.PublicPort || p.PrivatePort
          if (!port) return
          const protocol = p.Type || 'tcp'
          const key = `${port}-${protocol}`
          if (!portMap.has(key)) {
            portMap.set(key, { port, protocol, services: [] })
          }
          const existing = portMap.get(key)!.services
          if (!existing.some(s => s.name === container.name && s.source === 'docker')) {
            existing.push({ name: container.name, url: '', source: 'docker' })
          }
        })
      }
    })

    // 按端口号排序
    return Array.from(portMap.values()).sort((a, b) => a.port - b.port)
  }, [items, monitorUrls, dockerContainers, systemPorts])

  const onlineCount = healthResults.filter(h => h.online).length
  const totalCount = healthResults.length

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      style={{ height: '100%' }}
    >
      <div className="card" style={{ padding: '16px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
        {/* Header - 紧凑化 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{
              width: '26px', height: '26px', borderRadius: '7px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.15) 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Shield style={{ width: '13px', height: '13px', color: '#10b981' }} />
            </div>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{t('cards.serviceMonitor')}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {totalCount > 0 && (
              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                <span style={{ color: onlineCount === totalCount ? '#10b981' : onlineCount > 0 ? '#f59e0b' : '#ef4444', fontWeight: 600 }}>{onlineCount}</span>/{totalCount}
              </span>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); setShowAddUrl(true) }}
              style={{
                width: '26px', height: '26px', borderRadius: '7px',
                background: 'var(--bg-surface)', border: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}
            >
              <Edit3 style={{ width: '11px', height: '11px', color: 'var(--text-muted)' }} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); activeTab === 'ssl' ? runSslCheck() : runHealthCheck() }}
              disabled={isChecking || isSslChecking}
              style={{
                width: '26px', height: '26px', borderRadius: '7px',
                background: 'var(--bg-surface)', border: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}
            >
              <RefreshCw style={{
                width: '11px', height: '11px', color: 'var(--text-muted)',
                animation: isChecking || isSslChecking ? 'spin 1s linear infinite' : 'none',
              }} />
            </button>
          </div>
        </div>

        {/* Tab 切换 - 紧凑化 */}
        <div style={{ display: 'flex', gap: '3px', marginBottom: '8px', padding: '2px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
          {TABS_DEF.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1, padding: '5px 2px', borderRadius: '6px', border: 'none',
                background: activeTab === tab.id ? 'var(--card-bg)' : 'transparent',
                boxShadow: activeTab === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px',
                fontSize: '10px', fontWeight: 500, cursor: 'pointer',
                color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                transition: 'all 0.2s',
              }}
            >
              {tab.icon}
              {t(tab.labelKey)}
            </button>
          ))}
        </div>

        {/* Tab 内容 */}
        <div style={{ flex: 1, minHeight: 0, overflow: 'auto', scrollbarWidth: 'thin' }}>
          <AnimatePresence mode="wait">
            {/* 状态总览 Tab */}
            {activeTab === 'status' && (
              <motion.div key="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {healthResults.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-muted)', fontSize: '11px' }}>
                    {isChecking ? t('monitor.checking') : t('monitor.clickToCheck')}
                  </div>
                ) : (
                  <>
                    {useSearchMode && (
                      <div style={{ position: 'relative', marginBottom: '4px' }}>
                        <Search style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', width: '12px', height: '12px', color: 'var(--text-muted)' }} />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={`搜索 ${healthResults.length} 个服务...`}
                          className="input"
                          style={{ fontSize: '11px', padding: '4px 8px 4px 26px', width: '100%' }}
                        />
                      </div>
                    )}
                    {(useSearchMode ? filteredHealthResults : healthResults).map((result, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: '5px',
                      padding: '4px 6px', background: 'var(--bg-surface)', borderRadius: '6px',
                    }}>
                      <div style={{
                        width: '14px', height: '14px', borderRadius: '3px',
                        background: result.online ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        {result.online
                          ? <CheckCircle style={{ width: '9px', height: '9px', color: '#10b981' }} />
                          : <XCircle style={{ width: '9px', height: '9px', color: '#ef4444' }} />
                        }
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '10px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {result.name}
                        </div>
                      </div>
                      {result.online && result.responseTime > 0 ? (
                        <span style={{
                          fontSize: '9px', fontWeight: 500, flexShrink: 0,
                          color: result.responseTime > 3000 ? '#ef4444' : result.responseTime > 1000 ? '#f59e0b' : '#10b981',
                        }}>
                          {result.responseTime}ms
                        </span>
                      ) : !result.online ? (
                        <span style={{ fontSize: '9px', color: '#ef4444', flexShrink: 0 }}>{t('monitor.offline')}</span>
                      ) : null}
                    </div>
                  ))}
                  </>
                )}
              </motion.div>
            )}

            {/* SSL 证书 Tab */}
            {activeTab === 'ssl' && (
              <motion.div key="ssl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {sslResults.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '12px' }}>
                    {isSslChecking ? t('monitor.checking') : t('monitor.clickToCheck')}
                  </div>
                ) : (
                  sslResults.map((result, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: '8px',
                    }}>
                      <div style={{
                        width: '16px', height: '16px', borderRadius: '4px',
                        background: result.status === 'safe' ? 'rgba(16, 185, 129, 0.15)' : result.status === 'warning' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        {result.status === 'safe'
                          ? <CheckCircle style={{ width: '10px', height: '10px', color: '#10b981' }} />
                          : result.status === 'warning'
                            ? <AlertTriangle style={{ width: '10px', height: '10px', color: '#f59e0b' }} />
                            : <XCircle style={{ width: '10px', height: '10px', color: '#ef4444' }} />
                        }
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)' }}>
                          {result.hostname || result.url}
                        </div>
                      </div>
                      {result.error ? (
                        <span style={{ fontSize: '9px', color: '#ef4444', flexShrink: 0, maxWidth: '80px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={result.error}>{result.error}</span>
                      ) : (
                        <span style={{
                          fontSize: '10px', fontWeight: 500, flexShrink: 0,
                          color: result.status === 'safe' ? '#10b981' : result.status === 'warning' ? '#f59e0b' : '#ef4444',
                        }}>
                          {result.daysLeft}{t('monitor.daysLeft')}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </motion.div>
            )}

            {/* WOL 唤醒 Tab */}
            {activeTab === 'wol' && (
              <motion.div key="wol" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {wolDevices.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '12px' }}>
                    {t('monitor.noWolDevices')}
                  </div>
                ) : (
                  wolDevices.map(device => (
                    <div key={device.id} style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: '8px',
                    }}>
                      <div style={{
                        width: '16px', height: '16px', borderRadius: '4px',
                        background: 'rgba(16, 185, 129, 0.15)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        <Power style={{ width: '10px', height: '10px', color: '#10b981' }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)' }}>{device.name}</div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{device.mac}</div>
                      </div>
                      <button
                        onClick={() => handleWake(device)}
                        disabled={wakingDevice === device.id}
                        style={{
                          padding: '3px 8px', borderRadius: '5px', border: 'none',
                          background: 'rgba(16, 185, 129, 0.15)', color: '#10b981',
                          fontSize: '10px', fontWeight: 500, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', gap: '3px',
                        }}
                      >
                        <RefreshCw style={{
                          width: '9px', height: '9px',
                          animation: wakingDevice === device.id ? 'spin 1s linear infinite' : 'none',
                        }} />
                        {t('monitor.wakeUp')}
                      </button>
                      <button
                        onClick={() => handleDeleteDevice(device.id)}
                        style={{
                          width: '18px', height: '18px', borderRadius: '4px', border: 'none',
                          background: 'rgba(239, 68, 68, 0.1)', display: 'flex',
                          alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                        }}
                      >
                        <Trash2 style={{ width: '9px', height: '9px', color: '#ef4444' }} />
                      </button>
                    </div>
                  ))
                )}
                <button
                  onClick={() => setShowAddDevice(true)}
                  style={{
                    padding: '6px', borderRadius: '8px', border: '1px dashed var(--border-default)',
                    background: 'transparent', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', gap: '4px', cursor: 'pointer',
                    color: 'var(--text-muted)', fontSize: '11px',
                  }}
                >
                  <Plus style={{ width: '12px', height: '12px' }} />
                  {t('monitor.addDevice')}
                </button>
              </motion.div>
            )}

            {/* 已使用端口 Tab */}
            {activeTab === 'ports' && (
              <motion.div key="ports" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                {portInfoList.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '12px' }}>
                    {t('monitor.noPortInfo')}
                  </div>
                ) : (
                  <>
                    {/* 统计概览 */}
                    <div style={{ display: 'flex', gap: '6px', marginBottom: '4px' }}>
                      <div style={{
                        flex: 1, padding: '6px 8px', borderRadius: '6px',
                        background: 'rgba(59, 130, 246, 0.08)', textAlign: 'center',
                      }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#3b82f6' }}>{portInfoList.length}</div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{t('monitor.portCount')}</div>
                      </div>
                      <div style={{
                        flex: 1, padding: '6px 8px', borderRadius: '6px',
                        background: 'rgba(16, 185, 129, 0.08)', textAlign: 'center',
                      }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#10b981' }}>
                          {portInfoList.reduce((sum, p) => sum + p.services.length, 0)}
                        </div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{t('monitor.serviceCount')}</div>
                      </div>
                      <div style={{
                        flex: 1, padding: '6px 8px', borderRadius: '6px',
                        background: 'rgba(139, 92, 246, 0.08)', textAlign: 'center',
                      }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#8b5cf6' }}>
                          {new Set(portInfoList.map(p => p.port)).size}
                        </div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{t('monitor.uniquePorts')}</div>
                      </div>
                    </div>
                    {/* 端口列表 */}
                    {portInfoList.map((info, idx) => (
                      <div key={idx} style={{
                        display: 'flex', alignItems: 'center', gap: '5px',
                        padding: '4px 6px', background: 'var(--bg-surface)', borderRadius: '6px',
                      }}>
                        <div style={{
                          minWidth: '38px', padding: '2px 4px', borderRadius: '4px',
                          background: info.protocol === 'https' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(59, 130, 246, 0.12)',
                          textAlign: 'center', flexShrink: 0,
                        }}>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: info.protocol === 'https' ? '#10b981' : '#3b82f6' }}>
                            {info.port}
                          </div>
                          <div style={{ fontSize: '7px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                            {info.protocol}
                          </div>
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          {info.services.length > 0 ? info.services.map((svc, si) => (
                            <div key={si} style={{
                              display: 'flex', alignItems: 'center', gap: '3px',
                              fontSize: '10px', color: 'var(--text-primary)',
                              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            }}>
                              <span style={{
                                fontSize: '7px', padding: '0px 3px', borderRadius: '2px',
                                background: svc.source === 'system' ? 'rgba(245, 158, 11, 0.15)' : svc.source === 'docker' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(59, 130, 246, 0.1)',
                                color: svc.source === 'system' ? '#f59e0b' : svc.source === 'docker' ? '#8b5cf6' : '#3b82f6',
                                flexShrink: 0,
                              }}>
                                {svc.source === 'system' ? 'S' : svc.source === 'docker' ? 'D' : 'N'}
                              </span>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{svc.name}</span>
                            </div>
                          )) : (
                            <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              {info.process || info.bindAddr || '-'}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 添加 WOL 设备弹窗 */}
      <GlassModal isOpen={showAddDevice} onClose={() => setShowAddDevice(false)} title={t('monitor.addDevice')} size="sm">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>{t('monitor.deviceName')} *</label>
            <input type="text" value={newDevice.name} onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })} className="input" placeholder={t('monitor.deviceName')} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>{t('monitor.macAddress')} *</label>
            <input type="text" value={newDevice.mac} onChange={(e) => setNewDevice({ ...newDevice, mac: e.target.value })} className="input" placeholder="AA:BB:CC:DD:EE:FF" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>{t('monitor.broadcastAddr')}</label>
            <input type="text" value={newDevice.broadcastIp} onChange={(e) => setNewDevice({ ...newDevice, broadcastIp: e.target.value })} className="input" placeholder="默认 255.255.255.255" />
          </div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <GlassButton variant="secondary" onClick={() => setShowAddDevice(false)} style={{ flex: 1 }}>{t('actions.cancel')}</GlassButton>
            <GlassButton variant="primary" onClick={handleAddDevice} style={{ flex: 1 }}>{t('actions.add')}</GlassButton>
          </div>
        </div>
      </GlassModal>

      {/* 编辑监控URL弹窗 */}
      <GlassModal isOpen={showAddUrl} onClose={() => setShowAddUrl(false)} title={t('monitor.editMonitorUrl')} size="sm">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* 已有自定义URL列表 */}
          {monitorUrls.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t('monitor.customMonitorUrl')}</span>
              {monitorUrls.map(m => (
                <div key={m.id} style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: '7px',
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)' }}>{m.name}</div>
                    <div style={{ fontSize: '9px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.url}</div>
                  </div>
                  <button
                    onClick={() => removeMonitorUrl(m.id)}
                    style={{
                      width: '20px', height: '20px', borderRadius: '4px', border: 'none',
                      background: 'rgba(239, 68, 68, 0.1)', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0,
                    }}
                  >
                    <Trash2 style={{ width: '10px', height: '10px', color: '#ef4444' }} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 添加新URL */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t('monitor.addMonitorUrl')}</span>
            <input type="text" value={newUrl.name} onChange={(e) => setNewUrl({ ...newUrl, name: e.target.value })} className="input" placeholder="名称（如：我的服务）" />
            <input type="text" value={newUrl.url} onChange={(e) => setNewUrl({ ...newUrl, url: e.target.value })} className="input" placeholder="URL（如：https://example.com）" />
            <div style={{ display: 'flex', gap: '8px' }}>
              <GlassButton variant="secondary" onClick={() => setShowAddUrl(false)} style={{ flex: 1 }}>{t('actions.close')}</GlassButton>
              <GlassButton
                onClick={() => {
                  if (!newUrl.name || !newUrl.url) {
                    showToast(t('monitor.nameAndUrlRequired'))
                    return
                  }
                  if (!newUrl.url.startsWith('http')) {
                    showToast(t('monitor.urlFormatError'))
                    return
                  }
                  addMonitorUrl({ id: crypto.randomUUID(), name: newUrl.name, url: newUrl.url, addedAt: Date.now() })
                  setNewUrl({ name: '', url: '' })
                  showToast(t('monitor.deviceAdded'))
                }}
                style={{ flex: 1 }}
              >{t('actions.add')}</GlassButton>
            </div>
          </div>
        </div>
      </GlassModal>
    </motion.div>
  )
}

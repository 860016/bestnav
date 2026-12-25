import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Container, Activity, Cpu, HardDrive, RefreshCw, Play, Square, Circle, Download, RotateCw, Info, Database } from 'lucide-react'
import { fetchDockerStats as fetchDockerStatsApi, dockerContainerAction } from '../../services/api'
import type { DockerStats } from '../../types'
import { flipVariants } from './variants'
import { showToast } from '../glass/Toast'
import { ConfirmDialog } from '../glass/ConfirmDialog'
import { useTranslation } from '../../i18n/useTranslation'

export function DockerCard() {
  const [stats, setStats] = useState<DockerStats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [operatingContainer, setOperatingContainer] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ name: string; action: 'start' | 'stop' | 'restart'; label: string } | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const { t } = useTranslation()

  const refreshStats = useCallback(async () => {
    setIsRefreshing(true)
    setError(null)
    try {
      const data = await fetchDockerStatsApi()
      if (data.error) {
        setError(data.error)
      }
      setStats({
        ...data,
        containers: data.containers.map(c => ({
          ...c,
          status: c.status as 'running' | 'stopped' | 'paused'
        }))
      })
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : t('docker.connectFailed')
      setError(errMsg)
      setStats({ isOnline: false, totalContainers: 0, runningContainers: 0, stoppedContainers: 0, totalImages: 0, containers: [] })
    }
    setIsRefreshing(false)
  }, [])

  useEffect(() => {
    refreshStats()
  }, [refreshStats])

  const handleContainerAction = async (name: string, action: 'start' | 'stop' | 'restart') => {
    setOperatingContainer(name)
    try {
      const result = await dockerContainerAction(name, action)
      showToast(result.message)
      // 操作完成后刷新容器列表
      await refreshStats()
    } catch (e) {
      showToast(e instanceof Error ? e.message : t('docker.operationFailed'))
    } finally {
      setOperatingContainer(null)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
    case 'running': return '#10b981'
    case 'stopped': return '#ef4444'
    case 'paused': return '#f59e0b'
    default: return 'var(--text-muted)'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
    case 'running': return <Play style={{ width: '10px', height: '10px' }} />
    case 'stopped': return <Square style={{ width: '10px', height: '10px' }} />
    default: return <Circle style={{ width: '10px', height: '10px' }} />
    }
  }

  const isInstalled = stats?.isOnline === true

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      onClick={() => isInstalled && setShowDetails(!showDetails)}
      style={{ perspective: '1000px', height: '100%', cursor: isInstalled ? 'pointer' : 'default' }}
    >
      <AnimatePresence mode="wait">
        {!isInstalled ? (
          <motion.div
            key="not-installed"
            variants={flipVariants}
            initial="exitFront"
            animate="front"
            exit="exitFront"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
          >
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(107, 114, 128, 0.2) 0%, rgba(75, 85, 99, 0.15) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px'
            }}>
              <Download style={{ width: '28px', height: '28px', color: '#6b7280' }} />
            </div>
            <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
              Docker
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
              {error || (stats ? t('docker.connectFailed') : t('monitor.checking'))}
            </div>
            {error && (
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px', textAlign: 'center', lineHeight: 1.5, maxWidth: '200px' }}>
                {t('docker.confirmDocker')}
              </div>
            )}
            {error && (
              <button
                onClick={(e) => { e.stopPropagation(); refreshStats(); }}
                style={{
                  marginTop: '8px', padding: '4px 12px', borderRadius: '6px',
                  background: 'rgba(107, 114, 128, 0.15)', border: 'none',
                  color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer',
                }}
              >
                {t('actions.refresh')}
              </button>
            )}
          </motion.div>
        ) : !showDetails ? (
          <motion.div
            key="docker-front"
            variants={flipVariants}
            initial="exitFront"
            animate="front"
            exit="exitFront"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ position: 'relative' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2) 0%, rgba(16, 185, 129, 0.15) 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Container style={{ width: '20px', height: '20px', color: '#06b6d4' }} />
                  </div>
                  <div style={{
                    position: 'absolute',
                    top: '-2px',
                    right: '-2px',
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    background: '#10b981',
                    border: '2px solid var(--card-bg)',
                    boxShadow: '0 0 8px rgba(16, 185, 129, 0.5)'
                  }} />
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>Docker</div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {stats?.runningContainers ?? 0} / {stats?.totalContainers ?? 0} {t('docker.running')}
                  </div>
                </div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); refreshStats(); }}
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
                  cursor: 'pointer'
                }}
              >
                <RefreshCw style={{ 
                  width: '16px', 
                  height: '16px', 
                  color: 'var(--text-muted)',
                  animation: isRefreshing ? 'spin 1s linear infinite' : 'none'
                }} />
              </button>
            </div>

            {/* Scrollable content */}
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', scrollbarWidth: 'thin' }}>
            {/* Stats Row - 横向排列 */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <Activity style={{ width: '14px', height: '14px', color: '#10b981', flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: 1 }}>{t('docker.running')}</div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: '#10b981', lineHeight: 1.3 }}>{stats?.runningContainers ?? 0}</div>
                </div>
              </div>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <Square style={{ width: '14px', height: '14px', color: '#ef4444', flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: 1 }}>{t('docker.stopped')}</div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: '#ef4444', lineHeight: 1.3 }}>{stats?.stoppedContainers ?? 0}</div>
                </div>
              </div>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <HardDrive style={{ width: '14px', height: '14px', color: '#06b6d4', flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: 1 }}>{t('docker.images')}</div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>{stats?.totalImages ?? 0}</div>
                </div>
              </div>
            </div>

            {/* CPU / Memory Summary */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', alignContent: 'start', marginBottom: '8px' }}>
              <div style={{ padding: '8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <Cpu style={{ width: '11px', height: '11px', color: '#10b981' }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{t('docker.cpu')}</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {((stats?.containers || []).reduce((sum, c) => sum + c.cpu, 0)).toFixed(1)}%
                </div>
              </div>
              <div style={{ padding: '8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                  <Activity style={{ width: '11px', height: '11px', color: '#06b6d4' }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{t('docker.memory')}</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {((stats?.containers || []).reduce((sum, c) => sum + c.memory, 0) / 1024).toFixed(2)} GB
                </div>
              </div>
            </div>

            {/* Container list on front side */}
            {(stats?.containers?.length ?? 0) > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {(stats?.containers || []).map((container, index) => (
                  <motion.div
                    key={container.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 8px',
                      background: 'var(--bg-surface)',
                      borderRadius: '8px'
                    }}
                  >
                    {/* 左侧操作按钮 */}
                    <div style={{ display: 'flex', gap: '3px', flexShrink: 0 }}>
                      {container.status === 'running' ? (
                        <>
                          <button
                            onClick={(e) => { e.stopPropagation(); setConfirmAction({ name: container.name, action: 'restart', label: t('actions.refresh') }) }}
                            disabled={operatingContainer === container.name}
                            title="重启"
                            style={{
                              width: '22px', height: '22px', borderRadius: '5px',
                              background: 'rgba(6, 182, 212, 0.15)', border: 'none',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              cursor: 'pointer', transition: 'background 0.2s',
                            }}
                            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(6, 182, 212, 0.3)' }}
                            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(6, 182, 212, 0.15)' }}
                          >
                            <RotateCw style={{ width: '10px', height: '10px', color: '#06b6d4', animation: operatingContainer === container.name ? 'spin 1s linear infinite' : 'none' }} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setConfirmAction({ name: container.name, action: 'stop', label: t('docker.stopped') }) }}
                            disabled={operatingContainer === container.name}
                            title="停止"
                            style={{
                              width: '22px', height: '22px', borderRadius: '5px',
                              background: 'rgba(239, 68, 68, 0.15)', border: 'none',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              cursor: 'pointer', transition: 'background 0.2s',
                            }}
                            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(239, 68, 68, 0.3)' }}
                            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(239, 68, 68, 0.15)' }}
                          >
                            <Square style={{ width: '9px', height: '9px', color: '#ef4444' }} />
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={(e) => { e.stopPropagation(); setConfirmAction({ name: container.name, action: 'start', label: t('docker.running') }) }}
                          disabled={operatingContainer === container.name}
                          title="启动"
                          style={{
                            width: '22px', height: '22px', borderRadius: '5px',
                            background: 'rgba(16, 185, 129, 0.15)', border: 'none',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', transition: 'background 0.2s',
                          }}
                          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(16, 185, 129, 0.3)' }}
                          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(16, 185, 129, 0.15)' }}
                        >
                          <Play style={{ width: '10px', height: '10px', color: '#10b981' }} />
                        </button>
                      )}
                    </div>

                    <div style={{
                      width: '20px', height: '20px', borderRadius: '5px',
                      background: `${getStatusColor(container.status)}20`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: getStatusColor(container.status), flexShrink: 0
                    }}>
                      {getStatusIcon(container.status)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {container.name}
                      </div>
                    </div>
                    {container.status === 'running' && (
                      <div style={{ display: 'flex', gap: '6px', fontSize: '9px', flexShrink: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                          <Cpu style={{ width: '9px', height: '9px', color: '#10b981' }} />
                          <span style={{ color: 'var(--text-secondary)' }}>{container.cpu.toFixed(1)}%</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                          <Activity style={{ width: '9px', height: '9px', color: '#06b6d4' }} />
                          <span style={{ color: 'var(--text-secondary)' }}>{container.memory}MB</span>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
            </div>
          </motion.div>
        ) : (
          /* 翻转后 - 容器详情 */
          <motion.div
            key="docker-back"
            variants={flipVariants}
            initial="exitBack"
            animate="back"
            exit="exitBack"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Info style={{ width: '16px', height: '16px', color: '#06b6d4' }} />
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{t('docker.containers')}</span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); refreshStats(); }}
                disabled={isRefreshing}
                style={{
                  padding: '4px 10px', borderRadius: '8px',
                  background: 'rgba(6, 182, 212, 0.12)', border: 'none',
                  display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontSize: '11px', color: '#06b6d4',
                }}
              >
                <RefreshCw style={{ width: '11px', height: '11px', animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }} /> {t('actions.refresh')}
              </button>
            </div>

            {/* 容器详情列表 - 显示镜像、创建时间、端口、网络流量 */}
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', scrollbarWidth: 'thin', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {(stats?.containers || []).map((container, i) => {
                const createdStr = container.created ? new Date(container.created * 1000).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''
                const portStr = (container.ports || [])
                  .filter((p: any) => p.PublicPort)
                  .map((p: any) => `${p.PublicPort}:${p.PrivatePort}`)
                  .join(', ')
                const rxStr = container.networkRx ? (container.networkRx / 1024 / 1024).toFixed(1) + 'MB' : ''
                const txStr = container.networkTx ? (container.networkTx / 1024 / 1024).toFixed(1) + 'MB' : ''

                return (
                  <motion.div
                    key={container.name}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.02 }}
                    style={{
                      padding: '8px 10px', background: 'var(--bg-surface)', borderRadius: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{
                        width: '16px', height: '16px', borderRadius: '4px',
                        background: `${getStatusColor(container.status)}20`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: getStatusColor(container.status), flexShrink: 0,
                      }}>
                        {getStatusIcon(container.status)}
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)', flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {container.name}
                      </span>
                    </div>
                    <div style={{ marginTop: '4px', display: 'flex', flexWrap: 'wrap', gap: '4px 10px', fontSize: '10px', color: 'var(--text-muted)', paddingLeft: '22px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <Database style={{ width: '9px', height: '9px' }} />
                        {container.image?.length > 25 ? container.image.slice(0, 25) + '...' : container.image}
                      </span>
                      {createdStr && (
                        <span>{createdStr}</span>
                      )}
                      {portStr && (
                        <span style={{ color: '#06b6d4' }}>{t('docker.ports')}: {portStr}</span>
                      )}
                      {rxStr && (
                        <span>↓{rxStr} ↑{txStr}</span>
                      )}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 容器操作确认对话框 */}
      <ConfirmDialog
        isOpen={confirmAction !== null}
        title={t('actions.confirm')}
        message={`${confirmAction?.label || ''} ${t('docker.containers').toLowerCase()} "${confirmAction?.name || ''}"?`}
        confirmText={confirmAction?.label || t('actions.confirm')}
        cancelText={t('actions.cancel')}
        onConfirm={() => {
          if (confirmAction) {
            handleContainerAction(confirmAction.name, confirmAction.action)
          }
          setConfirmAction(null)
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </motion.div>
  )
}

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Key, Settings, RefreshCw, Plus, Trash2, CheckCircle, XCircle, Loader2, Edit2, X, Check } from 'lucide-react'
import { useDataStore } from '../../stores/dataStore'
import type { APIProvider } from '../../types'

const PROVIDER_TEMPLATES = [
  { name: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1' },
  { name: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1' },
  { name: 'Moonshot', baseUrl: 'https://api.moonshot.cn/v1' },
  { name: 'ZhipuAI', baseUrl: 'https://open.bigmodel.cn/api/paas/v4' },
  { name: 'Custom', baseUrl: '' }
]

type ProviderStatus = 'idle' | 'checking' | 'available' | 'unavailable' | 'error'

export function TokenUsageCard() {
  const providers = useDataStore((s) => s.providers)
  const setProvidersAction = useDataStore((s) => s.setProviders)
  const [showConfig, setShowConfig] = useState(false)
  const [showAddProvider, setShowAddProvider] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ name: '', apiKey: '', baseUrl: '' })
  const [newProvider, setNewProvider] = useState({ name: '', apiKey: '', baseUrl: '' })
  const [selectedProvider, setSelectedProvider] = useState<string>('')
  const [providerStatuses, setProviderStatuses] = useState<Record<string, ProviderStatus>>({})
  const [modelCounts, setModelCounts] = useState<Record<string, number>>({})

  useEffect(() => {
    if (providers.length > 0 && !providers.find(p => p.id === selectedProvider)) {
      setSelectedProvider(providers[0].id)
    } else if (providers.length === 0) {
      setSelectedProvider('')
    }
  }, [providers, selectedProvider])

  const checkApi = useCallback(async (provider: APIProvider): Promise<{ status: ProviderStatus; models?: number }> => {
    try {
      const response = await fetch(`${provider.baseUrl}/models`, {
        headers: {
          'Authorization': `Bearer ${provider.apiKey}`,
          'Content-Type': 'application/json'
        },
        signal: AbortSignal.timeout(10000),
      })

      if (response.ok) {
        try {
          const data = await response.json()
          const models = Array.isArray(data?.data) ? data.data.length : 0
          return { status: 'available', models }
        } catch {
          return { status: 'available' }
        }
      } else if (response.status === 401 || response.status === 403) {
        return { status: 'unavailable' }
      } else {
        return { status: 'error' }
      }
    } catch {
      return { status: 'error' }
    }
  }, [])

  const checkAll = useCallback(async () => {
    for (const provider of providers) {
      setProviderStatuses(prev => ({ ...prev, [provider.id]: 'checking' }))
      const result = await checkApi(provider)
      setProviderStatuses(prev => ({ ...prev, [provider.id]: result.status }))
      if (result.models !== undefined) {
        setModelCounts(prev => ({ ...prev, [provider.id]: result.models! }))
      }
    }
  }, [providers, checkApi])

  useEffect(() => {
    if (providers.length > 0) {
      checkAll()
    }
  }, [providers.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const addProvider = () => {
    if (!newProvider.name || !newProvider.apiKey) return

    const provider: APIProvider = {
      id: Date.now().toString(),
      ...newProvider
    }

    const updated = [...providers, provider]
    setProvidersAction(updated)
    setNewProvider({ name: '', apiKey: '', baseUrl: '' })
    setShowAddProvider(false)
    setSelectedProvider(provider.id)
  }

  const removeProvider = (id: string) => {
    const updated = providers.filter(p => p.id !== id)
    setProvidersAction(updated)
    if (selectedProvider === id) {
      setSelectedProvider(updated[0]?.id || '')
    }
  }

  const startEdit = (provider: APIProvider) => {
    setEditingId(provider.id)
    setEditForm({ name: provider.name, apiKey: provider.apiKey, baseUrl: provider.baseUrl })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditForm({ name: '', apiKey: '', baseUrl: '' })
  }

  const saveEdit = () => {
    if (!editingId || !editForm.name || !editForm.apiKey) return
    const updated = providers.map(p =>
      p.id === editingId ? { ...p, name: editForm.name, apiKey: editForm.apiKey, baseUrl: editForm.baseUrl } : p
    )
    setProvidersAction(updated)
    setEditingId(null)
    setEditForm({ name: '', apiKey: '', baseUrl: '' })
  }

  const getStatusIcon = (status: ProviderStatus) => {
    switch (status) {
      case 'checking': return <Loader2 style={{ width: '12px', height: '12px', color: '#f59e0b', animation: 'spin 1s linear infinite' }} />
      case 'available': return <CheckCircle style={{ width: '12px', height: '12px', color: '#10b981' }} />
      case 'unavailable': return <XCircle style={{ width: '12px', height: '12px', color: '#ef4444' }} />
      case 'error': return <XCircle style={{ width: '12px', height: '12px', color: '#f59e0b' }} />
      default: return <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--bg-muted)' }} />
    }
  }

  const getStatusLabel = (status: ProviderStatus) => {
    switch (status) {
      case 'checking': return '检测中'
      case 'available': return '可用'
      case 'unavailable': return '不可用'
      case 'error': return '连接失败'
      default: return '未检测'
    }
  }

  const getStatusColor = (status: ProviderStatus) => {
    switch (status) {
      case 'available': return '#10b981'
      case 'unavailable': return '#ef4444'
      case 'checking': return '#f59e0b'
      case 'error': return '#f59e0b'
      default: return 'var(--text-muted)'
    }
  }

  const getStatusBg = (status: ProviderStatus) => {
    switch (status) {
      case 'available': return 'rgba(16, 185, 129, 0.1)'
      case 'unavailable': return 'rgba(239, 68, 68, 0.1)'
      case 'checking': return 'rgba(245, 158, 11, 0.1)'
      case 'error': return 'rgba(245, 158, 11, 0.1)'
      default: return 'var(--bg-muted)'
    }
  }

  const availableCount = Object.values(providerStatuses).filter(s => s === 'available').length
  const currentProvider = providers.find(p => p.id === selectedProvider)
  const currentStatus = selectedProvider ? providerStatuses[selectedProvider] : 'idle'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      style={{ perspective: '1000px', height: '100%' }}
    >
      <AnimatePresence mode="wait">
        {!showConfig ? (
          <motion.div
            key="main"
            initial={{ rotateY: 0, opacity: 1 }}
            exit={{ rotateY: -15, opacity: 0 }}
            className="card"
            style={{ padding: '16px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '8px',
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.15) 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Key style={{ width: '16px', height: '16px', color: '#10b981' }} />
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>API 检测</div>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {providers.length > 0 ? `${availableCount}/${providers.length} 可用` : '未配置'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                {providers.length > 1 && (
                  <button
                    onClick={() => {
                      const idx = providers.findIndex(p => p.id === selectedProvider)
                      const nextIdx = (idx + 1) % providers.length
                      setSelectedProvider(providers[nextIdx].id)
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '4px',
                      padding: '3px 8px', borderRadius: '6px', border: 'none',
                      background: 'var(--bg-surface)', color: '#10b981',
                      fontSize: '10px', fontWeight: 500, cursor: 'pointer',
                    }}
                  >
                    {currentProvider?.name || '选择'}
                  </button>
                )}
                <button
                  onClick={checkAll}
                  disabled={providers.length === 0}
                  style={{
                    width: '28px', height: '28px', borderRadius: '6px',
                    background: 'var(--bg-surface)', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: providers.length > 0 ? 'pointer' : 'not-allowed',
                    opacity: providers.length > 0 ? 1 : 0.5,
                  }}
                >
                  <RefreshCw style={{ width: '12px', height: '12px', color: 'var(--text-muted)' }} />
                </button>
                <button
                  onClick={() => setShowConfig(true)}
                  style={{
                    width: '28px', height: '28px', borderRadius: '6px',
                    background: 'var(--bg-surface)', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  }}
                >
                  <Settings style={{ width: '12px', height: '12px', color: 'var(--text-muted)' }} />
                </button>
              </div>
            </div>

            {providers.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <button
                  onClick={() => setShowConfig(true)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '8px 16px',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    border: 'none', borderRadius: '8px', color: 'white',
                    fontSize: '12px', fontWeight: 500, cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                  }}
                >
                  <Plus style={{ width: '14px', height: '14px' }} />
                  添加 API Key
                </button>
              </div>
            ) : (
              <div style={{ flex: 1, overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {providers.map((provider, index) => {
                  const status = providerStatuses[provider.id] || 'idle'
                  const isSelected = provider.id === selectedProvider
                  return (
                    <motion.div
                      key={provider.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03 }}
                      onClick={() => setSelectedProvider(provider.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '4px 8px', background: isSelected ? 'rgba(16, 185, 129, 0.06)' : 'var(--bg-surface)',
                        borderRadius: '6px', cursor: 'pointer',
                        border: isSelected ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid transparent',
                      }}
                    >
                      <div style={{
                        width: '22px', height: '22px', borderRadius: '5px',
                        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.15) 100%)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '9px', fontWeight: 600, color: '#10b981', flexShrink: 0,
                      }}>
                        {provider.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-primary)', fontWeight: 500, lineHeight: '1.2' }}>{provider.name}</div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: '1.2' }}>
                          {provider.apiKey.slice(0, 6)}...{provider.apiKey.slice(-4)}
                        </div>
                      </div>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: '3px',
                        padding: '2px 6px', borderRadius: '4px',
                        background: getStatusBg(status), flexShrink: 0,
                      }}>
                        {getStatusIcon(status)}
                        <span style={{ fontSize: '9px', color: getStatusColor(status), fontWeight: 500 }}>
                          {getStatusLabel(status)}
                        </span>
                      </div>
                    </motion.div>
                  )
                })}

                {currentProvider && currentStatus === 'available' && modelCounts[selectedProvider] !== undefined && (
                  <div style={{ padding: '4px 8px', background: 'rgba(16, 185, 129, 0.08)', borderRadius: '6px', marginTop: '2px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-primary)' }}>
                      <span style={{ color: '#10b981', fontWeight: 600 }}>{currentProvider.name}</span>
                      {' · '}可用模型 <span style={{ fontWeight: 600 }}>{modelCounts[selectedProvider]}</span> 个
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="config"
            initial={{ rotateY: 15, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            exit={{ rotateY: 15, opacity: 0 }}
            className="card"
            style={{ padding: '16px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>API 管理</span>
              <button
                onClick={() => { setShowConfig(false); setShowAddProvider(false); setEditingId(null); }}
                style={{
                  width: '26px', height: '26px', borderRadius: '6px',
                  background: 'var(--bg-surface)', border: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <Settings style={{ width: '12px', height: '12px', color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div style={{ flex: 1, overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {providers.map((provider) => {
                const status = providerStatuses[provider.id] || 'idle'
                const isEditing = editingId === provider.id
                return (
                  <div key={provider.id}>
                    {isEditing ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '8px', background: 'var(--bg-surface)', borderRadius: '6px' }}
                      >
                        <input
                          type="text"
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          placeholder="名称"
                          className="input"
                          style={{ fontSize: '11px', padding: '4px 8px' }}
                        />
                        <input
                          type="password"
                          value={editForm.apiKey}
                          onChange={(e) => setEditForm({ ...editForm, apiKey: e.target.value })}
                          placeholder="API Key"
                          className="input"
                          style={{ fontSize: '11px', padding: '4px 8px' }}
                        />
                        <input
                          type="text"
                          value={editForm.baseUrl}
                          onChange={(e) => setEditForm({ ...editForm, baseUrl: e.target.value })}
                          placeholder="Base URL（可选）"
                          className="input"
                          style={{ fontSize: '11px', padding: '4px 8px' }}
                        />
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            onClick={cancelEdit}
                            style={{
                              flex: 1, padding: '4px', background: 'var(--bg-muted)',
                              border: 'none', borderRadius: '5px', color: 'var(--text-muted)',
                              fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px',
                            }}
                          >
                            <X style={{ width: '10px', height: '10px' }} /> 取消
                          </button>
                          <button
                            onClick={saveEdit}
                            disabled={!editForm.name || !editForm.apiKey}
                            style={{
                              flex: 1, padding: '4px',
                              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                              border: 'none', borderRadius: '5px', color: 'white',
                              fontSize: '11px', cursor: 'pointer',
                              opacity: editForm.name && editForm.apiKey ? 1 : 0.5,
                              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px',
                            }}
                          >
                            <Check style={{ width: '10px', height: '10px' }} /> 保存
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <div
                        style={{
                          display: 'flex', alignItems: 'center', gap: '6px',
                          padding: '4px 8px', background: 'var(--bg-surface)', borderRadius: '6px',
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-primary)', fontWeight: 500, lineHeight: '1.2' }}>{provider.name}</div>
                          <div style={{ fontSize: '9px', color: 'var(--text-muted)', lineHeight: '1.2' }}>
                            {provider.baseUrl || '默认端点'}
                          </div>
                        </div>
                        <div style={{
                          display: 'flex', alignItems: 'center', gap: '2px',
                          padding: '1px 5px', borderRadius: '4px',
                          background: getStatusBg(status), flexShrink: 0,
                        }}>
                          {getStatusIcon(status)}
                        </div>
                        <button
                          onClick={() => startEdit(provider)}
                          style={{
                            padding: '3px', background: 'rgba(59, 130, 246, 0.1)',
                            border: 'none', borderRadius: '4px', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}
                        >
                          <Edit2 style={{ width: '10px', height: '10px', color: '#3b82f6' }} />
                        </button>
                        <button
                          onClick={() => removeProvider(provider.id)}
                          style={{
                            padding: '3px', background: 'rgba(239, 68, 68, 0.1)',
                            border: 'none', borderRadius: '4px', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}
                        >
                          <Trash2 style={{ width: '10px', height: '10px', color: '#ef4444' }} />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}

              {showAddProvider ? (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '8px', background: 'var(--bg-surface)', borderRadius: '6px' }}
                >
                  <select
                    value={newProvider.name}
                    onChange={(e) => {
                      const template = PROVIDER_TEMPLATES.find(t => t.name === e.target.value)
                      setNewProvider({
                        name: e.target.value,
                        apiKey: '',
                        baseUrl: template?.baseUrl || ''
                      })
                    }}
                    className="input"
                    style={{ fontSize: '11px', padding: '4px 8px' }}
                  >
                    <option value="">选择提供商</option>
                    {PROVIDER_TEMPLATES.map(t => (
                      <option key={t.name} value={t.name}>{t.name}</option>
                    ))}
                  </select>
                  <input
                    type="password"
                    value={newProvider.apiKey}
                    onChange={(e) => setNewProvider({ ...newProvider, apiKey: e.target.value })}
                    placeholder="API Key"
                    className="input"
                    style={{ fontSize: '11px', padding: '4px 8px' }}
                  />
                  <input
                    type="text"
                    value={newProvider.baseUrl}
                    onChange={(e) => setNewProvider({ ...newProvider, baseUrl: e.target.value })}
                    placeholder="Base URL（可选）"
                    className="input"
                    style={{ fontSize: '11px', padding: '4px 8px' }}
                  />
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      onClick={() => setShowAddProvider(false)}
                      style={{
                        flex: 1, padding: '4px', background: 'var(--bg-muted)',
                        border: 'none', borderRadius: '5px', color: 'var(--text-muted)',
                        fontSize: '11px', cursor: 'pointer',
                      }}
                    >
                      取消
                    </button>
                    <button
                      onClick={addProvider}
                      disabled={!newProvider.name || !newProvider.apiKey}
                      style={{
                        flex: 1, padding: '4px',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        border: 'none', borderRadius: '5px', color: 'white',
                        fontSize: '11px', cursor: 'pointer',
                        opacity: newProvider.name && newProvider.apiKey ? 1 : 0.5,
                      }}
                    >
                      添加
                    </button>
                  </div>
                </motion.div>
              ) : (
                <button
                  onClick={() => setShowAddProvider(true)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px',
                    padding: '6px', background: 'rgba(16, 185, 129, 0.1)',
                    border: '1px dashed rgba(16, 185, 129, 0.3)', borderRadius: '6px',
                    color: '#10b981', fontSize: '11px', cursor: 'pointer',
                  }}
                >
                  <Plus style={{ width: '12px', height: '12px' }} />
                  添加 API Key
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

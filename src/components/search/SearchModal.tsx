import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Star, Globe } from 'lucide-react'
import { useNavigationStore } from '../../stores/navigationStore'
import { useAuthStore } from '../../stores/authStore'
import type { NavigationItem } from '../../types'

interface SearchModalProps {
  isOpen: boolean
  onClose: () => void
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const { items, networkMode } = useNavigationStore()
  const { isAuthenticated } = useAuthStore()

  const filteredItems = useMemo(() => {
    if (!query.trim()) {
      return items.filter(item => isAuthenticated || item.showWhenLoggedOut).slice(0, 8)
    }
    
    const lowerQuery = query.toLowerCase()
    return items.filter(item => {
      if (!isAuthenticated && !item.showWhenLoggedOut) return false
      return (
        item.name.toLowerCase().includes(lowerQuery) ||
        (item.description?.toLowerCase().includes(lowerQuery)) ||
        (item.intranetUrl?.toLowerCase().includes(lowerQuery)) ||
        (item.publicUrl?.toLowerCase().includes(lowerQuery))
      )
    })
  }, [query, items, isAuthenticated])

  const handleSelect = useCallback((item: NavigationItem) => {
    const url = networkMode === 'intranet' 
      ? (item.intranetUrl || item.publicUrl) 
      : (item.publicUrl || item.intranetUrl)
    if (url) {
      window.open(url, '_blank')
    }
    onClose()
    setQuery('')
  }, [networkMode, onClose])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      setSelectedIndex(prev => Math.min(prev + 1, filteredItems.length - 1))
      break
    case 'ArrowUp':
      e.preventDefault()
      setSelectedIndex(prev => Math.max(prev - 1, 0))
      break
    case 'Enter':
      e.preventDefault()
      if (filteredItems[selectedIndex]) {
        handleSelect(filteredItems[selectedIndex])
      }
      break
    case 'Escape':
      e.preventDefault()
      onClose()
      break
    }
  }, [filteredItems, selectedIndex, handleSelect, onClose])

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
    }
  }, [isOpen])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  if (!isOpen) return null

  const mobile = typeof window !== 'undefined' && window.innerWidth < 768

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          display: 'flex',
          alignItems: mobile ? 'flex-start' : 'flex-start',
          justifyContent: 'center',
          padding: mobile ? 0 : '16px',
          paddingTop: mobile ? 0 : '15vh'
        }}
        onClick={onClose}
      >
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(8px)'
        }} />
        
        <motion.div
          initial={mobile ? { y: '100%' } : { scale: 0.95, opacity: 0, y: -20 }}
          animate={mobile ? { y: 0 } : { scale: 1, opacity: 1, y: 0 }}
          exit={mobile ? { y: '100%' } : { scale: 0.95, opacity: 0, y: -20 }}
          transition={mobile
            ? { type: 'spring', damping: 30, stiffness: 300 }
            : { type: 'spring', damping: 25, stiffness: 300 }
          }
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: mobile ? '100%' : '560px',
            background: 'var(--card-bg)',
            backdropFilter: 'blur(20px)',
            borderRadius: mobile ? '20px 20px 0 0' : '16px',
            border: mobile ? 'none' : '1px solid var(--border-subtle)',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-lg)',
            maxHeight: mobile ? 'calc(90vh - 68px)' : undefined,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* 移动端拖拽指示条 */}
          {mobile && (
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              padding: '10px 0 4px',
            }}>
              <div style={{
                width: '36px',
                height: '4px',
                borderRadius: '2px',
                background: 'var(--border-default)',
              }} />
            </div>
          )}

          {/* 搜索输入框 */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: mobile ? '8px 16px 12px' : '16px 20px',
            borderBottom: '1px solid var(--border-subtle)'
          }}>
            <Search style={{ width: '20px', height: '20px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="搜索导航卡片..."
              autoFocus
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: '16px',
                color: 'var(--text-primary)'
              }}
            />
            {!mobile && (
              <button
                onClick={onClose}
                style={{
                  padding: '6px 10px',
                  background: 'var(--bg-surface)',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  cursor: 'pointer'
                }}
              >
                ESC
              </button>
            )}
          </div>

          {/* 搜索结果 */}
          <div style={{ maxHeight: '400px', overflow: 'auto' }}>
            {filteredItems.length > 0 ? (
              filteredItems.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  onClick={() => handleSelect(item)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 20px',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                    background: index === selectedIndex ? 'var(--bg-surface)' : 'transparent'
                  }}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(6, 182, 212, 0.1) 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Globe style={{ width: '18px', height: '18px', color: 'var(--accent)' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ 
                      fontSize: '14px', 
                      fontWeight: 500, 
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {item.name}
                    </div>
                    {item.description && (
                      <div style={{ 
                        fontSize: '12px', 
                        color: 'var(--text-muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {item.description}
                      </div>
                    )}
                  </div>
                  {item.showWhenLoggedOut && (
                    <Star style={{ width: '14px', height: '14px', color: '#f59e0b' }} />
                  )}
                </motion.div>
              ))
            ) : (
              <div style={{
                padding: '40px 20px',
                textAlign: 'center',
                color: 'var(--text-muted)'
              }}>
                <Search style={{ width: '32px', height: '32px', margin: '0 auto 12px', opacity: 0.5 }} />
                <p style={{ fontSize: '14px' }}>未找到匹配的卡片</p>
              </div>
            )}
          </div>

          {/* 底部提示 */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 20px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '12px',
            color: 'var(--text-muted)'
          }}>
            <div style={{ display: 'flex', gap: '16px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <kbd style={{ 
                  padding: '2px 6px', 
                  background: 'var(--bg-surface)', 
                  borderRadius: '4px',
                  fontSize: '11px'
                }}>↑↓</kbd>
                导航
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <kbd style={{ 
                  padding: '2px 6px', 
                  background: 'var(--bg-surface)', 
                  borderRadius: '4px',
                  fontSize: '11px'
                }}>Enter</kbd>
                打开
              </span>
            </div>
            <span>{filteredItems.length} 个结果</span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

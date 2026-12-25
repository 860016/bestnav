import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export interface ContextMenuItem {
  label: string
  icon?: React.ReactNode
  onClick: () => void
  danger?: boolean
  divider?: boolean
}

interface ContextMenuState {
  visible: boolean
  x: number
  y: number
  items: ContextMenuItem[]
}

const initialState: ContextMenuState = {
  visible: false,
  x: 0,
  y: 0,
  items: [],
}

// 全局单例状态，供 showContextMenu 调用
let setGlobalState: ((s: ContextMenuState) => void) | null = null

function isMobile() {
  return typeof window !== 'undefined' && window.innerWidth < 768
}

export function showContextMenu(e: React.MouseEvent | MouseEvent, items: ContextMenuItem[]) {
  e.preventDefault()
  e.stopPropagation()
  if (!setGlobalState) return

  const mobile = isMobile()
  const menuHeight = items.length * 48 + 20

  let x: number, y: number
  if (mobile) {
    // 移动端：菜单水平居中，垂直方向靠近触发点但不超出
    x = Math.max(16, Math.min(e.clientX - 90, window.innerWidth - 196))
    y = Math.min(e.clientY, window.innerHeight - menuHeight - 20)
  } else {
    x = Math.min(e.clientX, window.innerWidth - 200)
    y = Math.min(e.clientY, window.innerHeight - items.length * 40 - 20)
  }

  setGlobalState({ visible: true, x, y, items })
}

export function ContextMenuProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ContextMenuState>(initialState)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setGlobalState = setState
    return () => { setGlobalState = null }
  }, [])

  const handleClose = useCallback(() => {
    setState(prev => ({ ...prev, visible: false }))
  }, [])

  // 点击任意位置关闭
  useEffect(() => {
    if (!state.visible) return
    const handleClick = () => handleClose()
    const handleScroll = () => handleClose()
    const handleResize = () => handleClose()
    document.addEventListener('click', handleClick)
    document.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('click', handleClick)
      document.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', handleResize)
    }
  }, [state.visible, handleClose])

  // ESC 关闭
  useEffect(() => {
    if (!state.visible) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [state.visible, handleClose])

  const mobile = isMobile()

  return (
    <>
      {children}
      <AnimatePresence>
        {state.visible && (
          <>
            {/* 移动端半透明遮罩 */}
            {mobile && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{
                  position: 'fixed',
                  inset: 0,
                  zIndex: 9998,
                  background: 'rgba(0, 0, 0, 0.3)',
                }}
                onClick={handleClose}
              />
            )}
            <motion.div
              ref={menuRef}
              initial={mobile ? { opacity: 0, scale: 0.9, y: 10 } : { opacity: 0, scale: 0.92, y: -4 }}
              animate={mobile ? { opacity: 1, scale: 1, y: 0 } : { opacity: 1, scale: 1, y: 0 }}
              exit={mobile ? { opacity: 0, scale: 0.9, y: 10 } : { opacity: 0, scale: 0.92, y: -4 }}
              transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
              style={{
                position: 'fixed',
                left: mobile ? '50%' : state.x,
                top: state.y,
                transform: mobile ? 'translateX(-50%)' : undefined,
                zIndex: 9999,
                minWidth: mobile ? '180px' : '180px',
                maxWidth: mobile ? 'calc(100vw - 32px)' : undefined,
                padding: '6px',
                background: 'var(--card-bg)',
                backdropFilter: 'blur(24px)',
                borderRadius: mobile ? '16px' : '12px',
                border: '1px solid var(--border-default)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.3), 0 2px 8px rgba(0,0,0,0.2)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {state.items.map((item, i) => (
                <div key={i}>
                  {item.divider && i > 0 && (
                    <div style={{
                      height: '1px',
                      background: 'var(--border-subtle)',
                      margin: '4px 8px',
                    }} />
                  )}
                  <button
                    onClick={() => {
                      item.onClick()
                      handleClose()
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: mobile ? '12px 14px' : '8px 12px',
                      borderRadius: mobile ? '12px' : '8px',
                      fontSize: mobile ? '15px' : '13px',
                      fontWeight: 500,
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'background 0.15s',
                      background: 'transparent',
                      color: item.danger ? '#ef4444' : 'var(--text-primary)',
                      minHeight: mobile ? '44px' : undefined,
                    }}
                    onMouseEnter={(e) => {
                      if (!mobile) {
                        (e.target as HTMLElement).style.background = item.danger
                          ? 'rgba(239, 68, 68, 0.1)'
                          : 'var(--bg-surface)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!mobile) {
                        (e.target as HTMLElement).style.background = 'transparent'
                      }
                    }}
                  >
                    {item.icon && <span style={{ display: 'flex', alignItems: 'center' }}>{item.icon}</span>}
                    <span>{item.label}</span>
                  </button>
                </div>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

interface GlassModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

const sizeMap = {
  sm: 384,
  md: 448,
  lg: 512,
  xl: 576
}

function isMobile() {
  return typeof window !== 'undefined' && window.innerWidth < 768
}

export function GlassModal({ isOpen, onClose, title, children, size = 'md' }: GlassModalProps) {
  const mobile = isMobile()

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: mobile ? 'flex-end' : 'center',
            justifyContent: 'center',
            // 底部留出移动端导航栏的空间（与 main 的 padding-bottom 保持一致：68px + 安全区）
            padding: mobile ? '0 0 calc(68px + env(safe-area-inset-bottom, 0px))' : '16px',
          }}
          onClick={onClose}
        >
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(8px)'
          }} />
          
          <motion.div
            initial={mobile ? { y: '100%' } : { scale: 0.95, opacity: 0 }}
            animate={mobile ? { y: 0 } : { scale: 1, opacity: 1 }}
            exit={mobile ? { y: '100%' } : { scale: 0.95, opacity: 0 }}
            transition={mobile
              ? { type: 'spring', damping: 30, stiffness: 300 }
              : { type: 'spring', damping: 25, stiffness: 300 }
            }
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: mobile ? '100%' : sizeMap[size],
              background: 'var(--card-bg)',
              backdropFilter: 'blur(20px)',
              borderRadius: mobile ? '20px 20px 0 0' : '20px',
              border: mobile ? 'none' : '1px solid var(--border-subtle)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-lg)',
              maxHeight: mobile ? 'calc(90dvh - 68px - env(safe-area-inset-bottom, 0px))' : undefined,
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 移动端拖拽指示条 */}
            {mobile && (
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                padding: '10px 0 4px',
                flexShrink: 0,
              }}>
                <div style={{
                  width: '36px',
                  height: '4px',
                  borderRadius: '2px',
                  background: 'var(--border-default)',
                }} />
              </div>
            )}

            {title && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: mobile ? '8px 20px 16px' : '20px',
                borderBottom: '1px solid var(--border-subtle)',
                flexShrink: 0,
              }}>
                <h2 style={{
                  fontSize: mobile ? '17px' : '18px',
                  fontWeight: 600,
                  color: 'var(--text-primary)'
                }}>{title}</h2>
                <button
                  onClick={onClose}
                  style={{
                    padding: '8px',
                    borderRadius: '10px',
                    background: 'var(--bg-surface)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  <X style={{ width: '18px', height: '18px', color: 'var(--text-muted)' }} />
                </button>
              </div>
            )}
            
            <div style={{
              padding: mobile ? '16px 16px 24px' : '20px',
              flex: 1,
              overflow: 'auto',
              WebkitOverflowScrolling: 'touch',
              maxHeight: mobile ? 'none' : '70vh',
            }}>
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

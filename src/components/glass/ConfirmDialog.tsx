import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'
import { GlassButton } from './GlassButton'

interface ConfirmDialogProps {
  isOpen: boolean
  title?: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning'
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  isOpen,
  title = '确认操作',
  message,
  confirmText = '确认',
  cancelText = '取消',
  variant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768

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
            zIndex: 60,
            display: 'flex',
            alignItems: mobile ? 'flex-end' : 'center',
            justifyContent: 'center',
            padding: mobile ? '0 0 calc(68px + env(safe-area-inset-bottom, 0px))' : '16px',
          }}
          onClick={onCancel}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(8px)',
            }}
          />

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
              maxWidth: mobile ? '100%' : '380px',
              background: 'var(--card-bg)',
              backdropFilter: 'blur(20px)',
              borderRadius: mobile ? '20px 20px 0 0' : '20px',
              border: mobile ? 'none' : '1px solid var(--border-subtle)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-lg)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '24px', textAlign: 'center' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '16px',
                  background:
                    variant === 'danger'
                      ? 'rgba(239, 68, 68, 0.1)'
                      : 'rgba(245, 158, 11, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                }}
              >
                <AlertTriangle
                  style={{
                    width: '28px',
                    height: '28px',
                    color: variant === 'danger' ? '#ef4444' : '#f59e0b',
                  }}
                />
              </div>

              <h3
                style={{
                  fontSize: '17px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  marginBottom: '8px',
                }}
              >
                {title}
              </h3>

              <p
                style={{
                  fontSize: '14px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                  marginBottom: '24px',
                }}
              >
                {message}
              </p>

              <div style={{ display: 'flex', gap: '12px' }}>
                <GlassButton
                  variant="secondary"
                  onClick={onCancel}
                  style={{ flex: 1 }}
                >
                  {cancelText}
                </GlassButton>
                <GlassButton
                  variant="danger"
                  onClick={onConfirm}
                  style={{ flex: 1 }}
                >
                  {confirmText}
                </GlassButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

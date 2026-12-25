import { useState } from 'react'
import { motion } from 'framer-motion'
import { Lock, Eye, EyeOff, Key, AlertCircle, Check } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

interface ChangePasswordModalProps {
  isOpen: boolean
  onClose: () => void
  isForced?: boolean
}

export function ChangePasswordModal({ isOpen, onClose, isForced = false }: ChangePasswordModalProps) {
  const { changePassword } = useAuthStore()
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    if (newPassword.length < 6) {
      setError('新密码至少需要 6 个字符')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('两次输入的密码不一致')
      return
    }

    if (newPassword === 'admin123') {
      setError('不能使用默认密码')
      return
    }

    setIsLoading(true)

    const success_ = await changePassword(oldPassword, newPassword)
    if (success_) {
      setSuccess(true)
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setTimeout(() => {
        onClose()
      }, 1500)
    } else {
      setError('原密码错误')
    }
    setIsLoading(false)
  }

  if (!isOpen) return null

  const mobile = typeof window !== 'undefined' && window.innerWidth < 768

  return (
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
        padding: mobile ? '0 0 calc(68px + env(safe-area-inset-bottom, 0px))' : '16px'
      }}
      onClick={isForced ? undefined : onClose}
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
          maxWidth: mobile ? '100%' : '400px',
          maxHeight: mobile ? 'calc(100dvh - 68px - env(safe-area-inset-bottom, 0px))' : '90vh',
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          background: 'var(--card-bg)',
          backdropFilter: 'blur(20px)',
          borderRadius: mobile ? '20px 20px 0 0' : '20px',
          border: mobile ? 'none' : '1px solid var(--border-subtle)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{
          padding: '24px',
          borderBottom: '1px solid var(--border-subtle)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.15) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Key style={{ width: '20px', height: '20px', color: 'var(--accent)' }} />
            </div>
            <div>
              <h2 style={{
                fontSize: '18px',
                fontWeight: 600,
                color: 'var(--text-primary)',
                margin: 0
              }}>修改密码</h2>
              {isForced && (
                <p style={{
                  fontSize: '12px',
                  color: '#f59e0b',
                  margin: 0,
                  marginTop: '2px'
                }}>首次登录需要修改密码</p>
              )}
            </div>
          </div>
        </div>
        
        <div style={{ padding: '24px' }}>
          {isForced && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px',
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: '10px',
              marginBottom: '16px'
            }}>
              <AlertCircle style={{ width: '18px', height: '18px', color: '#f59e0b', flexShrink: 0 }} />
              <span style={{ fontSize: '13px', color: '#f59e0b' }}>为了账户安全，请修改默认密码</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  padding: '12px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '10px',
                  color: '#ef4444',
                  fontSize: '14px',
                  marginBottom: '16px'
                }}
              >
                {error}
              </motion.div>
            )}

            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '10px',
                  color: '#10b981',
                  fontSize: '14px',
                  marginBottom: '16px'
                }}
              >
                <Check style={{ width: '18px', height: '18px' }} />
                密码修改成功！
              </motion.div>
            )}

            <div style={{ marginBottom: '14px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                marginBottom: '6px'
              }}>原密码</label>
              <div style={{ position: 'relative' }}>
                <Lock style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '16px',
                  height: '16px',
                  color: 'var(--text-muted)'
                }} />
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="输入原密码"
                  style={{
                    width: '100%',
                    padding: '12px 40px 12px 40px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                  required
                />
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                marginBottom: '6px'
              }}>新密码</label>
              <div style={{ position: 'relative' }}>
                <Lock style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '16px',
                  height: '16px',
                  color: 'var(--text-muted)'
                }} />
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="输入新密码（至少6位）"
                  style={{
                    width: '100%',
                    padding: '12px 40px 12px 40px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                  required
                />
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                marginBottom: '6px'
              }}>确认新密码</label>
              <div style={{ position: 'relative' }}>
                <Lock style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '16px',
                  height: '16px',
                  color: 'var(--text-muted)'
                }} />
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="再次输入新密码"
                  style={{
                    width: '100%',
                    padding: '12px 40px 12px 40px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                  required
                />
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                {showPasswords ? <EyeOff style={{ width: '16px', height: '16px' }} /> : <Eye style={{ width: '16px', height: '16px' }} />}
                {showPasswords ? '隐藏密码' : '显示密码'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              {!isForced && (
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    flex: 1,
                    padding: '12px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '10px',
                    color: 'var(--text-secondary)',
                    fontSize: '14px',
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  取消
                </button>
              )}
              <button
                type="submit"
                disabled={isLoading || success}
                style={{
                  flex: isForced ? 1 : undefined,
                  width: isForced ? '100%' : undefined,
                  padding: '12px',
                  background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)',
                  border: 'none',
                  borderRadius: '10px',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: isLoading || success ? 'not-allowed' : 'pointer',
                  opacity: isLoading || success ? 0.7 : 1
                }}
              >
                {isLoading ? '处理中...' : success ? '已修改' : '确认修改'}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </motion.div>
  )
}

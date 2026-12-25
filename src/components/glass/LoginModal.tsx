import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Lock, User, Eye, EyeOff, LogIn, ShieldCheck, RefreshCw } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import { useTranslation } from '../../i18n/useTranslation'
import { API_BASE } from '../../services/api'

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
}

export function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const { t } = useTranslation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // 验证码 & 锁定状态
  const [captchaRequired, setCaptchaRequired] = useState(false)
  const [captchaId, setCaptchaId] = useState('')
  const [captchaQuestion, setCaptchaQuestion] = useState('')
  const [captchaAnswer, setCaptchaAnswer] = useState('')
  const [locked, setLocked] = useState(false)
  const [showResetCmd, setShowResetCmd] = useState(false)
  const [lockRemaining, setLockRemaining] = useState(0)
  const [failedCount, setFailedCount] = useState(0)

  // 获取验证码
  const fetchCaptcha = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/captcha`)
      if (res.ok) {
        const data = await res.json()
        setCaptchaId(data.id)
        setCaptchaQuestion(data.question)
        setCaptchaAnswer('')
      }
    } catch { /* ignore */ }
  }, [])

  // 查询登录状态
  const fetchLoginState = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/login-state`)
      if (res.ok) {
        const data = await res.json()
        setCaptchaRequired(data.captchaRequired)
        setLocked(data.locked)
        setLockRemaining(data.lockRemaining)
        setFailedCount(data.failedCount)
        if (data.captchaRequired) fetchCaptcha()
      }
    } catch { /* ignore */ }
  }, [fetchCaptcha])

  // 锁定倒计时
  useEffect(() => {
    if (!locked || lockRemaining <= 0) return
    const timer = setInterval(() => {
      setLockRemaining(prev => {
        if (prev <= 1) {
          setLocked(false)
          setCaptchaRequired(false)
          setFailedCount(0)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [locked, lockRemaining])

  // 打开弹窗时检查状态
  useEffect(() => {
    if (isOpen) fetchLoginState()
  }, [isOpen, fetchLoginState])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (locked) return
    setError('')
    setIsLoading(true)

    try {
      const body: Record<string, string> = { username, password }
      if (captchaRequired) {
        body.captchaId = captchaId
        body.captchaAnswer = captchaAnswer
      }

      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      })

      const data = await response.json()

      if (!response.ok) {
        // 处理锁定
        if (data.locked) {
          setLocked(true)
          setLockRemaining(data.lockRemaining || 900)
          setError(data.error)
          setIsLoading(false)
          return
        }
        // 处理验证码要求
        if (data.captchaRequired) {
          setCaptchaRequired(true)
          fetchCaptcha()
        }
        setError(data.error || t('auth.loginError'))
        setFailedCount(data.failedCount || failedCount + 1)
        setIsLoading(false)
        return
      }

      // 登录成功 — 直接设置 store 状态（不再二次调用 API）
      useAuthStore.setState({
        token: data.token,
        username: data.username,
        isAuthenticated: true,
        isFirstLogin: data.isFirstLogin || false,
      })
      onClose()
      setUsername('')
      setPassword('')
      setCaptchaAnswer('')
      setCaptchaRequired(false)
      setFailedCount(0)
    } catch {
      setError('网络错误，请重试')
    }
    setIsLoading(false)
  }

  if (!isOpen) return null

  const mobile = typeof window !== 'undefined' && window.innerWidth < 768

  const formatLockTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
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
        padding: mobile ? '0 0 calc(68px + env(safe-area-inset-bottom, 0px))' : '16px'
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
          maxWidth: mobile ? '100%' : '380px',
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

        <div style={{
          padding: mobile ? '8px 24px 16px' : '24px',
          borderBottom: '1px solid var(--border-subtle)'
        }}>
          <h2 style={{
            fontSize: mobile ? '17px' : '20px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            margin: 0
          }}>{t('auth.login')}</h2>
        </div>
        
        <div style={{ padding: '24px' }}>
          <form onSubmit={handleSubmit}>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  padding: '12px',
                  background: locked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.1)',
                  border: `1px solid ${locked ? 'rgba(239, 68, 68, 0.4)' : 'rgba(239, 68, 68, 0.3)'}`,
                  borderRadius: '10px',
                  color: '#ef4444',
                  fontSize: '14px',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                {locked && <Lock style={{ width: '16px', height: '16px', flexShrink: 0 }} />}
                <span>{locked ? `${error} (${formatLockTime(lockRemaining)})` : error}</span>
              </motion.div>
            )}

            {locked && (
              <div style={{
                padding: '16px',
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: '12px',
                marginBottom: '16px',
                textAlign: 'center',
              }}>
                <Lock style={{ width: '32px', height: '32px', color: '#ef4444', marginBottom: '8px' }} />
                <div style={{ fontSize: '15px', fontWeight: 600, color: '#ef4444', marginBottom: '4px' }}>
                  账户已锁定
                </div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#ef4444', fontVariantNumeric: 'tabular-nums' }}>
                  {formatLockTime(lockRemaining)}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  锁定结束后可重新尝试
                </div>
              </div>
            )}

            <div style={{ marginBottom: '16px' }}>
              <div style={{ position: 'relative' }}>
                <User style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '18px',
                  height: '18px',
                  color: 'var(--text-muted)'
                }} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t('auth.username')}
                  disabled={locked}
                  style={{
                    width: '100%',
                    padding: '14px 14px 14px 44px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s',
                    opacity: locked ? 0.5 : 1,
                  }}
                  required
                />
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ position: 'relative' }}>
                <Lock style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '18px',
                  height: '18px',
                  color: 'var(--text-muted)'
                }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.password')}
                  disabled={locked}
                  style={{
                    width: '100%',
                    padding: '14px 44px 14px 44px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s',
                    opacity: locked ? 0.5 : 1,
                  }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={locked}
                  style={{
                    position: 'absolute',
                    right: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: locked ? 'not-allowed' : 'pointer',
                    color: 'var(--text-muted)'
                  }}
                >
                  {showPassword ? <EyeOff style={{ width: '18px', height: '18px' }} /> : <Eye style={{ width: '18px', height: '18px' }} />}
                </button>
              </div>
            </div>

            {/* 安全提示：即将触发验证码或锁定 */}
            {!locked && failedCount > 0 && failedCount < 3 && (
              <div style={{
                padding: '10px 14px',
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.25)',
                borderRadius: '10px',
                color: '#f59e0b',
                fontSize: '13px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                <ShieldCheck style={{ width: '15px', height: '15px', flexShrink: 0 }} />
                <span>再输错 {3 - failedCount} 次将需要验证码，{6 - failedCount} 次后锁定15分钟</span>
              </div>
            )}

            {!locked && captchaRequired && (
              <div style={{
                padding: '10px 14px',
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.25)',
                borderRadius: '10px',
                color: '#f59e0b',
                fontSize: '13px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                <ShieldCheck style={{ width: '15px', height: '15px', flexShrink: 0 }} />
                <span>再输错 {6 - failedCount} 次将锁定账号15分钟</span>
              </div>
            )}

            {/* 验证码区域 */}
            {captchaRequired && !locked && (
              <div style={{ marginBottom: '20px' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 14px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '12px',
                }}>
                  <ShieldCheck style={{ width: '18px', height: '18px', color: 'var(--accent)', flexShrink: 0 }} />
                  <span style={{
                    fontSize: '16px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    letterSpacing: '1px',
                  }}>
                    {captchaQuestion}
                  </span>
                  <button
                    type="button"
                    onClick={fetchCaptcha}
                    style={{
                      marginLeft: 'auto',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    title="换一题"
                  >
                    <RefreshCw style={{ width: '14px', height: '14px' }} />
                  </button>
                </div>
                <input
                  type="text"
                  value={captchaAnswer}
                  onChange={(e) => setCaptchaAnswer(e.target.value)}
                  placeholder="请输入计算结果"
                  autoComplete="off"
                  inputMode="numeric"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    marginTop: '8px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s',
                  }}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || locked}
              style={{
                width: '100%',
                padding: '14px',
                background: locked
                  ? 'var(--bg-surface)'
                  : 'linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)',
                border: 'none',
                borderRadius: '12px',
                color: locked ? 'var(--text-muted)' : 'white',
                fontSize: '14px',
                fontWeight: 500,
                cursor: isLoading || locked ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.7 : 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              {isLoading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <svg style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} viewBox="0 0 24 24">
                    <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {t('actions.loading')}
                </span>
              ) : locked ? (
                `已锁定 ${formatLockTime(lockRemaining)}`
              ) : (
                <>
                  <LogIn style={{ width: '16px', height: '16px' }} />
                  {t('auth.login')}
                </>
              )}
            </button>

            <div style={{
              textAlign: 'center',
              marginTop: '20px',
              marginBottom: 0,
            }}>
              <p style={{
                fontSize: '13px',
                color: 'var(--text-muted)',
                margin: 0,
              }}>
                {t('auth.contactAdmin')}
              </p>
              <button
                type="button"
                onClick={() => setShowResetCmd(v => !v)}
                style={{
                  marginTop: '10px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--accent)',
                  fontSize: '15px',
                  fontWeight: 500,
                  padding: 0,
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                忘记密码？
              </button>
              {showResetCmd && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{ marginTop: '10px' }}
                >
                  <p style={{
                    fontSize: '13px',
                    color: 'var(--text-muted)',
                    margin: '0 0 8px 0',
                  }}>
                    在 NAS 终端执行以下命令重置密码：
                  </p>
                  <code style={{
                    display: 'block',
                    padding: '10px 14px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontFamily: 'monospace',
                    color: 'var(--accent)',
                    wordBreak: 'break-all',
                    lineHeight: 1.5,
                  }}>docker exec -it bestnav node /app/server/reset-password.js</code>
                </motion.div>
              )}
            </div>
          </form>
        </div>
      </motion.div>

    </motion.div>
  )
}

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { GlassModal } from './GlassModal'
import { GlassButton } from './GlassButton'
import { createShare } from '../../services/api'
import { useNavigationStore } from '../../stores/navigationStore'

interface ShareModalProps {
  isOpen: boolean
  onClose: () => void
}

export function ShareModal({ isOpen, onClose }: ShareModalProps) {
  const { categories, items } = useNavigationStore()
  const [shareUrl, setShareUrl] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  const handleCreateShare = async () => {
    setIsCreating(true)
    setError('')
    try {
      const result = await createShare({
        categories: categories.map(({ id, name, icon, order }) => ({ id, name, icon, order })),
        items: items.map(({ id, name, description, intranetUrl, publicUrl, iconType, iconPreset, iconCustom, iconEmoji, fontColor, category, order, showWhenLoggedOut }) => ({
          id, name, description, intranetUrl, publicUrl, iconType, iconPreset, iconCustom, iconEmoji, fontColor, category, order, showWhenLoggedOut,
        })),
      })
      const baseUrl = window.location.origin + window.location.pathname
      setShareUrl(`${baseUrl}#share=${result.shareId}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建分享失败')
    } finally {
      setIsCreating(false)
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // fallback
      const textarea = document.createElement('textarea')
      textarea.value = shareUrl
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleClose = () => {
    setShareUrl('')
    setError('')
    setCopied(false)
    onClose()
  }

  return (
    <GlassModal isOpen={isOpen} onClose={handleClose} title="分享导航配置" size="sm">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {!shareUrl ? (
          <>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              将当前导航配置（分类和应用）生成分享链接，他人打开后可导入到自己的 BestNav 中。
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '10px 12px', background: 'var(--bg-surface)', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
              分享链接 24 小时内有效，不含密码和敏感信息
            </div>
            {error && (
              <div style={{ fontSize: '12px', color: '#ef4444' }}>{error}</div>
            )}
            <GlassButton onClick={handleCreateShare} disabled={isCreating}>
              {isCreating ? '生成中...' : '生成分享链接'}
            </GlassButton>
          </>
        ) : (
          <>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              分享链接已生成，复制后发送给他人即可：
            </div>
            <div style={{
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
              padding: '10px 12px',
              background: 'var(--bg-surface)',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
            }}>
              <input
                type="text"
                value={shareUrl}
                readOnly
                style={{
                  flex: 1,
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  outline: 'none',
                  minWidth: 0,
                }}
              />
              <button
                onClick={handleCopy}
                style={{
                  background: copied ? 'var(--accent)' : 'var(--bg-muted)',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '6px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  transition: 'all 0.15s',
                }}
              >
                {copied ? (
                  <Check style={{ width: '14px', height: '14px', color: '#fff' }} />
                ) : (
                  <Copy style={{ width: '14px', height: '14px', color: 'var(--text-muted)' }} />
                )}
              </button>
            </div>
            <GlassButton variant="secondary" onClick={handleClose}>关闭</GlassButton>
          </>
        )}
      </div>
    </GlassModal>
  )
}

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import * as LucideIcons from 'lucide-react'
import { Globe, Pencil, Trash2, Copy } from 'lucide-react'
import type { NavigationItem, Category } from '../../types'
import { useNavigationStore } from '../../stores/navigationStore'
import { showContextMenu } from '../layout/ContextMenu'
import { GlassModal } from '../glass/GlassModal'
import { GlassButton } from '../glass/GlassButton'
import { IconSelector } from '../glass/IconSelector'
import { showToast } from '../glass/Toast'

/** 随机图标：渐变背景 + 首字母，与系统风格一致 */
function FallbackIcon({ name, color }: { name: string; color: string }) {
  const initial = name.charAt(0).toUpperCase()
  return (
    <div style={{
      width: '20px',
      height: '20px',
      borderRadius: '5px',
      background: color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      fontSize: '11px',
      fontWeight: 700,
      lineHeight: 1,
    }}>
      {initial}
    </div>
  )
}

/** 自动图标组件：依次尝试多个 favicon 源，全部失败则显示首字母图标 */
function AutoIcon({ iconSources, name, color }: { iconSources: string[]; name: string; color: string }) {
  const [failed, setFailed] = useState(false)
  const [sourceIndex, setSourceIndex] = useState(0)

  if (failed) {
    return <FallbackIcon name={name} color={color} />
  }

  return (
    <img
      src={iconSources[sourceIndex]}
      alt={name}
      style={{ width: '32px', height: '32px', borderRadius: '7px' }}
      onError={() => {
        if (sourceIndex < iconSources.length - 1) {
          setSourceIndex(sourceIndex + 1)
        } else {
          setFailed(true)
        }
      }}
    />
  )
}

interface NavCardProps {
  item: NavigationItem
  isLoggedIn: boolean
  onEdit: () => void
  onDelete: () => void
}

function getIconComponent(iconName?: string) {
  if (!iconName) return Globe
  const componentName = iconName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return (LucideIcons as unknown as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[componentName] || Globe
}

function getIconDisplay(item: NavigationItem, appColor: string) {
  switch (item.iconType) {
  case 'preset':
    const IconComponent = getIconComponent(item.iconPreset)
    return <IconComponent style={{ width: '20px', height: '20px', color: 'white' }} />
  case 'custom':
    return item.iconCustom ? (
      <img src={item.iconCustom} alt={item.name} style={{ width: '32px', height: '32px', borderRadius: '7px', objectFit: 'cover' }} />
    ) : <FallbackIcon name={item.name} color={appColor} />
  case 'emoji':
    return <span style={{ fontSize: '20px' }}>{item.iconEmoji || '🌐'}</span>
  case 'auto':
    const url = item.intranetUrl || item.publicUrl
    if (url) {
      try {
        const domain = new URL(url).hostname
        const iconSources = [
          `https://icons.duckduckgo.com/ip3/${domain}.ico`,
          `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
          `https://favicon.im/${domain}?larger=true`,
          `https://icon.horse/icon/${domain}`,
          `https://api.iowen.cn/favicon/${domain}.png`,
        ]
        return <AutoIcon iconSources={iconSources} name={item.name} color={appColor} />
      } catch { }
    }
    return <FallbackIcon name={item.name} color={appColor} />
  default:
    return <FallbackIcon name={item.name} color={appColor} />
  }
}

const APP_COLORS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
  'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
  'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #6a11cb 0%, #2575fc 100%)',
]

function getAppColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return APP_COLORS[Math.abs(hash) % APP_COLORS.length]
}

export function NavCard({ item, isLoggedIn, onEdit, onDelete }: NavCardProps) {
  const { networkMode, recordClick } = useNavigationStore()
  const [isHovered, setIsHovered] = useState(false)
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const displayUrl = networkMode === 'intranet'
    ? (item.intranetUrl || item.publicUrl || '')
    : (item.publicUrl || item.intranetUrl || '')

  const appColor = getAppColor(item.name)

  const handleContextMenu = (e: React.MouseEvent) => {
    if (!isLoggedIn) return
    e.stopPropagation()

    const copyToClipboard = async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text)
        showToast(`已复制${label}`)
      } catch {
        // fallback
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
        showToast(`已复制${label}`)
      }
    }

    const menuItems = []

    // 复制地址选项
    if (item.intranetUrl) {
      menuItems.push({
        label: '复制内网地址',
        icon: <Copy style={{ width: '14px', height: '14px' }} />,
        onClick: () => copyToClipboard(item.intranetUrl!, '内网地址'),
      })
    }
    if (item.publicUrl) {
      menuItems.push({
        label: '复制公网地址',
        icon: <Copy style={{ width: '14px', height: '14px' }} />,
        onClick: () => copyToClipboard(item.publicUrl!, '公网地址'),
      })
    }

    // 编辑和删除
    menuItems.push({
      label: '编辑',
      icon: <Pencil style={{ width: '14px', height: '14px' }} />,
      onClick: onEdit,
    })
    menuItems.push({
      label: '删除',
      icon: <Trash2 style={{ width: '14px', height: '14px' }} />,
      onClick: onDelete,
      danger: true,
      divider: true,
    })

    showContextMenu(e, menuItems)
  }

  // 移动端长按触发右键菜单
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isLoggedIn) return
    longPressTimerRef.current = setTimeout(() => {
      const touch = e.touches[0]
      const syntheticEvent = new MouseEvent('contextmenu', {
        clientX: touch.clientX,
        clientY: touch.clientY,
        bubbles: true,
      })
      handleContextMenu(syntheticEvent as unknown as React.MouseEvent)
    }, 500)
  }

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  const handleTouchMove = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  return (
    <motion.div
      style={{ position: 'relative', width: '100%' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onContextMenu={handleContextMenu}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchMove}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.05, y: -4 }}
      whileTap={{ scale: 0.95 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      data-nav-card
    >
      <a
        href={displayUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={item.name}
        onClick={() => recordClick(item.id)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '10px 4px',
          minHeight: '80px',
          textAlign: 'center',
          textDecoration: 'none',
          color: 'inherit',
          cursor: 'pointer',
          gap: '6px',
          position: 'relative',
          background: 'transparent',
          border: 'none',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '9px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: appColor,
          boxShadow: isHovered
            ? '0 8px 24px rgba(0, 0, 0, 0.2)'
            : '0 4px 12px rgba(0, 0, 0, 0.15)',
          transition: 'all 0.2s ease',
          transform: isHovered ? 'scale(1.08)' : 'scale(1)'
        }}>
          {getIconDisplay(item, appColor)}
        </div>

        <span style={{
          fontSize: '11px',
          fontWeight: 500,
          color: item.fontColor || 'var(--text-primary)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          width: '100%',
          lineHeight: 1.3,
          letterSpacing: '0.01em',
          maxWidth: '68px',
          textAlign: 'center',
        }}>
          {item.name}
        </span>

      </a>
    </motion.div>
  )
}

interface NavCardEditorProps {
  item?: NavigationItem
  isOpen: boolean
  onClose: () => void
  onSave: (data: Omit<NavigationItem, 'id' | 'createdAt' | 'updatedAt' | 'clickCount' | 'lastClickedAt'>) => void
  categories: Category[]
}

export function NavCardEditor({ item, isOpen, onClose, onSave, categories }: NavCardEditorProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    intranetUrl: '',
    publicUrl: '',
    category: categories[0]?.id || '',
    iconType: 'preset' as NavigationItem['iconType'],
    iconPreset: 'globe',
    iconCustom: '',
    iconEmoji: '',
    fontColor: '',
    showWhenLoggedOut: false,
    order: 0
  })

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        description: item.description || '',
        intranetUrl: item.intranetUrl || '',
        publicUrl: item.publicUrl || '',
        category: item.category,
        iconType: item.iconType,
        iconPreset: item.iconPreset || 'globe',
        iconCustom: item.iconCustom || '',
        iconEmoji: item.iconEmoji || '',
        fontColor: item.fontColor || '',
        showWhenLoggedOut: item.showWhenLoggedOut,
        order: item.order
      })
    } else {
      setFormData({
        name: '',
        description: '',
        intranetUrl: '',
        publicUrl: '',
        category: categories[0]?.id || '',
        iconType: 'preset',
        iconPreset: 'globe',
        iconCustom: '',
        iconEmoji: '',
        fontColor: '',
        showWhenLoggedOut: false,
        order: 0
      })
    }
  }, [item, categories])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
    onClose()
  }

  const handleIconChange = (type: NavigationItem['iconType'], value?: string) => {
    setFormData(prev => ({
      ...prev,
      iconType: type,
      ...(type === 'preset' && { iconPreset: value }),
      ...(type === 'custom' && { iconCustom: value }),
      ...(type === 'emoji' && { iconEmoji: value })
    }))
  }

  return (
    <GlassModal isOpen={isOpen} onClose={onClose} title={item ? '编辑应用' : '添加应用'} size="lg">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>名称 *</label>
            <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="input" placeholder="应用名称" required />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>分组</label>
            <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="input">
              {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>字体颜色</label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="color"
                value={formData.fontColor || '#ffffff'}
                onChange={(e) => setFormData({ ...formData, fontColor: e.target.value })}
                style={{ width: '36px', height: '36px', borderRadius: '8px', border: '1px solid var(--border-subtle)', cursor: 'pointer', padding: '2px', flexShrink: 0 }}
              />
              <input
                type="text"
                value={formData.fontColor}
                onChange={(e) => setFormData({ ...formData, fontColor: e.target.value })}
                className="input"
                placeholder="默认（跟随主题）"
                style={{ flex: 1 }}
              />
              {formData.fontColor && (
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, fontColor: '' })}
                  style={{ fontSize: '12px', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  重置
                </button>
              )}
            </div>
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>描述</label>
          <input type="text" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="input" placeholder="简短描述（可选）" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>内网地址</label>
            <input type="text" value={formData.intranetUrl} onChange={(e) => setFormData({ ...formData, intranetUrl: e.target.value })} className="input" placeholder="http://192.168.x.x:port" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>公网地址</label>
            <input type="text" value={formData.publicUrl} onChange={(e) => setFormData({ ...formData, publicUrl: e.target.value })} className="input" placeholder="https://example.com" />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>图标</label>
          <IconSelector value={formData.iconType} presetIcon={formData.iconPreset} customIcon={formData.iconCustom} emojiIcon={formData.iconEmoji} url={formData.intranetUrl || formData.publicUrl} onChange={handleIconChange} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px', background: 'var(--bg-surface)', borderRadius: '14px', border: '1px solid var(--border-subtle)' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>未登录时可见</span>
          <button type="button" onClick={() => setFormData({ ...formData, showWhenLoggedOut: !formData.showWhenLoggedOut })} className={`toggle ${formData.showWhenLoggedOut ? 'active' : ''}`} />
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
          <GlassButton type="button" variant="secondary" onClick={onClose} style={{ flex: 1 }}>取消</GlassButton>
          <GlassButton type="submit" style={{ flex: 1 }}>保存</GlassButton>
        </div>
      </form>
    </GlassModal>
  )
}

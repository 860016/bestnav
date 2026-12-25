import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import * as LucideIcons from 'lucide-react'
import { Search, Upload, Globe, Smile, Star, Server } from 'lucide-react'
import type { NavigationItem } from '../../types'
import { NAS_APP_ICONS, NAS_ICON_CATEGORIES } from '../../data/nasIcons'

interface IconSelectorProps {
  value: NavigationItem['iconType']
  presetIcon?: string
  customIcon?: string
  emojiIcon?: string
  url?: string
  onChange: (type: NavigationItem['iconType'], value?: string) => void
}

const POPULAR_ICONS = [
  'globe', 'home', 'star', 'heart', 'settings', 'server', 'database',
  'folder', 'file', 'download', 'upload', 'cloud', 'wifi', 'shield',
  'lock', 'key', 'user', 'users', 'mail', 'camera', 'image',
  'video', 'music', 'film', 'tv', 'radio', 'headphones',
  'book', 'bookmark', 'calendar', 'clock', 'map', 'compass',
  'search', 'terminal', 'code', 'cpu', 'hard-drive', 'monitor',
  'smartphone', 'sun', 'moon', 'zap', 'activity', 'gauge'
]

const EMOJI_LIST = ['🏠', '🏢', '📁', '📂', '📄', '📝', '🎬', '🎵', '🎮', '💻', '🖥️', '📱', '🌐', '🔒', '🔑', '⚙️', '🛠️', '📊', '📈', '📉', '💾', '💿', '📀', '🔌', '⚡', '🔋', '📡', '📶', '🔔', '📢', '📧', '📨', '💬', '💭', '👤', '👥', '🎯', '⭐', '❤️', '💡', '🎨', '📷', '🎥', '📺', '📻', '🎧', '🎤', '🎹', '🎸']

export function IconSelector({ value, presetIcon, customIcon, emojiIcon, url, onChange }: IconSelectorProps) {
  const [activeTab, setActiveTab] = useState<'auto' | 'preset' | 'custom' | 'emoji' | 'nas'>(value)
  const [searchQuery, setSearchQuery] = useState('')
  const [nasCategory, setNasCategory] = useState<string>('全部')

  const filteredIcons = POPULAR_ICONS.filter(icon => 
    icon.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredNasIcons = NAS_APP_ICONS.filter(icon => {
    const matchCategory = nasCategory === '全部' || icon.category === nasCategory
    const matchSearch = !searchQuery || icon.name.toLowerCase().includes(searchQuery.toLowerCase())
    return matchCategory && matchSearch
  })

  const getAutoIconUrl = () => {
    if (!url) return null
    try {
      const domain = new URL(url).hostname
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
    } catch {
      return null
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 500 * 1024) {
        alert('图片大小不能超过500KB')
        return
      }
      const reader = new FileReader()
      reader.onload = (event) => {
        const base64 = event.target?.result as string
        onChange('custom', base64)
      }
      reader.readAsDataURL(file)
    }
  }

  const renderIconPreview = () => {
    switch (value) {
    case 'auto':
      const autoUrl = getAutoIconUrl()
      return autoUrl ? (
        <img src={autoUrl} alt="icon" style={{ width: '48px', height: '48px', borderRadius: '10px' }} />
      ) : (
        <Globe style={{ width: '48px', height: '48px', color: 'var(--text-muted)' }} />
      )
    case 'preset':
      const componentName = (presetIcon || 'globe').split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
      const IconComponent = (LucideIcons as unknown as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[componentName] || Globe
      return <IconComponent style={{ width: '48px', height: '48px', color: 'var(--accent)' }} />
    case 'custom':
      return customIcon ? (
        <img src={customIcon} alt="icon" style={{ width: '48px', height: '48px', borderRadius: '10px', objectFit: 'cover' }} />
      ) : (
        <Upload style={{ width: '48px', height: '48px', color: 'var(--text-muted)' }} />
      )
    case 'emoji':
      return <span style={{ fontSize: '36px' }}>{emojiIcon || '😀'}</span>
    default:
      return <Globe style={{ width: '48px', height: '48px', color: 'var(--text-muted)' }} />
    }
  }

  const tabs = [
    { id: 'auto', label: '自动', icon: Globe },
    { id: 'preset', label: '预设', icon: Star },
    { id: 'nas', label: 'NAS', icon: Server },
    { id: 'custom', label: '上传', icon: Upload },
    { id: 'emoji', label: 'Emoji', icon: Smile }
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '14px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {renderIconPreview()}
        </div>
        
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {tabs.map((tab) => {
            const TabIcon = tab.icon
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as typeof activeTab)
                  onChange(tab.id as NavigationItem['iconType'])
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  background: activeTab === tab.id 
                    ? 'rgba(16, 185, 129, 0.15)' 
                    : 'var(--bg-surface)',
                  color: activeTab === tab.id 
                    ? 'var(--accent)' 
                    : 'var(--text-secondary)',
                  borderStyle: 'solid',
                  borderWidth: '1px',
                  borderColor: activeTab === tab.id 
                    ? 'rgba(16, 185, 129, 0.3)' 
                    : 'var(--border-subtle)'
                }}
              >
                <TabIcon style={{ width: '16px', height: '16px' }} />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'preset' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div style={{ position: 'relative' }}>
              <Search style={{ 
                position: 'absolute', 
                left: '12px', 
                top: '50%', 
                transform: 'translateY(-50%)', 
                width: '16px', 
                height: '16px', 
                color: 'var(--text-muted)' 
              }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索图标..."
                className="input"
                style={{ paddingLeft: '40px', width: '100%' }}
              />
            </div>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(8, 1fr)', 
              gap: '8px', 
              maxHeight: '192px', 
              overflow: 'auto',
              padding: '4px'
            }}>
              {filteredIcons.map((iconName) => {
                const componentName = iconName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
                const IconComponent = (LucideIcons as unknown as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[componentName] || Globe
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => onChange('preset', iconName)}
                    style={{
                      padding: '8px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: presetIcon === iconName 
                        ? 'rgba(16, 185, 129, 0.15)' 
                        : 'transparent',
                      outline: presetIcon === iconName 
                        ? '1px solid rgba(16, 185, 129, 0.3)' 
                        : 'none'
                    }}
                    title={iconName}
                  >
                    <IconComponent style={{ width: '20px', height: '20px', color: 'var(--text-secondary)' }} />
                  </button>
                )
              })}
            </div>
          </motion.div>
        )}

        {activeTab === 'custom' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <label style={{ display: 'block' }}>
              <div style={{
                border: '2px dashed var(--border-default)',
                borderRadius: '14px',
                padding: '24px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}>
                <Upload style={{ width: '32px', height: '32px', color: 'var(--text-muted)', margin: '0 auto 8px' }} />
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>点击上传图片</p>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>支持 JPG、PNG、SVG，最大 500KB</p>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>
            
            {customIcon && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '12px', 
                padding: '12px', 
                background: 'var(--bg-surface)', 
                borderRadius: '10px' 
              }}>
                <img src={customIcon} alt="custom icon" style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} />
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>已上传</span>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'emoji' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(10, 1fr)', 
              gap: '8px', 
              maxHeight: '192px', 
              overflow: 'auto',
              padding: '4px'
            }}
          >
            {EMOJI_LIST.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onChange('emoji', emoji)}
                style={{
                  padding: '8px',
                  fontSize: '20px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  background: emojiIcon === emoji 
                    ? 'rgba(16, 185, 129, 0.15)' 
                    : 'transparent',
                  outline: emojiIcon === emoji 
                    ? '1px solid rgba(16, 185, 129, 0.3)' 
                    : 'none'
                }}
              >
                {emoji}
              </button>
            ))}
          </motion.div>
        )}

        {activeTab === 'nas' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
          >
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {['全部', ...NAS_ICON_CATEGORIES].map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNasCategory(cat)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    border: 'none',
                    cursor: 'pointer',
                    background: nasCategory === cat ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-surface)',
                    color: nasCategory === cat ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative' }}>
              <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索 NAS 应用..."
                className="input"
                style={{ paddingLeft: '40px', width: '100%' }}
              />
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(8, 1fr)',
              gap: '8px',
              maxHeight: '192px',
              overflow: 'auto',
              padding: '4px'
            }}>
              {filteredNasIcons.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onChange('custom', app.icon)}
                  title={app.name}
                  style={{
                    padding: '6px',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: customIcon === app.icon ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
                    outline: customIcon === app.icon ? '1px solid rgba(16, 185, 129, 0.3)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <img src={app.icon} alt={app.name} style={{ width: '24px', height: '24px', borderRadius: '4px' }} />
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'auto' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ 
              fontSize: '14px', 
              color: 'var(--text-secondary)', 
              padding: '16px', 
              background: 'var(--bg-surface)', 
              borderRadius: '10px' 
            }}
          >
            <p>自动从网站获取图标。请先在链接配置中填写网址。</p>
            {url && getAutoIconUrl() && (
              <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img src={getAutoIconUrl()!} alt="favicon" style={{ width: '32px', height: '32px', borderRadius: '6px' }} />
                <span>已获取: {new URL(url).hostname}</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

import { useState, useRef, useCallback } from 'react'
import { motion, Reorder, useDragControls } from 'framer-motion'
import { Settings, LogOut, Download, Upload, Image, Trash2, Share2, Globe } from 'lucide-react'
import { useSettingsStore } from '../../stores/settingsStore'
import { useDataStore } from '../../stores/dataStore'
import { uploadBackground, deleteBackground, listBackgrounds, API_BASE } from '../../services/api'
import type { CardConfig } from '../../types'
import type { BackgroundImageItem } from '../../services/api'
import { CardToggleItem } from './CardToggleItem'
import { ShareModal } from '../glass/ShareModal'
import { useTranslation } from '../../i18n/useTranslation'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  onChangePassword: () => void
  onLogout: () => void
  showLogout: boolean
}

type TabType = 'general' | 'appearance' | 'cards'

/** 从 CSS 渐变字符串中提取颜色值 */
function parseGradientColors(value: string): [string, string] {
  const hexRegex = /#[0-9a-fA-F]{3,8}/g
  const matches = value.match(hexRegex)
  if (matches && matches.length >= 2) return [matches[0], matches[1]]
  if (matches && matches.length === 1) return [matches[0], matches[0]]
  return ['#0f0c29', '#302b63']
}

const PRESET_GRADIENTS = [
  'linear-gradient(135deg, #0f0c29, #302b63, #24243e)',
  'linear-gradient(135deg, #667eea, #764ba2)',
  'linear-gradient(135deg, #f093fb, #f5576c)',
  'linear-gradient(135deg, #4facfe, #00f2fe)',
  'linear-gradient(135deg, #43e97b, #38f9d7)',
  'linear-gradient(135deg, #fa709a, #fee140)',
  'linear-gradient(135deg, #a18cd1, #fbc2eb)',
  'linear-gradient(135deg, #fccb90, #d57eeb)',
  'linear-gradient(135deg, #e0c3fc, #8ec5fc)',
  'linear-gradient(135deg, #f5576c, #ff6a88)',
  'linear-gradient(135deg, #0ba360, #3cba92)',
  'linear-gradient(135deg, #6a11cb, #2575fc)',
]

/** 可拖拽的卡片排序项 — 使用 drag handle 避免滑动时误触 */
function DraggableCardToggle({ card, onToggle }: { card: CardConfig; onToggle: () => void }) {
  const dragControls = useDragControls()
  return (
    <Reorder.Item
      value={card}
      dragListener={false}
      dragControls={dragControls}
      style={{ listStyle: 'none' }}
    >
      <CardToggleItem card={card} onToggle={onToggle} dragControls={dragControls} />
    </Reorder.Item>
  )
}

export function SettingsModal({ isOpen, onClose, onChangePassword, onLogout, showLogout }: SettingsModalProps) {
  const { cardConfig, toggleCardVisibility, reorderCards, background, updateBackground, resetBackground } = useSettingsStore()
  const { getExportData, importData } = useDataStore()
  const { t, locale, setLocale } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabType>('general')
  const [importMessage, setImportMessage] = useState('')
  const [uploadMessage, setUploadMessage] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [backgroundImages, setBackgroundImages] = useState<BackgroundImageItem[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [isShareOpen, setIsShareOpen] = useState(false)

  const loadBackgroundImages = useCallback(async () => {
    try {
      const result = await listBackgrounds()
      // 将相对 URL 转为绝对 URL，确保图片能正确加载
      setBackgroundImages(result.images.map(img => ({
        ...img,
        url: img.url.startsWith('http') ? img.url : `${API_BASE}${img.url}`,
      })))
    } catch {
      // ignore
    }
  }, [])

  if (!isOpen) return null

  const handleExport = () => {
    const data = getExportData()
    const exportPayload = {
      version: 1,
      exportedAt: Date.now(),
      app: 'BestNav',
      data,
    }
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bestnav-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportMessage('')

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)

      if (!parsed.data || typeof parsed.data !== 'object') {
        setImportMessage(t('settings.invalidFormat'))
        return
      }

      importData(parsed.data)
      setImportMessage(t('settings.importSuccess'))
      setTimeout(() => setImportMessage(''), 3000)
    } catch {
      setImportMessage(t('settings.importFailed'))
    }

    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleImageUpload = async (file: File) => {
    if (!file.type.match(/^image\/(jpeg|png|webp|gif)$/)) {
      setUploadMessage(t('settings.imageFormatOnly'))
      setTimeout(() => setUploadMessage(''), 3000)
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadMessage(t('settings.imageTooLarge'))
      setTimeout(() => setUploadMessage(''), 3000)
      return
    }

    setIsUploading(true)
    setUploadMessage('')

    try {
      const result = await uploadBackground(file)
      const absoluteUrl = result.url.startsWith('http') ? result.url : `${API_BASE}${result.url}`
      updateBackground({ type: 'image', value: absoluteUrl })
      setUploadMessage(t('settings.uploadSuccess'))
      await loadBackgroundImages()
      setTimeout(() => setUploadMessage(''), 3000)
    } catch (err) {
      setUploadMessage(err instanceof Error ? err.message : t('settings.uploadFailed'))
      setTimeout(() => setUploadMessage(''), 3000)
    } finally {
      setIsUploading(false)
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  const handleImageSelect = (url: string) => {
    updateBackground({ type: 'image', value: url })
  }

  const handleImageDelete = async (filename: string) => {
    try {
      await deleteBackground(filename)
      await loadBackgroundImages()
      // 如果删除的是当前使用的背景，重置为默认
      const currentUrl = background.value
      if (currentUrl.includes(filename)) {
        resetBackground()
      }
    } catch (err) {
      setUploadMessage(err instanceof Error ? err.message : t('settings.deleteFailed'))
      setTimeout(() => setUploadMessage(''), 3000)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleImageUpload(file)
  }

  const publicCards = cardConfig.filter(c => c.type === 'public').sort((a, b) => a.order - b.order)
  const privateCards = cardConfig.filter(c => c.type === 'private').sort((a, b) => a.order - b.order)

  const handleReorderPublic = (newOrder: CardConfig[]) => {
    reorderCards([...newOrder, ...privateCards])
  }

  const handleReorderPrivate = (newOrder: CardConfig[]) => {
    reorderCards([...publicCards, ...newOrder])
  }

  const tabStyle = (isActive: boolean): React.CSSProperties => ({
    flex: 1,
    padding: '10px 16px',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: 500,
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s',
    background: isActive ? 'var(--accent)' : 'transparent',
    color: isActive ? 'white' : 'var(--text-secondary)'
  })

  const renderAppearanceTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 背景类型选择 */}
      <div>
        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {t('settings.backgroundType')}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {(['gradient', 'solid', 'image'] as const).map((type) => {
            const labels: Record<string, string> = { gradient: t('settings.gradient'), solid: t('settings.solid'), image: t('settings.customImage') }
            return (
              <button
                key={type}
                onClick={() => {
                  if (type === 'image' && !background.value.startsWith('/api/upload')) {
                    updateBackground({ type, value: '' })
                  } else {
                    updateBackground({ type })
                  }
                }}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 500,
                  border: '1px solid',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  background: background.type === type ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-surface)',
                  borderColor: background.type === type ? 'var(--accent)' : 'var(--border-subtle)',
                  color: background.type === type ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {labels[type]}
              </button>
            )
          })}
        </div>
      </div>

      {/* 渐变/纯色设置 */}
      {background.type !== 'image' && (
        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {background.type === 'gradient' ? t('settings.gradientColor') : t('settings.bgColor')}
          </div>
          {background.type === 'solid' ? (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="color"
                value={background.value.startsWith('#') ? background.value : '#1a1a2e'}
                onChange={(e) => updateBackground({ value: e.target.value })}
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  padding: '2px',
                  flexShrink: 0,
                }}
              />
              <input
                type="text"
                value={background.value}
                onChange={(e) => updateBackground({ value: e.target.value })}
                placeholder="#1a1a2e"
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                }}
              />
            </div>
          ) : (
            <>
              {/* 渐变：双颜色选择器 */}
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {(() => {
                  const colors = parseGradientColors(background.value)
                  return (
                    <>
                      <input
                        type="color"
                        value={colors[0] || '#0f0c29'}
                        onChange={(e) => {
                          const c = parseGradientColors(background.value)
                          updateBackground({ value: `linear-gradient(135deg, ${e.target.value}, ${c[1] || '#302b63'})` })
                        }}
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          border: '1px solid var(--border-subtle)',
                          cursor: 'pointer',
                          padding: '2px',
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>→</span>
                      <input
                        type="color"
                        value={colors[1] || '#302b63'}
                        onChange={(e) => {
                          const c = parseGradientColors(background.value)
                          updateBackground({ value: `linear-gradient(135deg, ${c[0] || '#0f0c29'}, ${e.target.value})` })
                        }}
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          border: '1px solid var(--border-subtle)',
                          cursor: 'pointer',
                          padding: '2px',
                          flexShrink: 0,
                        }}
                      />
                      <input
                        type="text"
                        value={background.value}
                        onChange={(e) => updateBackground({ value: e.target.value })}
                        placeholder="linear-gradient(135deg, #0f0c29, #302b63)"
                        style={{
                          flex: 1,
                          padding: '10px 14px',
                          borderRadius: '10px',
                          fontSize: '13px',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                          outline: 'none',
                          minWidth: 0,
                        }}
                      />
                    </>
                  )
                })()}
              </div>
              {/* {t('settings.presetGradients')} */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '6px', marginTop: '8px' }}>
                {PRESET_GRADIENTS.map((g) => (
                  <div
                    key={g}
                    onClick={() => updateBackground({ value: g })}
                    style={{
                      aspectRatio: '1',
                      borderRadius: '8px',
                      background: g,
                      border: background.value === g ? '2px solid var(--accent)' : '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* 图片上传区域 */}
      {background.type === 'image' && (
        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {t('settings.uploadBg')}
          </div>
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => imageInputRef.current?.click()}
            style={{
              padding: '24px 16px',
              borderRadius: '12px',
              border: `2px dashed ${isDragOver ? 'var(--accent)' : 'var(--border-default)'}`,
              background: isDragOver ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-surface)',
              cursor: 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              opacity: isUploading ? 0.6 : 1,
            }}
          >
            <Image style={{ width: '28px', height: '28px', color: 'var(--text-muted)' }} />
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
              {isUploading ? t('settings.uploading') : t('settings.dropImage')}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {t('settings.imageFormatHint')}
            </span>
          </div>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleImageUpload(file)
            }}
            style={{ display: 'none' }}
          />

          {/* 已上传图片列表 */}
          {backgroundImages.length > 0 && (
            <div style={{ marginTop: '12px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {t('settings.uploadedImages')} ({backgroundImages.length})
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                maxHeight: backgroundImages.length >= 9 ? '280px' : 'none',
                overflowY: backgroundImages.length >= 9 ? 'auto' : 'visible',
                paddingRight: backgroundImages.length >= 9 ? '4px' : '0',
              }}>
                {backgroundImages.map((img) => (
                  <div
                    key={img.filename}
                    style={{
                      position: 'relative',
                      aspectRatio: '16/9',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      border: background.value === img.url ? '2px solid var(--accent)' : '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                    onClick={() => handleImageSelect(img.url)}
                  >
                    <img
                      src={img.url}
                      alt={img.filename}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleImageDelete(img.filename)
                      }}
                      style={{
                        position: 'absolute',
                        top: '4px',
                        right: '4px',
                        width: '22px',
                        height: '22px',
                        borderRadius: '6px',
                        background: 'rgba(0,0,0,0.6)',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Trash2 style={{ width: '12px', height: '12px', color: '#ef4444' }} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 加载已上传图片按钮 */}
          {backgroundImages.length === 0 && (
            <button
              onClick={loadBackgroundImages}
              style={{
                marginTop: '8px',
                width: '100%',
                padding: '8px',
                borderRadius: '8px',
                fontSize: '12px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              {t('settings.loadImages')}
            </button>
          )}
        </div>
      )}

      {/* 图片模式下的调整控件 */}
      {background.type === 'image' && background.value && (
        <>
          {/* 适配模式 */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {t('settings.fitMode')}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['cover', 'contain', 'center'] as const).map((mode) => {
                const labels: Record<string, string> = { cover: 'Cover', contain: 'Contain', center: 'Center' }
                return (
                  <button
                    key={mode}
                    onClick={() => updateBackground({ fitMode: mode })}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 500,
                      border: '1px solid',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: background.fitMode === mode ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-surface)',
                      borderColor: background.fitMode === mode ? 'var(--accent)' : 'var(--border-subtle)',
                      color: background.fitMode === mode ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    {labels[mode]}
                  </button>
                )
              })}
            </div>
          </div>

          {/* 模糊度 */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {t('settings.blur')}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{background.blur}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="20"
              step="1"
              value={background.blur}
              onChange={(e) => updateBackground({ blur: Number(e.target.value) })}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
          </div>

          {/* 透明度 */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {t('settings.opacity')}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{Math.round(background.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={background.opacity}
              onChange={(e) => updateBackground({ opacity: Number(e.target.value) })}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
          </div>

          {/* 遮罩颜色 */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {t('settings.overlayColor')}
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="color"
                value={background.overlayColor.replace(/rgba?\((\d+),\s*(\d+),\s*(\d+).*\)/, (_, r, g, b) => `#${Number(r).toString(16).padStart(2, '0')}${Number(g).toString(16).padStart(2, '0')}${Number(b).toString(16).padStart(2, '0')}`)}
                onChange={(e) => {
                  const hex = e.target.value
                  const r = parseInt(hex.slice(1, 3), 16)
                  const g = parseInt(hex.slice(3, 5), 16)
                  const b = parseInt(hex.slice(5, 7), 16)
                  updateBackground({ overlayColor: `rgba(${r}, ${g}, ${b}, 0.3)` })
                }}
                style={{ width: '40px', height: '36px', borderRadius: '8px', border: '1px solid var(--border-subtle)', cursor: 'pointer', padding: '2px' }}
              />
              <input
                type="text"
                value={background.overlayColor}
                onChange={(e) => updateBackground({ overlayColor: e.target.value })}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                }}
              />
            </div>
          </div>
        </>
      )}

      {/* 图片轮播设置 */}
      {background.type === 'image' && backgroundImages.length > 1 && (
        <div style={{
          padding: '14px',
          borderRadius: '12px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {t('settings.imageRotation')}
            </span>
            <button
              onClick={() => updateBackground({ enableRotation: !background.enableRotation })}
              style={{
                width: '44px',
                height: '24px',
                borderRadius: '12px',
                border: 'none',
                cursor: 'pointer',
                position: 'relative',
                transition: 'all 0.2s',
                background: background.enableRotation ? 'var(--accent)' : 'var(--border-subtle)',
              }}
            >
              <div style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: '#fff',
                position: 'absolute',
                top: '3px',
                transition: 'all 0.2s',
                left: background.enableRotation ? '23px' : '3px',
              }} />
            </button>
          </div>

          {background.enableRotation && (
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                {t('settings.rotationInterval')}
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { label: '10s', value: 10000 },
                  { label: '30s', value: 30000 },
                  { label: '1m', value: 60000 },
                  { label: '5m', value: 300000 },
                  { label: '15m', value: 900000 },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => updateBackground({ rotationInterval: opt.value })}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: 500,
                      border: '1px solid',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: background.rotationInterval === opt.value ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-primary)',
                      borderColor: background.rotationInterval === opt.value ? 'var(--accent)' : 'var(--border-subtle)',
                      color: background.rotationInterval === opt.value ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t('settings.customSeconds')}:</span>
                <input
                  type="number"
                  min="5"
                  max="3600"
                  value={Math.round(background.rotationInterval / 1000)}
                  onChange={(e) => {
                    const sec = Math.max(5, Math.min(3600, Number(e.target.value) || 30))
                    updateBackground({ rotationInterval: sec * 1000 })
                  }}
                  style={{
                    width: '70px',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                    outline: 'none',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 重置按钮 */}
      <button
        onClick={resetBackground}
        style={{
          width: '100%',
          padding: '10px',
          borderRadius: '10px',
          fontSize: '13px',
          fontWeight: 500,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--text-secondary)',
          cursor: 'pointer',
          transition: 'all 0.2s',
        }}
      >
        {t('settings.resetBackground')}
      </button>

      {/* 上传消息 */}
      {uploadMessage && (
        <div style={{
          padding: '10px 14px',
          borderRadius: '10px',
          fontSize: '13px',
          background: uploadMessage.includes(t('settings.uploadSuccess')) ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          color: uploadMessage.includes(t('settings.uploadSuccess')) ? '#10b981' : '#ef4444'
        }}>
          {uploadMessage}
        </div>
      )}
    </div>
  )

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
        alignItems: window.innerWidth < 768 ? 'flex-end' : 'center',
        justifyContent: 'center',
        padding: window.innerWidth < 768 ? 0 : '16px'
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
        initial={window.innerWidth < 768 ? { y: '100%' } : { scale: 0.95, opacity: 0 }}
        animate={window.innerWidth < 768 ? { y: 0 } : { scale: 1, opacity: 1 }}
        exit={window.innerWidth < 768 ? { y: '100%' } : { scale: 0.95, opacity: 0 }}
        transition={window.innerWidth < 768
          ? { type: 'spring', damping: 30, stiffness: 300 }
          : { type: 'spring', damping: 25, stiffness: 300 }
        }
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: window.innerWidth < 768 ? '100%' : '420px',
          maxHeight: window.innerWidth < 768 ? 'calc(100dvh - 68px - env(safe-area-inset-bottom, 0px))' : '85vh',
          background: 'var(--card-bg)',
          backdropFilter: 'blur(20px)',
          borderRadius: window.innerWidth < 768 ? '20px 20px 0 0' : '20px',
          border: window.innerWidth < 768 ? 'none' : '1px solid var(--border-subtle)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          marginBottom: window.innerWidth < 768 ? 'calc(68px + env(safe-area-inset-bottom, 0px))' : 0,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 移动端拖拽指示条 */}
        {window.innerWidth < 768 && (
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
        <div style={{
          padding: window.innerWidth < 768 ? '8px 20px 0' : '20px 20px 0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <h2 style={{
            fontSize: '20px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            margin: 0
          }}>{t('nav.settings')}</h2>
          <button
            onClick={onClose}
            style={{
              background: 'var(--bg-surface)',
              border: 'none',
              cursor: 'pointer',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '10px',
              transition: 'all 0.2s'
            }}
          >
            <span style={{ fontSize: '18px', color: 'var(--text-muted)' }}>×</span>
          </button>
        </div>

        <div style={{
          display: 'flex',
          gap: '4px',
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          flexShrink: 0,
        }}>
          <button onClick={() => setActiveTab('general')} style={tabStyle(activeTab === 'general')}>
            {t('settings.general')}
          </button>
          <button onClick={() => { setActiveTab('appearance'); loadBackgroundImages() }} style={tabStyle(activeTab === 'appearance')}>
            {t('settings.appearance')}
          </button>
          <button onClick={() => setActiveTab('cards')} style={tabStyle(activeTab === 'cards')}>
            {t('settings.cards')}
          </button>
        </div>
        
        <div style={{ padding: '16px 20px', overflow: 'auto', flex: 1 }}>
          {activeTab === 'general' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                onClick={onChangePassword}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '14px 16px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(6, 182, 212, 0.1) 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Settings style={{ width: '20px', height: '20px', color: 'var(--accent)' }} />
                </div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>{t('auth.changePassword')}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t('settings.passwordDesc')}</div>
                </div>
              </button>

              {/* 语言切换 */}
              <div style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '14px 16px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '12px',
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(139, 92, 246, 0.1) 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Globe style={{ width: '20px', height: '20px', color: '#3b82f6' }} />
                </div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>{t('settings.language')}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t('settings.languageDesc')}</div>
                </div>
                <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-primary)', borderRadius: '8px', padding: '3px' }}>
                  <button
                    onClick={() => setLocale('zh')}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: 500,
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: locale === 'zh' ? 'var(--accent)' : 'transparent',
                      color: locale === 'zh' ? 'white' : 'var(--text-secondary)',
                    }}
                  >
                    中文
                  </button>
                  <button
                    onClick={() => setLocale('en')}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: 500,
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: locale === 'en' ? 'var(--accent)' : 'transparent',
                      color: locale === 'en' ? 'white' : 'var(--text-secondary)',
                    }}
                  >
                    EN
                  </button>
                </div>
              </div>
              
              {showLogout && (
                <button
                  onClick={onLogout}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '14px 16px',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.15)',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    background: 'rgba(239, 68, 68, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <LogOut style={{ width: '20px', height: '20px', color: '#ef4444' }} />
                  </div>
                  <div style={{ flex: 1, textAlign: 'left' }}>
                    <div style={{ fontSize: '14px', fontWeight: 500, color: '#ef4444' }}>{t('settings.logout')}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t('settings.logoutDesc')}</div>
                  </div>
                </button>
              )}

              {/* 数据导入/导出 */}
              <div style={{ 
                fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', 
                textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '8px' 
              }}>
                {t('settings.dataManagement')}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={handleExport}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '12px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'var(--text-primary)'
                  }}
                >
                  <Download style={{ width: '16px', height: '16px', color: 'var(--accent)' }} />
                  {t('settings.exportData')}
                </button>
                <button
                  onClick={handleImport}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '12px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'var(--text-primary)'
                  }}
                >
                  <Upload style={{ width: '16px', height: '16px', color: '#3b82f6' }} />
                  {t('settings.importData')}
                </button>
              </div>

              <button
                onClick={() => setIsShareOpen(true)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text-primary)'
                }}
              >
                <Share2 style={{ width: '16px', height: '16px', color: '#8b5cf6' }} />
                {t('settings.shareConfig')}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />

              {importMessage && (
                <div style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  background: importMessage.includes(t('settings.importSuccess')) ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  color: importMessage.includes(t('settings.importSuccess')) ? '#10b981' : '#ef4444'
                }}>
                  {importMessage}
                </div>
              )}
            </div>
          ) : activeTab === 'appearance' ? (
            renderAppearanceTab()
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {publicCards.length > 0 && (
                <div>
                  <div style={{ 
                    fontSize: '12px', 
                    fontWeight: 600, 
                    color: 'var(--text-muted)', 
                    marginBottom: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    {t('settings.publicCards')}
                  </div>
                  <Reorder.Group
                    axis="y"
                    values={publicCards}
                    onReorder={handleReorderPublic}
                    style={{ display: 'flex', flexDirection: 'column', gap: '6px', listStyle: 'none', padding: 0, margin: 0 }}
                  >
                    {publicCards.map((card) => (
                      <DraggableCardToggle key={card.id} card={card} onToggle={() => toggleCardVisibility(card.id)} />
                    ))}
                  </Reorder.Group>
                </div>
              )}

              {privateCards.length > 0 && (
                <div>
                  <div style={{ 
                    fontSize: '12px', 
                    fontWeight: 600, 
                    color: 'var(--text-muted)', 
                    marginBottom: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    {t('settings.loginCards')}
                  </div>
                  <Reorder.Group
                    axis="y"
                    values={privateCards}
                    onReorder={handleReorderPrivate}
                    style={{ display: 'flex', flexDirection: 'column', gap: '6px', listStyle: 'none', padding: 0, margin: 0 }}
                  >
                    {privateCards.map((card) => (
                      <DraggableCardToggle key={card.id} card={card} onToggle={() => toggleCardVisibility(card.id)} />
                    ))}
                  </Reorder.Group>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>

      <ShareModal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
    </motion.div>
  )
}

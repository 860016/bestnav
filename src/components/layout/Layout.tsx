import { useState, useRef, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import { LogIn, LogOut, Plus, Wifi, Sun, Moon, Settings, Home, User, LayoutGrid, List, Minimize2, ImagePlus, Pencil, ExternalLink } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import { useNavigationStore } from '../../stores/navigationStore'
import { useThemeStore, getBaseMode } from '../../stores/themeStore'
import { useLayoutModeStore, type LayoutMode, isMobileDevice } from '../../stores/layoutModeStore'
import { useSettingsStore } from '../../stores/settingsStore'
import { useTranslation } from '../../i18n/useTranslation'
import { LoginModal } from '../glass/LoginModal'
import { ChangePasswordModal } from '../glass/ChangePasswordModal'
import { SettingsModal } from './SettingsModal'
import { showContextMenu } from './ContextMenu'
import { uploadBackground, listBackgrounds, API_BASE } from '../../services/api'
import { APP_VERSION, APP_NAME, APP_SITE } from '../../constants'
import appStyles from '../../App.module.css'
import styles from './Layout.module.css'

interface LayoutProps {
  children: React.ReactNode
  onAddCard?: () => void
  onOpenLogin?: (openFn: () => void) => void
}

export function Layout({ children, onAddCard, onOpenLogin }: LayoutProps) {
  const { isAuthenticated, logout, isFirstLogin } = useAuthStore()
  const { networkMode, setNetworkMode } = useNavigationStore()
  const { theme, setTheme } = useThemeStore()
  const { mode, setMode } = useLayoutModeStore()
  const { background, updateBackground } = useSettingsStore()
  const { t } = useTranslation()
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(isMobileDevice())

  // ── 背景图片轮播 ──
  const [carouselImages, setCarouselImages] = useState<string[]>([])
  const [, setCarouselIndex] = useState(0)

  // 加载已上传图片列表用于轮播
  useEffect(() => {
    if (background.type === 'image' && background.enableRotation) {
      listBackgrounds().then(result => {
        const urls = result.images.map(img => img.url.startsWith('http') ? img.url : `${API_BASE}${img.url}`)
        setCarouselImages(urls)
        // 确保当前背景在列表中
        const currentIdx = urls.indexOf(background.value)
        if (currentIdx >= 0) setCarouselIndex(currentIdx)
      }).catch(() => {})
    }
  }, [background.type, background.enableRotation])

  // 轮播定时器
  useEffect(() => {
    if (!background.enableRotation || carouselImages.length <= 1) return
    const timer = setInterval(() => {
      setCarouselIndex(prev => {
        const next = (prev + 1) % carouselImages.length
        updateBackground({ value: carouselImages[next] })
        return next
      })
    }, background.rotationInterval)
    return () => clearInterval(timer)
  }, [background.enableRotation, background.rotationInterval, carouselImages])

  // 监听窗口大小变化
  useEffect(() => {
    const handleResize = () => setIsMobile(isMobileDevice())
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const openLogin = () => {
    setIsLoginOpen(true)
  }

  // 将 openLogin 方法暴露给父组件
  useEffect(() => {
    if (onOpenLogin) onOpenLogin(openLogin)
  }, [onOpenLogin])
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)
  const bgInputRef = useRef<HTMLInputElement>(null)
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(newTheme)
    // 主题切换时，如果当前是默认纯色背景，同步切换背景色
    const isDefaultLight = background.type === 'solid' && background.value === '#ffffff'
    const isDefaultDark = background.type === 'solid' && background.value === 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)'
    if (newTheme === 'light' && isDefaultDark) {
      updateBackground({ type: 'solid', value: '#ffffff' })
    } else if (newTheme === 'dark' && isDefaultLight) {
      updateBackground({ type: 'solid', value: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)' })
    }
  }

  // 同步 data-theme 到 html 元素，确保 body 等全局样式也能响应主题
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // 品牌保护：检测 footer 是否被 CSS 隐藏，如果被隐藏则显示水印
  useEffect(() => {
    const checkFooter = () => {
      const footer = document.querySelector('[data-bn-footer]')
      if (footer) {
        const style = window.getComputedStyle(footer)
        const hidden = style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0' || footer.getBoundingClientRect().height < 5
        if (hidden) {
          document.body.setAttribute('data-bn-wm', '1')
        } else {
          document.body.removeAttribute('data-bn-wm')
        }
      }
    }
    checkFooter()
    const observer = new MutationObserver(checkFooter)
    observer.observe(document.body, { attributes: true, childList: true, subtree: true })
    const interval = setInterval(checkFooter, 5000)
    return () => { observer.disconnect(); clearInterval(interval) }
  }, [])

  const getContextMenuItems = useCallback(() => [
    ...(onAddCard ? [{
      label: '添加导航',
      icon: <Plus style={{ width: '14px', height: '14px' }} />,
      onClick: () => onAddCard(),
    }] : []),
    {
      label: '更换背景',
      icon: <ImagePlus style={{ width: '14px', height: '14px' }} />,
      onClick: () => bgInputRef.current?.click(),
    },
    {
      label: '外观设置',
      icon: <Pencil style={{ width: '14px', height: '14px' }} />,
      onClick: () => setIsSettingsOpen(true),
      divider: true,
    },
    {
      label: '系统设置',
      icon: <Settings style={{ width: '14px', height: '14px' }} />,
      onClick: () => setIsSettingsOpen(true),
    },
  ], [onAddCard])

  // 移动端长按空白区域触发右键菜单
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const target = e.target as HTMLElement
    const isInteractive = target.closest('a, button, input, select, textarea, [data-nav-card]')
    if (isInteractive || !isAuthenticated) return
    longPressTimerRef.current = setTimeout(() => {
      const touch = e.touches[0]
      const syntheticEvent = new MouseEvent('contextmenu', {
        clientX: touch.clientX,
        clientY: touch.clientY,
        bubbles: true,
      })
      showContextMenu(syntheticEvent, getContextMenuItems())
    }, 600)
  }, [isAuthenticated, getContextMenuItems])

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }, [])

  const handleTouchMove = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }, [])

  return (
    <div className={styles.layoutRoot} data-theme={theme} 
      onContextMenu={(e) => {
        const target = e.target as HTMLElement
        const isInteractive = target.closest('a, button, input, select, textarea, [data-nav-card]')
        if (isInteractive) return
        if (!isAuthenticated) return
        showContextMenu(e, getContextMenuItems())
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchMove}
    >
      {/* 动态背景渲染 */}
      {background.type === 'image' && background.value ? (
        <div className="app-bg app-bg-image" style={{
          backgroundImage: `url(${background.value})`,
          backgroundSize: background.fitMode === 'center' ? undefined : background.fitMode,
          backgroundPosition: 'center',
          backgroundRepeat: background.fitMode === 'center' ? 'no-repeat' : undefined,
          filter: background.blur > 0 ? `blur(${background.blur}px)` : undefined,
          opacity: background.opacity,
        }}>
          <div style={{
            position: 'fixed',
            inset: 0,
            background: background.overlayColor,
            pointerEvents: 'none',
          }} />
        </div>
      ) : (
        <div className="app-bg" style={{ background: background.value || undefined }} />
      )}
      
      {/* 桌面端顶部导航 */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        className={`navbar desktop-nav ${styles.navbar}`}
      >
        <div className={styles.navbarInner}>
          <div className={styles.logoSection}>
            <div className={styles.logoIcon}>
              <span style={{ fontSize: '18px', fontWeight: 700, color: 'white' }}>N</span>
            </div>
            <span className={styles.logoText}>BestNav</span>
          </div>

          <div className={styles.actions}>
            <div className={appStyles.viewSwitcher}>
              {!isMobile && (
                <button
                  onClick={() => setMode('grid')}
                  className={mode === 'grid' ? appStyles.viewBtnActive : appStyles.viewBtn}
                  title="网格"
                >
                  <LayoutGrid style={{ width: '15px', height: '15px' }} />
                </button>
              )}
              <button
                onClick={() => setMode('list')}
                className={mode === 'list' ? appStyles.viewBtnActive : appStyles.viewBtn}
                title="列表"
              >
                <List style={{ width: '15px', height: '15px' }} />
              </button>
              <button
                onClick={() => setMode('compact')}
                className={mode === 'compact' ? appStyles.viewBtnActive : appStyles.viewBtn}
                title="紧凑"
              >
                <Minimize2 style={{ width: '15px', height: '15px' }} />
              </button>
            </div>

            <button
              onClick={toggleTheme}
              className={getBaseMode(theme) === 'dark' ? styles.themeButtonDark : styles.themeButtonLight}
              title={theme}
            >
              {getBaseMode(theme) === 'dark' ? (
                <Moon style={{ width: '20px', height: '20px', color: 'var(--accent)' }} />
              ) : (
                <Sun style={{ width: '20px', height: '20px', color: '#f59e0b' }} />
              )}
            </button>

            <button
              onClick={() => setNetworkMode(networkMode === 'intranet' ? 'public' : 'intranet')}
              className={networkMode === 'intranet' ? styles.networkToggleIntranet : styles.networkTogglePublic}
            >
              <Wifi style={{ width: '14px', height: '14px' }} />
              <span>{networkMode === 'intranet' ? t('nav.intranet') : t('nav.public')}</span>
            </button>

            {isAuthenticated && onAddCard && (
              <button
                onClick={onAddCard}
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px' }}
              >
                <Plus style={{ width: '16px', height: '16px' }} />
                <span>{t('app.addApp')}</span>
              </button>
            )}

            {isAuthenticated && (
              <button
                onClick={() => setIsSettingsOpen(true)}
                className={styles.settingsButton}
              >
                <Settings style={{ width: '18px', height: '18px', color: 'var(--text-secondary)' }} />
              </button>
            )}

            {isAuthenticated ? (
              <button
                onClick={logout}
                className="btn-ghost"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <LogOut style={{ width: '16px', height: '16px' }} />
                <span>{t('auth.logout')}</span>
              </button>
            ) : (
              <button
                onClick={() => openLogin()}
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <LogIn style={{ width: '16px', height: '16px' }} />
                <span>{t('auth.login')}</span>
              </button>
            )}
          </div>
        </div>
      </motion.header>

      <main className={styles.main}>
        {children}
      </main>

      {/* 品牌底部栏 */}
      <footer className={styles.brandFooter} data-bn-footer>
        <div className={styles.brandFooterInner}>
          <a
            href={APP_SITE}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.brandLink}
          >
            <span className={styles.brandLogoSmall}>N</span>
            <span>{APP_NAME}</span>
            <ExternalLink style={{ width: '10px', height: '10px', opacity: 0.5 }} />
          </a>
          <span className={styles.brandDot}>·</span>
          <a
            href={APP_SITE}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.brandSiteLink}
          >
            GitHub
          </a>
          <span className={styles.brandDot}>·</span>
          <span className={styles.brandVersion}>v{APP_VERSION}</span>
        </div>
      </footer>

      {/* 移动端底部导航 */}
      <nav className="mobile-nav" style={{ justifyContent: 'space-around' }}>
        <button className="mobile-nav-item active">
          <Home />
          <span>{t('nav.home')}</span>
        </button>
        
        <button 
          className="mobile-nav-item"
          onClick={() => {
            const next: Record<LayoutMode, LayoutMode> = { grid: 'list', list: 'compact', compact: 'list' }
            setMode(next[mode])
          }}
        >
          {mode === 'compact' ? <Minimize2 /> : <List />}
          <span>{mode === 'compact' ? '紧凑' : '列表'}</span>
        </button>
        
        {isAuthenticated && onAddCard && (
          <button 
            className="mobile-nav-item"
            onClick={onAddCard}
          >
            <Plus />
            <span>{t('app.addApp')}</span>
          </button>
        )}
        
        <button 
          className="mobile-nav-item"
          onClick={() => setNetworkMode(networkMode === 'intranet' ? 'public' : 'intranet')}
          style={{ color: networkMode === 'intranet' ? '#10b981' : undefined }}
        >
          <Wifi />
          <span>{networkMode === 'intranet' ? t('nav.intranet') : t('nav.public')}</span>
        </button>
        
        {isAuthenticated ? (
          <button 
            className="mobile-nav-item"
            onClick={() => setIsSettingsOpen(true)}
          >
            <Settings />
            <span>{t('nav.settings')}</span>
          </button>
        ) : (
          <button 
            className="mobile-nav-item"
            onClick={() => openLogin()}
          >
            <User />
            <span>{t('auth.login')}</span>
          </button>
        )}
      </nav>

      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      
      <ChangePasswordModal 
        isOpen={isFirstLogin || isChangePasswordOpen} 
        onClose={() => {
          setIsChangePasswordOpen(false)
        }}
        isForced={isFirstLogin}
      />

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        onChangePassword={() => {
          setIsSettingsOpen(false)
          setIsChangePasswordOpen(true)
        }}
        onLogout={() => {
          setIsSettingsOpen(false)
          logout()
        }}
        showLogout={isAuthenticated}
      />

      {/* 右键菜单 — 更换背景用的隐藏 file input */}
      <input
        ref={bgInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          try {
            const result = await uploadBackground(file)
            updateBackground({ type: 'image', value: result.url })
          } catch (err) {
            alert('背景上传失败：' + (err instanceof Error ? err.message : String(err)))
          }
          if (bgInputRef.current) bgInputRef.current.value = ''
        }}
      />
    </div>
  )
}

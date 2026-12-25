import { useState, useMemo, useEffect, lazy, Suspense, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { LogIn } from 'lucide-react'
import { useAuthStore } from './stores/authStore'
import { useNavigationStore } from './stores/navigationStore'
import { useSettingsStore } from './stores/settingsStore'
import { useDataStore } from './stores/dataStore'
import { useLayoutModeStore } from './stores/layoutModeStore'
import { Layout } from './components/layout/Layout'
import { ContextMenuProvider } from './components/layout/ContextMenu'
import { StatusBar } from './components/cards/StatusBar'
import { NavCard, NavCardEditor } from './components/cards/NavCard'
import { SearchModal } from './components/search/SearchModal'
import { ConfirmDialog } from './components/glass/ConfirmDialog'
import { ToastContainer } from './components/glass/Toast'
import { useGlobalShortcuts } from './hooks/useKeyboardShortcuts'
import { useHealthCheck } from './hooks/useHealthCheck'
import type { NavigationItem } from './types'
import styles from './App.module.css'

// 懒加载卡片组件，减少首屏包体积
const WeatherCard = lazy(() => import('./components/cards/WeatherCard').then(m => ({ default: m.WeatherCard })))
const DateTimeCard = lazy(() => import('./components/cards/DateTimeCard').then(m => ({ default: m.DateTimeCard })))
const IpCard = lazy(() => import('./components/cards/IpCard').then(m => ({ default: m.IpCard })))
const DockerCard = lazy(() => import('./components/cards/DockerCard').then(m => ({ default: m.DockerCard })))
const ServerCard = lazy(() => import('./components/cards/ServerCard').then(m => ({ default: m.ServerCard })))
const BookmarkCard = lazy(() => import('./components/cards/BookmarkCard').then(m => ({ default: m.BookmarkCard })))
const TokenUsageCard = lazy(() => import('./components/cards/TokenUsageCard').then(m => ({ default: m.TokenUsageCard })))
const VisitorCard = lazy(() => import('./components/cards/VisitorCard').then(m => ({ default: m.VisitorCard })))
const ServiceMonitorCard = lazy(() => import('./components/cards/ServiceMonitorCard').then(m => ({ default: m.ServiceMonitorCard })))
const NetworkCard = lazy(() => import('./components/cards/NetworkCard').then(m => ({ default: m.NetworkCard })))
const StockCard = lazy(() => import('./components/cards/StockCard').then(m => ({ default: m.StockCard })))


const CARD_COMPONENTS: Record<string, React.ComponentType> = {
  weather: WeatherCard,
  datetime: DateTimeCard,
  ip: IpCard,
  docker: DockerCard,
  system: ServerCard,
  bookmark: BookmarkCard,
  token: TokenUsageCard,
  visitor: VisitorCard,
  'service-monitor': ServiceMonitorCard,
  network: NetworkCard,
  stock: StockCard,
}

function App() {
  const { isAuthenticated } = useAuthStore()
  const { categories, addItem, updateItem, removeItem, getVisibleItems, toggleCategoryCollapse, loadFromBackend: loadNavFromBackend } = useNavigationStore()
  const { cardConfig } = useSettingsStore()
  const { mode } = useLayoutModeStore()

  const [editingItem, setEditingItem] = useState<NavigationItem | undefined>()
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [sortMode, setSortMode] = useState<'default' | 'frequency' | 'recent'>('default')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null)
  const openLoginRef = useRef<() => void>(() => {})

  useGlobalShortcuts(
    () => setIsSearchOpen(true),
    () => { setEditingItem(undefined); setIsEditorOpen(true); },
    undefined
  )

  useHealthCheck(isAuthenticated)

  const loadFromBackend = useDataStore((s) => s.loadFromBackend)
  useEffect(() => {
    const init = async () => {
      await loadFromBackend()
      await loadNavFromBackend()
    }
    init()
  }, [loadFromBackend, loadNavFromBackend])

  // 检测分享链接导入
  useEffect(() => {
    const hash = window.location.hash
    if (!hash.startsWith('#share=')) return

    const shareId = hash.slice(7)
    if (!shareId) return

    const doImport = async () => {
      try {
        const { getShare } = await import('./services/api')
        const data = await getShare(shareId)
        if (data.items?.length > 0) {
          const confirmed = window.confirm(`检测到分享配置，包含 ${data.items.length} 个应用，是否导入？`)
          if (confirmed) {
            const { addItem, addCategory } = useNavigationStore.getState()
            // 导入分类，建立旧id → 新id 的映射
            const existingCats = useNavigationStore.getState().categories
            const categoryIdMap: Record<string, string> = {}
            for (const catRaw of (data.categories || [])) {
              const cat = catRaw as { id: string; name: string; icon: string; order: number; isCollapsed?: boolean }
              const existing = existingCats.find(c => c.name === cat.name)
              if (existing) {
                // 同名分类已存在，复用其 id
                categoryIdMap[cat.id] = existing.id
              } else {
                // 新建分类，记录旧id → 新id 的映射
                const oldId = cat.id
                addCategory({ name: cat.name, icon: cat.icon, order: cat.order, isCollapsed: cat.isCollapsed ?? false })
                const newCats = useNavigationStore.getState().categories
                const newCat = newCats.find(c => c.name === cat.name && c.id !== oldId)
                if (newCat) categoryIdMap[oldId] = newCat.id
              }
            }
            // 导入导航项，使用映射后的分类 id
            for (const itemRaw of data.items) {
              const item = itemRaw as Record<string, unknown>
              addItem({
                name: item.name as string,
                description: item.description as string | undefined,
                intranetUrl: item.intranetUrl as string | undefined,
                publicUrl: item.publicUrl as string | undefined,
                iconType: item.iconType as NavigationItem['iconType'],
                iconPreset: item.iconPreset as string | undefined,
                iconCustom: item.iconCustom as string | undefined,
                iconEmoji: item.iconEmoji as string | undefined,
                fontColor: item.fontColor as string | undefined,
                category: categoryIdMap[item.category as string] || (item.category as string),
                order: item.order as number,
                showWhenLoggedOut: item.showWhenLoggedOut as boolean,
              })
            }
          }
        }
      } catch (e) {
        console.error('Share import failed:', e)
      } finally {
        // 清除 hash
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
      }
    }
    doImport()
  }, [])

  // Listen for auth expiry — show login dialog gracefully instead of page reload
  useEffect(() => {
    const handleAuthExpired = () => {
      useAuthStore.getState().logout()
      openLoginRef.current()
    }
    window.addEventListener('bestnav:auth-expired', handleAuthExpired)
    return () => window.removeEventListener('bestnav:auth-expired', handleAuthExpired)
  }, [])

  const visibleItems = getVisibleItems(isAuthenticated)

  // 分类排序：按 order 排序，favorites 始终在最后，确保 favorites 分类始终存在
  const sortedCategories = useMemo(() => {
    let cats = [...categories]
    // 确保 favorites 分类存在
    if (!cats.some(c => c.id === 'favorites')) {
      cats.push({ id: 'favorites', name: '收藏', icon: 'bookmark', order: 99, isCollapsed: false })
    }
    return cats.sort((a, b) => {
      if (a.id === 'favorites') return 1
      if (b.id === 'favorites') return -1
      return a.order - b.order
    })
  }, [categories])

  // 收藏分组直接从书签数据生成，确保内外网同步
  const bookmarks = useDataStore((s) => s.bookmarks)

  const groupedItems = useMemo(() => {
    const groups = visibleItems
      .filter(item => item.category !== 'favorites') // 排除 navigationStore 中的 favorites 项
      .reduce((acc, item) => {
        if (!acc[item.category]) acc[item.category] = []
        acc[item.category].push(item)
        return acc
      }, {} as Record<string, NavigationItem[]>)

    // favorites 分组直接从书签数据生成
    if (bookmarks.length > 0) {
      groups['favorites'] = bookmarks.map((bm, idx) => ({
        id: `bm-${bm.id}`,
        name: bm.title,
        description: '',
        intranetUrl: bm.url,
        publicUrl: bm.url,
        iconType: 'auto' as const,
        category: 'favorites',
        order: idx,
        showWhenLoggedOut: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        clickCount: 0,
        lastClickedAt: 0,
      }))
    }

    return groups
  }, [visibleItems, bookmarks])

  // 排序逻辑
  const sortItems = (items: NavigationItem[]): NavigationItem[] => {
    if (!items) return []
    if (sortMode === 'frequency') return [...items].sort((a, b) => (b.clickCount || 0) - (a.clickCount || 0))
    if (sortMode === 'recent') return [...items].sort((a, b) => (b.lastClickedAt || 0) - (a.lastClickedAt || 0))
    return items
  }

  const handleSaveItem = (data: Omit<NavigationItem, 'id' | 'createdAt' | 'updatedAt' | 'clickCount' | 'lastClickedAt'>) => {
    if (editingItem) {
      updateItem(editingItem.id, data)
    } else {
      addItem(data)
    }
  }

  const handleDeleteItem = (id: string) => {
    const item = getVisibleItems(isAuthenticated).find(i => i.id === id)
    setDeleteTarget({ id, name: item?.name || '' })
  }

  const confirmDelete = () => {
    if (deleteTarget) {
      removeItem(deleteTarget.id)
      setDeleteTarget(null)
    }
  }

  const sortedCardConfig = useMemo(() => {
    return [...cardConfig].sort((a, b) => a.order - b.order)
  }, [cardConfig])

  const visibleCards = useMemo(() => {
    return sortedCardConfig.filter(card => {
      if (!card.visible) return false
      if (card.type === 'public') {
        return card.showWhenLoggedOut || isAuthenticated
      }
      return isAuthenticated
    })
  }, [sortedCardConfig, isAuthenticated])

  const cardsGridClass = mode === 'compact'
    ? styles.cardsCompact
    : mode === 'list'
      ? styles.cardsList
      : styles.cardsGrid

  const itemsGridClass = mode === 'compact'
    ? styles.itemsCompact
    : mode === 'list'
      ? styles.itemsList
      : styles.itemsGrid

  return (
    <ContextMenuProvider>
    <Layout
      onAddCard={() => {
        setEditingItem(undefined)
        setIsEditorOpen(true)
      }}
      onOpenLogin={(fn) => { openLoginRef.current = fn }}
    >
      {/* 紧凑状态条 — compact 模式下替代大卡片 */}
      {mode === 'compact' && <StatusBar />}

      {/* 信息卡片区域 — grid/list 模式下显示 */}
      {mode !== 'compact' && visibleCards.length > 0 && (
        <motion.section
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.08 } }
          }}
          className={cardsGridClass}
        >
          {visibleCards.map((card) => {
            const CardComponent = CARD_COMPONENTS[card.id]
            if (!CardComponent) return null
            return (
              <motion.div 
                key={card.id}
                variants={{ hidden: { opacity: 0, y: 20, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] } } }}
                style={{ overflow: 'hidden', height: '100%' }}
              >
                <Suspense fallback={<div className="card" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>加载中...</div>}>
                  <CardComponent />
                </Suspense>
              </motion.div>
            )
          })}
        </motion.section>
      )}

      {/* 分类标签 */}
      {visibleItems.length > 0 && (
        <div className={styles.categoryTabs}>
          <button
            onClick={() => setActiveCategory(null)}
            className={activeCategory === null ? styles.tabButtonActive : styles.tabButton}
          >
            全部
          </button>
          {sortedCategories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={activeCategory === cat.id ? styles.tabButtonActive : styles.tabButton}
            >
              {cat.name}
            </button>
          ))}
          <div className={styles.sortGroup}>
            <button
              onClick={() => setSortMode('default')}
              className={sortMode === 'default' ? styles.sortButtonActive : styles.sortButton}
            >
              默认
            </button>
            <button
              onClick={() => setSortMode('frequency')}
              className={sortMode === 'frequency' ? styles.sortButtonActive : styles.sortButton}
            >
              频率
            </button>
            <button
              onClick={() => setSortMode('recent')}
              className={sortMode === 'recent' ? styles.sortButtonActive : styles.sortButton}
            >
              最近
            </button>
          </div>
        </div>
      )}

      {/* 分类内容 */}
      {visibleItems.length > 0 && (
        <div className={styles.categoriesContainer}>
          {(activeCategory === null ? sortedCategories : sortedCategories.filter(c => c.id === activeCategory)).map((category) => {
            const categoryItems = sortItems(groupedItems[category.id])
            if (!categoryItems?.length) return null

            return (
              <motion.section
                key={category.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div
                  className={styles.categoryHeader}
                  onClick={() => toggleCategoryCollapse(category.id)}
                  role="button"
                  tabIndex={0}
                  aria-expanded={!category.isCollapsed}
                >
                  <span className={styles.collapseIcon}>
                    {category.isCollapsed ? '▸' : '▾'}
                  </span>
                  <h3 className={styles.categoryTitle}>
                    {category.name}
                  </h3>
                  <span className={styles.categoryBadge}>
                    {categoryItems.length}
                  </span>
                </div>

                {!category.isCollapsed && (
                <div className={itemsGridClass}>
                  <AnimatePresence mode="popLayout">
                    {categoryItems.map((item, index) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, scale: 0.9, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.3, delay: index * 0.02 }}
                        style={{ minWidth: 0, overflow: 'hidden' }}
                      >
                        <NavCard
                          item={item}
                          isLoggedIn={isAuthenticated}
                          onEdit={() => {
                            setEditingItem(item)
                            setIsEditorOpen(true)
                          }}
                          onDelete={() => handleDeleteItem(item.id)}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                )}
              </motion.section>
            )
          })}
        </div>
      )}

      {/* 空状态 */}
      {!isAuthenticated && visibleItems.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className={styles.emptyState}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
          onClick={() => openLoginRef.current()}
        >
          <div className={`card ${styles.emptyCard}`}>
            <div className={styles.emptyIconWrap}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#10b981' }}>
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                <circle cx="12" cy="16" r="1"/>
              </svg>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p className={styles.emptyTitle}>
                登录后查看更多内容
              </p>
              <p className={styles.emptySubtitle}>
                点击登录，访问您的 NAS 导航收藏
              </p>
            </div>
            <button
              className="btn-primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 28px',
                marginTop: '4px',
                fontSize: '14px',
              }}
              onClick={(e) => {
                e.stopPropagation()
                openLoginRef.current()
              }}
            >
              <LogIn style={{ width: '16px', height: '16px' }} />
              立即登录
            </button>
          </div>
        </motion.div>
      )}

      <NavCardEditor
        item={editingItem}
        isOpen={isEditorOpen}
        onClose={() => {
          setIsEditorOpen(false)
          setEditingItem(undefined)
        }}
        onSave={handleSaveItem}
        categories={categories}
      />

      <SearchModal 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="删除确认"
        message={`确定要删除「${deleteTarget?.name || ''}」吗？此操作不可撤销。`}
        confirmText="删除"
        cancelText="取消"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
      <ToastContainer />
    </ContextMenuProvider>
  )
}

export default App

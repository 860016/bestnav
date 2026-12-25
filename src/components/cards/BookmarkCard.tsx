import { useState, useRef, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bookmark, Plus, X, Trash2, Upload, Search } from 'lucide-react'
import { useDataStore } from '../../stores/dataStore'

import { flipVariants } from './variants'

/** Favicon 缓存：将 favicon URL 映射为 base64 data URL，避免重复请求 */
const FAVICON_CACHE_KEY = 'favicon-cache-v1'
function getFaviconCache(): Record<string, string> {
  try {
    const raw = localStorage.getItem(FAVICON_CACHE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch { return {} }
}
function saveFaviconCache(cache: Record<string, string>) {
  try {
    localStorage.setItem(FAVICON_CACHE_KEY, JSON.stringify(cache))
  } catch { /* quota exceeded */ }
}

/** 获取缓存的 favicon，如果没有缓存则异步获取并缓存 */
const pendingRequests = new Map<string, Promise<string | null>>()
async function fetchAndCacheFavicon(url: string): Promise<string | null> {
  if (!url) return null
  const cache = getFaviconCache()
  if (cache[url]) return cache[url]

  // 防止并发重复请求
  if (pendingRequests.has(url)) return pendingRequests.get(url)!

  const promise = (async () => {
    try {
      const res = await fetch(url, { mode: 'no-cors', cache: 'force-cache' })
      const blob = await res.blob()
      return new Promise<string | null>((resolve) => {
        const reader = new FileReader()
        reader.onloadend = () => {
          const dataUrl = reader.result as string
          if (dataUrl && dataUrl.length < 50000) { // 不缓存过大的数据
            const c = getFaviconCache()
            c[url] = dataUrl
            saveFaviconCache(c)
            resolve(dataUrl)
          } else {
            resolve(url) // 回退到原始 URL
          }
        }
        reader.onerror = () => resolve(url)
        reader.readAsDataURL(blob)
      })
    } catch {
      return url // 回退到原始 URL
    } finally {
      pendingRequests.delete(url)
    }
  })()

  pendingRequests.set(url, promise)
  return promise
}

/** 解析 Netscape Bookmark HTML 文件 */
function parseBookmarkHtml(html: string): Array<{ title: string; url: string; favicon?: string }> {
  const results: Array<{ title: string; url: string; favicon?: string }> = []
  const regex = /<a[^>]+href="([^"]+)"[^>]*(?:icon="([^"]*)")?[^>]*>([^<]+)<\/a>/gi
  let match
  while ((match = regex.exec(html)) !== null) {
    const url = match[1]
    const favicon = match[2] || undefined
    const title = match[3].trim()
    if (url && title && (url.startsWith('http://') || url.startsWith('https://'))) {
      if (!favicon) {
        try {
          const host = new URL(url).hostname
          results.push({ title, url, favicon: `https://www.google.com/s2/favicons?domain=${host}&sz=32` })
        } catch {
          results.push({ title, url })
        }
      } else {
        results.push({ title, url, favicon })
      }
    }
  }
  return results
}

export function BookmarkCard() {
  const bookmarks = useDataStore((s) => s.bookmarks)
  const addBookmarkAction = useDataStore((s) => s.addBookmark)
  const removeBookmark = useDataStore((s) => s.removeBookmark)

  const [showAdd, setShowAdd] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [importStatus, setImportStatus] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [faviconCache, setFaviconCache] = useState<Record<string, string>>({})
  const [searchQuery, setSearchQuery] = useState('')

  // 书签数量超过阈值时使用搜索模式
  const BOOKMARK_THRESHOLD = 30
  const useSearchMode = bookmarks.length > BOOKMARK_THRESHOLD

  const filteredBookmarks = useMemo(() => {
    if (!searchQuery.trim()) return bookmarks
    const q = searchQuery.toLowerCase()
    return bookmarks.filter(b => b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q))
  }, [bookmarks, searchQuery])

  // 初始化时加载缓存
  useEffect(() => {
    setFaviconCache(getFaviconCache())
  }, [])

  // 为未缓存的书签 favicon 异步获取并缓存
  useEffect(() => {
    let cancelled = false
    const uncached = bookmarks.filter(b => b.favicon && !faviconCache[b.favicon])
    if (uncached.length === 0) return
    Promise.all(uncached.map(async (b) => {
      if (!b.favicon) return null
      const cached = await fetchAndCacheFavicon(b.favicon)
      return cached ? { key: b.favicon, value: cached } : null
    })).then(results => {
      if (cancelled) return
      const newEntries = results.filter(Boolean) as Array<{ key: string; value: string }>
      if (newEntries.length > 0) {
        setFaviconCache(prev => {
          const updated = { ...prev }
          for (const e of newEntries) updated[e.key] = e.value
          return updated
        })
      }
    })
    return () => { cancelled = true }
  }, [bookmarks]) // eslint-disable-line react-hooks/exhaustive-deps

  /** 收藏分组现在直接从书签数据生成，无需手动同步到 navigationStore */

  const addBookmark = () => {
    if (!newTitle.trim() || !newUrl.trim()) return
    
    let url = newUrl.trim()
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url
    }
    
    let favicon = ''
    try {
      favicon = `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=32`
    } catch {
      // ignore
    }
    
    addBookmarkAction({ title: newTitle.trim(), url, favicon })
    setNewTitle('')
    setNewUrl('')
    setShowAdd(false)
  }

  const deleteBookmark = (id: string) => {
    // 收藏分组直接从书签数据生成，删除书签后收藏自动同步
    removeBookmark(id)
  }

  const handleImportBookmarks = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const html = event.target?.result as string
      if (!html) return

      const parsed = parseBookmarkHtml(html)
      if (parsed.length === 0) {
        setImportStatus('未找到有效书签')
        setTimeout(() => setImportStatus(null), 3000)
        return
      }

      // 使用 getState 获取最新的 bookmarks 列表，避免闭包问题
      const currentBookmarks = useDataStore.getState().bookmarks
      let imported = 0
      for (const item of parsed) {
        // 避免重复导入
        const exists = currentBookmarks.some(b => b.url === item.url)
        if (!exists) {
          addBookmarkAction({ title: item.title, url: item.url, favicon: item.favicon })
          imported++
        }
      }

      setImportStatus(`成功导入 ${imported} 个书签${parsed.length - imported > 0 ? `，跳过 ${parsed.length - imported} 个重复` : ''}`)
      setTimeout(() => setImportStatus(null), 3000)
    }
    reader.readAsText(file)
    // 重置 input 以便再次选择同一文件
    e.target.value = ''
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      style={{ perspective: '1000px', height: '100%' }}
    >
      <AnimatePresence mode="wait">
        {!showAdd ? (
          <motion.div
            key="list"
            variants={flipVariants}
            initial="exitFront"
            animate="front"
            exit="exitFront"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2) 0%, rgba(251, 191, 36, 0.15) 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Bookmark style={{ width: '20px', height: '20px', color: '#f59e0b' }} />
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>书签</div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {bookmarks.length} 个书签
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowAdd(true)}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'rgba(245, 158, 11, 0.15)',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <Plus style={{ width: '16px', height: '16px', color: '#f59e0b' }} />
              </button>
              <button
                onClick={handleImportBookmarks}
                title="导入浏览器书签"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'rgba(6, 182, 212, 0.15)',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <Upload style={{ width: '16px', height: '16px', color: '#06b6d4' }} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".html,.htm"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, overflow: 'auto', minHeight: 0 }}>
              {importStatus && (
                <div style={{
                  padding: '6px 10px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  borderRadius: '6px',
                  fontSize: '11px',
                  color: '#10b981',
                  textAlign: 'center'
                }}>
                  {importStatus}
                </div>
              )}
              {useSearchMode && !showAdd && (
                <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <Search style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', width: '12px', height: '12px', color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`搜索 ${bookmarks.length} 个书签...`}
                      className="input"
                      style={{ fontSize: '11px', padding: '5px 8px 5px 26px', width: '100%' }}
                    />
                  </div>
                  <button
                    onClick={() => { setSearchQuery('') }}
                    style={{ padding: '4px 8px', background: 'var(--bg-surface)', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '10px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}
                  >
                    {searchQuery ? `筛选: ${filteredBookmarks.length}` : '全部'}
                  </button>
                </div>
              )}
              {bookmarks.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '16px', 
                  color: 'var(--text-muted)',
                  fontSize: '12px'
                }}>
                  暂无书签，点击右上角添加
                </div>
              ) : useSearchMode ? (
                filteredBookmarks.map((bookmark, index) => (
                  <motion.div
                    key={bookmark.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(index * 0.01, 0.3) }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '3px 6px',
                      background: 'var(--bg-surface)',
                      borderRadius: '6px'
                    }}
                  >
                    {bookmark.favicon ? (
                      <img src={faviconCache[bookmark.favicon] || bookmark.favicon} alt="" style={{ width: '12px', height: '12px', borderRadius: '2px', flexShrink: 0 }} loading="lazy" />
                    ) : (
                      <Bookmark style={{ width: '12px', height: '12px', color: 'var(--text-muted)', flexShrink: 0 }} />
                    )}
                    <a 
                      href={bookmark.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      style={{ 
                        flex: 1, 
                        fontSize: '11px', 
                        color: 'var(--text-primary)',
                        textDecoration: 'none',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {bookmark.title}
                    </a>
                    <button
                      onClick={(e) => { e.preventDefault(); deleteBookmark(bookmark.id); }}
                      style={{
                        padding: '2px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        opacity: 0.3,
                        flexShrink: 0
                      }}
                    >
                      <Trash2 style={{ width: '10px', height: '10px', color: 'var(--text-muted)' }} />
                    </button>
                  </motion.div>
                ))
              ) : (
                bookmarks.map((bookmark, index) => (
                  <motion.div
                    key={bookmark.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 8px',
                      background: 'var(--bg-surface)',
                      borderRadius: '8px'
                    }}
                  >
                    {bookmark.favicon ? (
                      <img src={faviconCache[bookmark.favicon] || bookmark.favicon} alt="" style={{ width: '14px', height: '14px', borderRadius: '3px', flexShrink: 0 }} loading="lazy" />
                    ) : (
                      <Bookmark style={{ width: '14px', height: '14px', color: 'var(--text-muted)', flexShrink: 0 }} />
                    )}
                    <a 
                      href={bookmark.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      style={{ 
                        flex: 1, 
                        fontSize: '12px', 
                        color: 'var(--text-primary)',
                        textDecoration: 'none',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {bookmark.title}
                    </a>
                    <button
                      onClick={(e) => { e.preventDefault(); deleteBookmark(bookmark.id); }}
                      style={{
                        padding: '2px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        opacity: 0.4,
                        flexShrink: 0
                      }}
                    >
                      <Trash2 style={{ width: '12px', height: '12px', color: 'var(--text-muted)' }} />
                    </button>
                  </motion.div>
                ))
              )}
              {useSearchMode && filteredBookmarks.length > 50 && (
                <div style={{ textAlign: 'center', padding: '4px', fontSize: '10px', color: 'var(--text-muted)' }}>
                  共 {filteredBookmarks.length} 个书签，可滚动查看全部
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="add"
            variants={flipVariants}
            initial="exitBack"
            animate="back"
            exit="exitBack"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexShrink: 0 }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>添加书签</span>
              <button
                onClick={() => setShowAdd(false)}
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  background: 'var(--bg-surface)',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X style={{ width: '14px', height: '14px', color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>标题</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="书签标题"
                  className="input"
                  style={{ fontSize: '12px', padding: '8px 10px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>网址</label>
                <input
                  type="text"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="input"
                  style={{ fontSize: '12px', padding: '8px 10px' }}
                />
              </div>
              <button
                onClick={addBookmark}
                disabled={!newTitle.trim() || !newUrl.trim()}
                style={{
                  padding: '10px',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'white',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  opacity: (!newTitle.trim() || !newUrl.trim()) ? 0.5 : 1
                }}
              >
                添加书签
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

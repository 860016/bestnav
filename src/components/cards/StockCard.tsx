import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TrendingUp, Plus, Trash2, Search, RefreshCw, X } from 'lucide-react'
import { useDataStore } from '../../stores/dataStore'
import { useStockCacheStore } from '../../stores/stockCacheStore'
import { searchStock } from '../../services/api'
import type { StockSearchResult } from '../../services/api'
import type { StockWatchItem } from '../../types'
import { flipVariants } from './variants'

export function StockCard() {
  const stockWatchList = useDataStore((s) => s.stockWatchList)
  const addStockWatch = useDataStore((s) => s.addStockWatch)
  const removeStockWatch = useDataStore((s) => s.removeStockWatch)
  const { quotes, fetchQuotes, loading } = useStockCacheStore()
  const [showAdd, setShowAdd] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [searchResults, setSearchResults] = useState<StockSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [searchDone, setSearchDone] = useState(false)

  const loadQuotes = useCallback(async () => {
    const symbols = stockWatchList.map(s => s.symbol)
    await fetchQuotes(symbols, true)
  }, [stockWatchList, fetchQuotes])

  useEffect(() => {
    const symbols = stockWatchList.map(s => s.symbol)
    fetchQuotes(symbols)
    const timer = setInterval(() => fetchQuotes(symbols), 30000)
    return () => clearInterval(timer)
  }, [stockWatchList, fetchQuotes])

  const handleSearch = useCallback(async () => {
    if (!searchKeyword.trim()) return
    setSearching(true)
    setSearchDone(false)
    try {
      const results = await searchStock(searchKeyword.trim())
      setSearchResults(results)
    } catch { /* ignore */ }
    finally {
      setSearching(false)
      setSearchDone(true)
    }
  }, [searchKeyword])

  const handleAddStock = (result: StockSearchResult) => {
    const item: StockWatchItem = {
      symbol: result.symbol,
      name: result.name,
      addedAt: Date.now(),
    }
    addStockWatch(item)
  }

  const getQuoteForSymbol = (symbol: string) => quotes.find(q => q.symbol === symbol)

  // 判断是否已添加
  const isAdded = (symbol: string) => stockWatchList.some(s => s.symbol === symbol)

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
            style={{ padding: '14px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <TrendingUp style={{ width: '14px', height: '14px', color: '#f59e0b' }} />
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>股票行情</span>
                {stockWatchList.length > 0 && (
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{stockWatchList.length}只</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  onClick={(e) => { e.stopPropagation(); loadQuotes(); }}
                  style={{
                    width: '26px', height: '26px', borderRadius: '7px',
                    background: 'var(--bg-surface)', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  }}
                >
                  <RefreshCw style={{ width: '11px', height: '11px', color: 'var(--text-muted)', animation: loading ? 'spin 1s linear infinite' : 'none' }} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowAdd(true); setSearchDone(false); setSearchResults([]); }}
                  style={{
                    width: '26px', height: '26px', borderRadius: '7px',
                    background: 'rgba(245, 158, 11, 0.15)', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  }}
                >
                  <Plus style={{ width: '11px', height: '11px', color: '#f59e0b' }} />
                </button>
              </div>
            </div>

            {/* Stock List */}
            <div style={{ flex: 1, overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {stockWatchList.length === 0 ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  <TrendingUp style={{ width: '20px', height: '20px', color: 'var(--text-muted)' }} />
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>点击 + 添加关注股票</span>
                </div>
              ) : (
                stockWatchList.map((item, index) => {
                  const quote = getQuoteForSymbol(item.symbol)
                  return (
                    <motion.div
                      key={item.symbol}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.02 }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '5px 7px', background: 'var(--bg-surface)', borderRadius: '7px',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.name}
                        </div>
                      </div>
                      {quote ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: quote.isUp ? '#ef4444' : quote.isDown ? '#10b981' : 'var(--text-primary)' }}>
                            {quote.current}
                          </span>
                          <span style={{ fontSize: '10px', fontWeight: 500, color: quote.isUp ? '#ef4444' : quote.isDown ? '#10b981' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                            {quote.isUp ? '▲' : quote.isDown ? '▼' : ''}{parseFloat(quote.changePercent) > 0 ? '+' : ''}{quote.changePercent}%
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)', flexShrink: 0 }}>--</span>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); removeStockWatch(item.symbol); }}
                        style={{ padding: '2px', background: 'transparent', border: 'none', cursor: 'pointer', opacity: 0.3, flexShrink: 0 }}
                      >
                        <Trash2 style={{ width: '9px', height: '9px', color: 'var(--text-muted)' }} />
                      </button>
                    </motion.div>
                  )
                })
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
            style={{ padding: '14px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>添加股票</span>
              <button
                onClick={() => { setShowAdd(false); setSearchResults([]); setSearchKeyword(''); setSearchDone(false); }}
                style={{
                  width: '26px', height: '26px', borderRadius: '7px',
                  background: 'var(--bg-surface)', border: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <X style={{ width: '13px', height: '13px', color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: '5px', marginBottom: '4px' }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <Search style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', width: '12px', height: '12px', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => { setSearchKeyword(e.target.value); setSearchDone(false); }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="名称或代码(如600519)"
                  className="input"
                  style={{ fontSize: '11px', padding: '7px 8px 7px 26px' }}
                />
              </div>
              <button
                onClick={handleSearch}
                disabled={searching || !searchKeyword.trim()}
                style={{
                  padding: '7px 12px', borderRadius: '7px',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  border: 'none', color: 'white', fontSize: '11px', fontWeight: 500,
                  cursor: searching ? 'not-allowed' : 'pointer',
                  opacity: searching || !searchKeyword.trim() ? 0.5 : 1,
                }}
              >
                {searching ? '...' : '搜索'}
              </button>
            </div>

            <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginBottom: '4px' }}>
              支持：6位数字(A股)、hk+数字(港股)、gb_代码(美股)
            </div>

            <div style={{ flex: 1, overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {searchResults.length > 0 ? (
                searchResults.map((result) => {
                  const added = isAdded(result.symbol)
                  return (
                    <div
                      key={result.symbol}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '5px 7px', background: 'var(--bg-surface)', borderRadius: '7px',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)' }}>{result.name}</div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{result.symbol} · {result.type}</div>
                      </div>
                      <button
                        onClick={() => !added && handleAddStock(result)}
                        disabled={added}
                        style={{
                          padding: '3px 8px', borderRadius: '5px',
                          background: added ? 'var(--bg-surface)' : 'rgba(245, 158, 11, 0.15)',
                          border: 'none', cursor: added ? 'default' : 'pointer',
                          fontSize: '10px', color: added ? 'var(--text-muted)' : '#f59e0b',
                          flexShrink: 0,
                        }}
                      >
                        {added ? '已添加' : '添加'}
                      </button>
                    </div>
                  )
                })
              ) : searchDone ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <Search style={{ width: '16px', height: '16px', color: 'var(--text-muted)' }} />
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>未找到相关股票</span>
                  <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>试试直接输入6位股票代码</span>
                </div>
              ) : (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                    输入关键词或股票代码后搜索
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

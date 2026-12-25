import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigationStore } from '../stores/navigationStore'
import { healthCheck } from '../services/api'

const CHECK_INTERVAL = 5 * 60 * 1000 // 5 分钟

export function useHealthCheck(isAuthenticated: boolean) {
  const items = useNavigationStore((s) => s.items)
  const [onlineStatus, setOnlineStatus] = useState<Record<string, boolean>>({})
  const [isChecking, setIsChecking] = useState(false)
  const lastCheckRef = useRef<number>(0)
  // 用 ref 存储 items，避免 items 引用变化导致 runCheck 重建
  const itemsRef = useRef(items)
  itemsRef.current = items

  const runCheck = useCallback(async () => {
    const currentItems = itemsRef.current
    if (!isAuthenticated || currentItems.length === 0) return

    const urls = currentItems
      .map((item) => item.intranetUrl || item.publicUrl)
      .filter((url): url is string => !!url)

    if (urls.length === 0) return

    setIsChecking(true)
    try {
      const results = await healthCheck(urls)
      const statusMap: Record<string, boolean> = {}
      for (const r of results) {
        statusMap[r.url] = r.online
      }
      // 将 URL 状态映射回 item id（支持多 item 共享同 URL）
      const itemStatus: Record<string, boolean> = {}
      for (const item of currentItems) {
        const url = item.intranetUrl || item.publicUrl
        if (url && url in statusMap) {
          itemStatus[item.id] = statusMap[url]
        }
      }
      setOnlineStatus(itemStatus)
      lastCheckRef.current = Date.now()
    } catch {
      // 静默失败
    } finally {
      setIsChecking(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    // 首次加载延迟 10 秒执行（避免与其他初始化请求竞争）
    const initTimer = setTimeout(runCheck, 10000)
    const interval = setInterval(runCheck, CHECK_INTERVAL)
    return () => {
      clearTimeout(initTimer)
      clearInterval(interval)
    }
  }, [runCheck])

  return { onlineStatus, isChecking, refresh: runCheck }
}

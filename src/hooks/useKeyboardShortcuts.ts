import { useEffect, useCallback } from 'react'

interface KeyboardShortcut {
  key: string
  ctrl?: boolean
  meta?: boolean
  shift?: boolean
  alt?: boolean
  callback: () => void
  description?: string
}

export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]) {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
    
    for (const shortcut of shortcuts) {
      const ctrlMatch = shortcut.ctrl
        ? (isMac ? event.metaKey : event.ctrlKey)
        : (isMac ? !event.metaKey : !event.ctrlKey)
      const metaMatch = shortcut.meta
        ? event.metaKey
        : !event.metaKey
      const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey
      const altMatch = shortcut.alt ? event.altKey : !event.altKey
      const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase()
      
      if (ctrlMatch && metaMatch && shiftMatch && altMatch && keyMatch) {
        event.preventDefault()
        shortcut.callback()
        return
      }
    }
  }, [shortcuts])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
}

export function useGlobalShortcuts(onSearch: () => void, onAdd?: () => void, onSettings?: () => void) {
  useKeyboardShortcuts([
    {
      key: 'k',
      ctrl: true,
      callback: onSearch,
      description: '打开搜索'
    },
    {
      key: 'n',
      ctrl: true,
      callback: () => onAdd?.(),
      description: '添加卡片'
    },
    {
      key: ',',
      ctrl: true,
      callback: () => onSettings?.(),
      description: '打开设置'
    }
  ])
}

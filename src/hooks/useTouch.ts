import { useState, useCallback } from 'react'

interface UseTouchProps {
  onTap?: () => void
  onLongPress?: () => void
  onSwipe?: (direction: 'left' | 'right' | 'up' | 'down') => void
  longPressDelay?: number
  swipeThreshold?: number
}

export function useTouch({
  onTap,
  onLongPress,
  onSwipe,
  longPressDelay = 500,
  swipeThreshold = 50
}: UseTouchProps) {
  const [touchStart, setTouchStart] = useState<{ x: number; y: number; time: number } | null>(null)
  const [longPressTimer, setLongPressTimer] = useState<ReturnType<typeof setTimeout> | null>(null)

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0]
    setTouchStart({ x: touch.clientX, y: touch.clientY, time: Date.now() })
    
    if (onLongPress) {
      const timer = setTimeout(() => {
        onLongPress()
      }, longPressDelay)
      setLongPressTimer(timer)
    }
  }, [onLongPress, longPressDelay])

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const touch = e.changedTouches[0]
    const endTime = Date.now()
    
    if (touchStart) {
      const deltaX = Math.abs(touch.clientX - touchStart.x)
      const deltaY = Math.abs(touch.clientY - touchStart.y)
      const deltaTime = endTime - touchStart.time
      
      if (deltaX < 10 && deltaY < 10 && deltaTime < 200) {
        onTap?.()
      }
      if (Math.abs(deltaX) > swipeThreshold || Math.abs(deltaY) > swipeThreshold) {
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
          onSwipe?.(deltaX > 0 ? 'right' : 'left')
        } else {
          onSwipe?.(deltaY > 0 ? 'down' : 'up')
        }
      }
    }
    
    if (longPressTimer) {
      clearTimeout(longPressTimer)
    }
    
    setTouchStart(null)
  }, [onTap, onSwipe, swipeThreshold, touchStart, longPressTimer])

  const handleTouchCancel = useCallback(() => {
    if (longPressTimer) {
      clearTimeout(longPressTimer)
    }
    setTouchStart(null)
  }, [longPressTimer])

  return {
    onTouchStart: handleTouchStart,
    onTouchEnd: handleTouchEnd,
    onTouchCancel: handleTouchCancel
  }
}

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Sun, Moon } from 'lucide-react'
import { flipVariants } from './variants'

const LUNAR_MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月']
const LUNAR_DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']

export function DateTimeCard() {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [showCalendar, setShowCalendar] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formatDateShort = (date: Date) => {
    const month = date.getMonth() + 1
    const day = date.getDate()
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekDay = weekDays[date.getDay()]
    return `${month}月${day}日 ${weekDay}`
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    })
  }

  const getLunarDate = () => {
    const lunarMonth = LUNAR_MONTHS[currentTime.getMonth()]
    const lunarDay = LUNAR_DAYS[(currentTime.getDate() - 1) % 30]
    return `${lunarMonth}${lunarDay}`
  }

  const getDaysUntilWeekend = () => {
    const day = currentTime.getDay()
    if (day === 0) return 0
    if (day === 6) return 0
    return 6 - day
  }

  const getGreeting = () => {
    const hour = currentTime.getHours()
    if (hour < 6) return { text: '夜深了', icon: Moon, color: '#8b5cf6' }
    if (hour < 9) return { text: '早上好', icon: Sun, color: '#f59e0b' }
    if (hour < 12) return { text: '上午好', icon: Sun, color: '#f59e0b' }
    if (hour < 14) return { text: '中午好', icon: Sun, color: '#f59e0b' }
    if (hour < 18) return { text: '下午好', icon: Sun, color: '#10b981' }
    if (hour < 22) return { text: '晚上好', icon: Moon, color: '#06b6d4' }
    return { text: '夜深了', icon: Moon, color: '#8b5cf6' }
  }

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startDay = firstDay.getDay()
    return { daysInMonth, startDay }
  }

  const renderCalendar = () => {
    const { daysInMonth, startDay } = getDaysInMonth(calendarMonth)
    const days = []
    const today = new Date()
    const isCurrentMonth = calendarMonth.getMonth() === today.getMonth() && calendarMonth.getFullYear() === today.getFullYear()

    for (let i = 0; i < startDay; i++) {
      days.push(<div key={`empty-${i}`} style={{ width: '28px', height: '22px' }} />)
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const isToday = isCurrentMonth && day === today.getDate()
      days.push(
        <div
          key={day}
          style={{
            width: '28px',
            height: '22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            borderRadius: '6px',
            fontWeight: isToday ? 600 : 400,
            color: isToday ? 'var(--accent)' : 'var(--text-secondary)',
            background: isToday ? 'rgba(16, 185, 129, 0.15)' : 'transparent'
          }}
        >
          {day}
        </div>
      )
    }

    return days
  }

  const prevMonth = () => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))
  }

  const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']
  const greeting = getGreeting()
  const GreetingIcon = greeting.icon
  const daysUntilWeekend = getDaysUntilWeekend()

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      onClick={() => setShowCalendar(!showCalendar)}
      style={{ cursor: 'pointer', perspective: '1000px', height: '100%' }}
    >
      <AnimatePresence mode="wait">
        {!showCalendar ? (
          <motion.div
            key="time"
            variants={flipVariants}
            initial="exitFront"
            animate="front"
            exit="exitFront"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '14px',
                background: `linear-gradient(135deg, ${greeting.color}20 0%, ${greeting.color}10 100%)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <GreetingIcon style={{ width: '22px', height: '22px', color: greeting.color }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: '32px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  letterSpacing: '0.02em'
                }}>
                  {formatTime(currentTime)}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  <span style={{ fontSize: '13px', color: greeting.color, fontWeight: 500 }}>{greeting.text}</span>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatDateShort(currentTime)}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', flex: 1, alignContent: 'center' }}>
              <div style={{ padding: '12px', background: 'var(--bg-surface)', borderRadius: '10px', textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>农历</div>
                <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>{getLunarDate()}</div>
              </div>
              <div style={{ padding: '12px', background: 'var(--bg-surface)', borderRadius: '10px', textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>距周末</div>
                <div style={{ fontSize: '14px', fontWeight: 500, color: daysUntilWeekend === 0 ? '#10b981' : 'var(--text-primary)' }}>
                  {daysUntilWeekend === 0 ? '已周末' : `${daysUntilWeekend}天`}
                </div>
              </div>
              <div style={{ padding: '12px', background: 'var(--bg-surface)', borderRadius: '10px', textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>今年进度</div>
                <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                  {Math.floor((currentTime.getMonth() * 30 + currentTime.getDate()) / 3.65)}%
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="calendar"
            variants={flipVariants}
            initial="exitBack"
            animate="back"
            exit="exitBack"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <button
                onClick={(e) => { e.stopPropagation(); prevMonth(); }}
                style={{ background: 'var(--bg-surface)', border: 'none', borderRadius: '6px', padding: '4px', cursor: 'pointer' }}
              >
                <ChevronLeft style={{ width: '16px', height: '16px', color: 'var(--text-secondary)' }} />
              </button>
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                {calendarMonth.getFullYear()}年 {monthNames[calendarMonth.getMonth()]}
              </span>
              <button
                onClick={(e) => { e.stopPropagation(); nextMonth(); }}
                style={{ background: 'var(--bg-surface)', border: 'none', borderRadius: '6px', padding: '4px', cursor: 'pointer' }}
              >
                <ChevronRight style={{ width: '16px', height: '16px', color: 'var(--text-secondary)' }} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '4px' }}>
              {weekDays.map((day) => (
                <div key={day} style={{ textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)', fontWeight: 500 }}>
                  {day}
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', flex: 1 }}>
              {renderCalendar()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

import { describe, it, expect } from 'vitest'
import { getStatusColor, formatUptime } from '../hooks/useSystemStatus'

describe('getStatusColor', () => {
  it('returns green for values below 50', () => {
    expect(getStatusColor(0)).toBe('#10b981')
    expect(getStatusColor(25)).toBe('#10b981')
    expect(getStatusColor(49.9)).toBe('#10b981')
  })

  it('returns yellow for values 50-79', () => {
    expect(getStatusColor(50)).toBe('#f59e0b')
    expect(getStatusColor(65)).toBe('#f59e0b')
    expect(getStatusColor(79.9)).toBe('#f59e0b')
  })

  it('returns red for values 80 and above', () => {
    expect(getStatusColor(80)).toBe('#ef4444')
    expect(getStatusColor(95)).toBe('#ef4444')
    expect(getStatusColor(100)).toBe('#ef4444')
  })
})

describe('formatUptime', () => {
  it('formats days and hours in Chinese', () => {
    expect(formatUptime(86400, 'zh')).toBe('1天 0小时')
    expect(formatUptime(90000, 'zh')).toBe('1天 1小时')
    expect(formatUptime(172800, 'zh')).toBe('2天 0小时')
  })

  it('formats hours only in Chinese', () => {
    expect(formatUptime(3600, 'zh')).toBe('1小时')
    expect(formatUptime(7200, 'zh')).toBe('2小时')
  })

  it('formats minutes only in Chinese', () => {
    expect(formatUptime(60, 'zh')).toBe('1分钟')
    expect(formatUptime(180, 'zh')).toBe('3分钟')
  })

  it('formats days and hours in English', () => {
    expect(formatUptime(86400, 'en')).toBe('1d 0h')
    expect(formatUptime(90000, 'en')).toBe('1d 1h')
  })

  it('formats hours and minutes in English', () => {
    expect(formatUptime(3600, 'en')).toBe('1h 0m')
    expect(formatUptime(7260, 'en')).toBe('2h 1m')
  })

  it('formats minutes only in English', () => {
    expect(formatUptime(60, 'en')).toBe('1m')
    expect(formatUptime(180, 'en')).toBe('3m')
  })
})

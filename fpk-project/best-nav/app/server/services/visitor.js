import fs from 'fs/promises'
import path from 'path'
import { logger } from '../utils/logger.js'

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data')
const VISITOR_FILE = path.join(DATA_DIR, 'visitors.json')
const MAX_VISITORS = 1000

// 内存缓存
let visitors = []
let loaded = false

async function loadVisitors() {
  if (loaded) return
  try {
    const raw = await fs.readFile(VISITOR_FILE, 'utf8')
    visitors = JSON.parse(raw)
  } catch {
    visitors = []
  }
  loaded = true
}

async function saveVisitors() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true })
    await fs.writeFile(VISITOR_FILE, JSON.stringify(visitors, null, 2), 'utf8')
  } catch (e) {
    logger.error({ err: e.message }, 'Failed to save visitor data')
  }
}

/**
 * 记录一次访问
 * @param {{ ip: string, userAgent?: string, path?: string }} entry
 */
export async function recordVisit(entry) {
  await loadVisitors()

  const now = Date.now()
  const today = new Date(now).toISOString().slice(0, 10)

  // 查找是否已有该 IP 的记录
  const existing = visitors.find(v => v.ip === entry.ip)

  if (existing) {
    existing.visitCount += 1
    existing.lastVisit = now
    existing.userAgent = entry.userAgent || existing.userAgent
    existing.lastPath = entry.path || existing.lastPath
  } else {
    visitors.push({
      ip: entry.ip,
      firstVisit: now,
      lastVisit: now,
      visitCount: 1,
      userAgent: entry.userAgent || '',
      lastPath: entry.path || '/',
    })
  }

  // 限制数量
  if (visitors.length > MAX_VISITORS) {
    visitors.sort((a, b) => b.lastVisit - a.lastVisit)
    visitors = visitors.slice(0, MAX_VISITORS)
  }

  await saveVisitors()

  // 计算统计
  const totalVisits = visitors.reduce((sum, v) => sum + v.visitCount, 0)
  const todayVisitors = visitors.filter(v => new Date(v.lastVisit).toISOString().slice(0, 10) === today)
  const todayVisits = todayVisitors.reduce((sum, v) => sum + v.visitCount, 0)

  return {
    totalVisits,
    todayVisits,
    totalUniqueVisitors: visitors.length,
    todayUniqueVisitors: todayVisitors.length,
  }
}

/**
 * 获取访客统计
 */
export async function getVisitorStats() {
  await loadVisitors()

  const now = Date.now()
  const today = new Date(now).toISOString().slice(0, 10)

  const totalVisits = visitors.reduce((sum, v) => sum + v.visitCount, 0)
  const todayVisitors = visitors.filter(v => new Date(v.lastVisit).toISOString().slice(0, 10) === today)
  const todayVisits = todayVisitors.reduce((sum, v) => sum + v.visitCount, 0)

  return {
    totalVisits,
    todayVisits,
    totalUniqueVisitors: visitors.length,
    todayUniqueVisitors: todayVisitors.length,
  }
}

/**
 * 获取访客列表
 */
export async function getVisitorList(limit = 50) {
  await loadVisitors()
  return visitors
    .sort((a, b) => b.lastVisit - a.lastVisit)
    .slice(0, limit)
}

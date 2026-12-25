import fs from 'fs/promises'
import path from 'path'
import { logger } from '../utils/logger.js'

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data')
const ACTIVITY_FILE = path.join(DATA_DIR, 'activity.json')
const MAX_ACTIVITIES = 200

// 内存缓存
let activities = []
let loaded = false

async function loadActivities() {
  if (loaded) return
  try {
    const raw = await fs.readFile(ACTIVITY_FILE, 'utf8')
    activities = JSON.parse(raw)
  } catch (e) {
    logger.warn({ err: e.message }, 'Failed to load activity log, starting fresh')
    activities = []
  }
  loaded = true
}

async function saveActivities() {
  try {
    await fs.writeFile(ACTIVITY_FILE, JSON.stringify(activities, null, 2), 'utf8')
  } catch (e) {
    logger.error({ err: e.message }, 'Failed to save activity log')
  }
}

/**
 * 追加一条活动记录
 * @param {{ type: string, title: string, detail?: string, status?: string }} entry
 */
export function appendActivity(entry) {
  loadActivities()
  const record = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: entry.type,
    title: entry.title,
    detail: entry.detail || '',
    status: entry.status || 'info',
    timestamp: Date.now(),
  }
  activities.unshift(record)
  // 保留最近 MAX_ACTIVITIES 条
  if (activities.length > MAX_ACTIVITIES) {
    activities = activities.slice(0, MAX_ACTIVITIES)
  }
  saveActivities()
  return record
}

/**
 * 获取活动记录
 * @param {{ limit?: number, type?: string }} options
 */
export function getActivities(options = {}) {
  loadActivities()
  const { limit = 50, type } = options
  let result = activities
  if (type) {
    result = result.filter(a => a.type === type)
  }
  return result.slice(0, limit)
}

/**
 * 清除所有活动记录
 */
export function clearActivities() {
  activities = []
  saveActivities()
}

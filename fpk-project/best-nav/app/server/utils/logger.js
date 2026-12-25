import pino from 'pino'
import path from 'path'
import fs from 'fs'

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data')
const LOG_DIR = path.join(DATA_DIR, 'logs')
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true })
}

const MAX_LOG_SIZE = 10 * 1024 * 1024  // 10MB
const MAX_LOG_FILES = 5

const targets = []

// 控制台输出
if (process.env.NODE_ENV !== 'production') {
  targets.push({
    target: 'pino-pretty',
    options: { colorize: true, translateTime: 'SYS:standard' },
    level: process.env.LOG_LEVEL || 'info',
  })
} else {
  targets.push({
    target: 'pino/file',
    options: { destination: 1 },  // stdout
    level: process.env.LOG_LEVEL || 'info',
  })
}

// 文件输出（带轮转）
targets.push({
  target: 'pino/file',
  options: {
    destination: path.join(LOG_DIR, 'app.log'),
    mkdir: true,
    sync: false,
  },
  level: process.env.LOG_LEVEL || 'info',
})

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: { targets },
})

/**
 * 简易日志轮转：检查日志文件大小，超过阈值则重命名归档
 * 应在服务启动时调用一次
 */
export function rotateLogs() {
  const logFile = path.join(LOG_DIR, 'app.log')
  try {
    if (!fs.existsSync(logFile)) return
    const stat = fs.statSync(logFile)
    if (stat.size < MAX_LOG_SIZE) return

    // 归档当前日志
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const archiveFile = path.join(LOG_DIR, `app-${timestamp}.log`)
    fs.renameSync(logFile, archiveFile)

    // 清理旧归档
    const files = fs.readdirSync(LOG_DIR)
    const archives = files
      .filter(f => f.startsWith('app-') && f.endsWith('.log'))
      .sort()
    while (archives.length > MAX_LOG_FILES) {
      const toDelete = archives.shift()
      fs.unlinkSync(path.join(LOG_DIR, toDelete))
    }
  } catch {
    // 日志轮转失败不应阻止服务启动
  }
}

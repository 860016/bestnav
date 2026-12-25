import fs from 'fs'
import path from 'path'
import { readJsonFile, writeJsonFile, DATA_DIR } from '../utils/storage.js'
import { logger } from '../utils/logger.js'

const BACKUP_DIR = path.join(DATA_DIR, 'backups')
const MAX_BACKUPS = 7  // 保留最近 7 份备份
const AUTO_BACKUP_INTERVAL = 24 * 60 * 60 * 1000 // 每 24 小时自动备份

// 确保备份目录存在
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true })
}

/**
 * 执行数据备份
 */
export async function createBackup() {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const files = ['auth.json', 'userdata.json', '.jwt_secret']
    const backupData = {}

    for (const file of files) {
      const data = await readJsonFile(file, null)
      if (data !== null) {
        backupData[file] = data
      }
    }

    const backupFile = path.join(BACKUP_DIR, `backup-${timestamp}.json`)
    await fs.promises.writeFile(backupFile, JSON.stringify(backupData, null, 2), 'utf8')
    logger.info({ file: backupFile }, 'Backup created')

    // 清理旧备份
    await cleanOldBackups()

    return { success: true, file: backupFile }
  } catch (error) {
    logger.error({ err: error.message }, 'Backup failed')
    return { success: false, error: error.message }
  }
}

/**
 * 清理旧备份，只保留最近 MAX_BACKUPS 份
 */
async function cleanOldBackups() {
  try {
    const files = await fs.promises.readdir(BACKUP_DIR)
    const backups = files
      .filter(f => f.startsWith('backup-') && f.endsWith('.json'))
      .sort()
      .reverse()  // 最新的在前

    if (backups.length > MAX_BACKUPS) {
      const toDelete = backups.slice(MAX_BACKUPS)
      for (const file of toDelete) {
        await fs.promises.unlink(path.join(BACKUP_DIR, file))
        logger.debug({ file }, 'Old backup deleted')
      }
    }
  } catch (error) {
    logger.error({ err: error.message }, 'Clean old backups failed')
  }
}

/**
 * 从备份恢复
 */
export async function restoreBackup(backupFilename) {
  try {
    const backupPath = path.join(BACKUP_DIR, backupFilename)
    const raw = await fs.promises.readFile(backupPath, 'utf8')
    const backupData = JSON.parse(raw)

    for (const [filename, data] of Object.entries(backupData)) {
      await writeJsonFile(filename, data)
    }

    logger.info({ backup: backupFilename }, 'Backup restored')
    return { success: true }
  } catch (error) {
    logger.error({ err: error.message }, 'Restore failed')
    return { success: false, error: error.message }
  }
}

/**
 * 列出所有备份
 */
export async function listBackups() {
  try {
    const files = await fs.promises.readdir(BACKUP_DIR)
    return files
      .filter(f => f.startsWith('backup-') && f.endsWith('.json'))
      .sort()
      .reverse()
      .map(f => {
        const stat = fs.statSync(path.join(BACKUP_DIR, f))
        return { filename: f, size: stat.size, createdAt: stat.mtimeMs }
      })
  } catch {
    return []
  }
}

/**
 * 校验 JSON 文件完整性
 */
export async function verifyDataIntegrity() {
  const files = ['auth.json', 'userdata.json']
  const results = []

  for (const file of files) {
    const filePath = path.join(DATA_DIR, file)
    try {
      const raw = await fs.promises.readFile(filePath, 'utf8')
      const parsed = JSON.parse(raw)
      results.push({ file, valid: true, keys: Object.keys(parsed) })
    } catch (err) {
      results.push({ file, valid: false, error: err.message })
      // 首次启动文件不存在是正常情况，用 info 而非 warn
      if (err.code === 'ENOENT') {
        logger.info({ file }, 'Data file not found (first startup), will be created on demand')
      } else {
        logger.warn({ file, err: err.message }, 'Data integrity check failed')
      }
    }
  }

  return results
}

// ── 定时自动备份 ──────────────────────────────────────────
let autoBackupTimer = null

export function startAutoBackup() {
  // 启动时立即备份一次
  createBackup().catch(err => logger.error({ err: err.message }, 'Initial auto-backup failed'))

  autoBackupTimer = setInterval(async () => {
    try {
      await createBackup()
    } catch (err) {
      logger.error({ err: err.message }, 'Auto-backup failed')
    }
  }, AUTO_BACKUP_INTERVAL)

  logger.info({ intervalHours: AUTO_BACKUP_INTERVAL / 3600000 }, 'Auto-backup scheduled')
}

export function stopAutoBackup() {
  if (autoBackupTimer) {
    clearInterval(autoBackupTimer)
    autoBackupTimer = null
  }
}

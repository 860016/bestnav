import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { readJsonFileSync, writeJsonFileSync, readJsonFile, writeJsonFile } from '../utils/storage.js'
import { logger } from '../utils/logger.js'

// ── JWT Secret: persist across restarts ────────────────────
const INSECURE_DEFAULTS = ['best-nav-secret-change-me', 'secret', 'jwt-secret', 'changeme', 'your-secret-key']

function loadOrCreateJwtSecret() {
  if (process.env.JWT_SECRET) {
    // 检测是否为已知的不安全默认值
    if (INSECURE_DEFAULTS.includes(process.env.JWT_SECRET)) {
      logger.fatal('检测到不安全的 JWT_SECRET 环境变量，拒绝启动。请设置一个强随机密钥或留空让系统自动生成。')
      process.exit(1)
    }
    return process.env.JWT_SECRET
  }

  try {
    const existing = readJsonFileSync('.jwt_secret', null)
    if (existing && existing.secret) return existing.secret
  } catch { /* first run */ }

  const secret = crypto.randomBytes(32).toString('hex')
  writeJsonFileSync('.jwt_secret', { secret, createdAt: Date.now() })
  logger.info('JWT secret generated and persisted')
  return secret
}

export const JWT_SECRET = loadOrCreateJwtSecret()
export const JWT_EXPIRES = '24h'

// ── Auth data ─────────────────────────────────────────────

export async function loadAuthData() {
  const data = await readJsonFile('auth.json', null)
  if (data && data.passwordHash) return data
  // First run — use fixed initial password
  const defaultData = {
    username: 'admin',
    passwordHash: bcrypt.hashSync('admin123', 10),
    isFirstLogin: true,
    createdAt: Date.now()
  }
  await writeJsonFile('auth.json', defaultData)
  logger.warn('========================================')
  logger.warn('首次启动！初始管理员账号信息：')
  logger.warn('  用户名: admin')
  logger.warn('  密码: admin123')
  logger.warn('请登录后立即修改密码！')
  logger.warn('========================================')
  return defaultData
}

export async function saveAuthData(data) {
  await writeJsonFile('auth.json', data)
}

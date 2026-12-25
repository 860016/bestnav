import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import { JWT_SECRET, JWT_EXPIRES, loadAuthData, saveAuthData } from '../services/auth.js'
import { authenticateToken } from '../middleware/auth.js'
import { validate, loginSchema, changePasswordSchema } from '../middleware/validator.js'
import { logger } from '../utils/logger.js'

const router = Router()

// ── Login attempt tracking (per-IP) ──────────────────────
const loginAttempts = new Map() // ip → { count, lockedUntil, captchaRequired }

function getAttemptInfo(ip) {
  return loginAttempts.get(ip) || { count: 0, lockedUntil: 0, captchaRequired: false }
}

function recordFailedAttempt(ip) {
  const info = getAttemptInfo(ip)
  info.count += 1
  // 3次失败后要求验证码
  if (info.count >= 3) info.captchaRequired = true
  // 6次失败后锁定15分钟
  if (info.count >= 6) info.lockedUntil = Date.now() + 15 * 60 * 1000
  loginAttempts.set(ip, info)
  return info
}

function resetAttempts(ip) {
  loginAttempts.delete(ip)
}

// 清理过期记录（每10分钟）
setInterval(() => {
  const now = Date.now()
  for (const [ip, info] of loginAttempts) {
    if (info.lockedUntil && info.lockedUntil < now) loginAttempts.delete(ip)
  }
}, 10 * 60 * 1000)

// ── Rate limiter for login (global fallback) ──────────────
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: '登录尝试次数过多，请15分钟后再试' },
  standardHeaders: true,
  legacyHeaders: false,
})

// ── Simple math captcha ───────────────────────────────────
const captchaStore = new Map() // id → { answer, expires }

function generateCaptcha() {
  const a = Math.floor(Math.random() * 20) + 1
  const b = Math.floor(Math.random() * 20) + 1
  const ops = ['+', '-', '×']
  const op = ops[Math.floor(Math.random() * 3)]
  let answer
  let question
  switch (op) {
    case '+': answer = a + b; question = `${a} + ${b} = ?`; break
    case '-': answer = a - b; question = `${a} - ${b} = ?`; break
    case '×': answer = a * b; question = `${a} × ${b} = ?`; break
  }
  const id = crypto.randomUUID()
  captchaStore.set(id, { answer, expires: Date.now() + 5 * 60 * 1000 })
  return { id, question }
}

function verifyCaptcha(id, userInput) {
  const captcha = captchaStore.get(id)
  if (!captcha) return false
  captchaStore.delete(id)
  if (Date.now() > captcha.expires) return false
  return parseInt(userInput, 10) === captcha.answer
}

// 清理过期验证码（每5分钟）
setInterval(() => {
  const now = Date.now()
  for (const [id, c] of captchaStore) {
    if (now > c.expires) captchaStore.delete(id)
  }
}, 5 * 60 * 1000)

// ── Get login state (captcha required? locked?) ──────────
router.get('/login-state', (req, res) => {
  const ip = req.ip
  const info = getAttemptInfo(ip)
  const now = Date.now()
  res.json({
    captchaRequired: info.captchaRequired,
    locked: info.lockedUntil > now,
    lockRemaining: info.lockedUntil > now ? Math.ceil((info.lockedUntil - now) / 1000) : 0,
    failedCount: info.count,
  })
})

// ── Get captcha ───────────────────────────────────────────
router.get('/captcha', (req, res) => {
  const { id, question } = generateCaptcha()
  res.json({ id, question })
})

// ── Login ─────────────────────────────────────────────────
/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: 用户登录
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password]
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: 登录成功，返回 JWT token
 *       401:
 *         description: 用户名或密码错误
 *       429:
 *         description: 登录尝试次数过多
 */
router.post('/login', loginLimiter, validate(loginSchema), async (req, res) => {
  try {
    const ip = req.ip
    const attemptInfo = getAttemptInfo(ip)

    // 检查是否被锁定
    if (attemptInfo.lockedUntil && attemptInfo.lockedUntil > Date.now()) {
      const remaining = Math.ceil((attemptInfo.lockedUntil - Date.now()) / 1000)
      logger.warn({ ip }, `Login locked for ${remaining}s`)
      return res.status(429).json({ error: `登录已锁定，请${Math.ceil(remaining / 60)}分钟后再试`, locked: true, lockRemaining: remaining })
    }

    // 检查是否需要验证码
    if (attemptInfo.captchaRequired) {
      const { captchaId, captchaAnswer } = req.body
      if (!captchaId || !captchaAnswer || !verifyCaptcha(captchaId, captchaAnswer)) {
        return res.status(400).json({ error: '验证码错误，请重试', captchaRequired: true })
      }
    }

    const { username, password } = req.body

    const authData = await loadAuthData()

    if (username !== authData.username) {
      const info = recordFailedAttempt(ip)
      logger.warn({ username, ip }, 'Login failed: wrong username')
      return res.status(401).json({ error: '用户名或密码错误', captchaRequired: info.captchaRequired, failedCount: info.count })
    }

    const valid = await bcrypt.compare(password, authData.passwordHash)
    if (!valid) {
      const info = recordFailedAttempt(ip)
      logger.warn({ username, ip }, 'Login failed: wrong password')
      return res.status(401).json({ error: '用户名或密码错误', captchaRequired: info.captchaRequired, failedCount: info.count })
    }

    // 登录成功，重置计数
    resetAttempts(ip)

    const token = jwt.sign(
      { username: authData.username, role: 'admin' },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    )

    authData.lastLogin = Date.now()
    await saveAuthData(authData)

    logger.info({ username }, 'Login successful')
    res.json({
      token,
      username: authData.username,
      isFirstLogin: authData.isFirstLogin
    })
  } catch (error) {
    logger.error({ err: error.message }, 'Login error')
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// ── Change password ────────────────────────────────────────
router.post('/change-password', authenticateToken, validate(changePasswordSchema), async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body

    const authData = await loadAuthData()
    const valid = await bcrypt.compare(oldPassword, authData.passwordHash)
    if (!valid) {
      return res.status(401).json({ error: '原密码错误' })
    }

    authData.passwordHash = await bcrypt.hash(newPassword, 10)
    authData.isFirstLogin = false
    await saveAuthData(authData)

    // Issue new token
    const token = jwt.sign(
      { username: authData.username, role: 'admin' },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    )

    logger.info({ username: authData.username }, 'Password changed')
    res.json({ success: true, token })
  } catch (error) {
    logger.error({ err: error.message }, 'Change password error')
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// ── Verify token ───────────────────────────────────────────
router.get('/verify', authenticateToken, (req, res) => {
  res.json({ valid: true })
})

export default router

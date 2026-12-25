import express from 'express'
import cors from 'cors'
import http from 'http'
import fs from 'fs'
import path from 'path'
import { authenticateToken } from './middleware/auth.js'
import authRoutes from './routes/auth.js'
import systemRoutes from './routes/system.js'
import networkRoutes from './routes/network.js'
import servicesRoutes from './routes/services.js'
import dataRoutes from './routes/data.js'
import metricsRoutes from './routes/metrics.js'
import storageRoutes from './routes/storage.js'
import uploadRoutes from './routes/upload.js'
import shareRoutes from './routes/share.js'
import activityRoutes from './routes/activity.js'
import commandRoutes from './routes/commands.js'
import visitorRoutes from './routes/visitor.js'
import stockRoutes from './routes/stock.js'
import { logger, rotateLogs } from './utils/logger.js'
import { errorHandler } from './middleware/errorHandler.js'
import { startAutoBackup, stopAutoBackup, verifyDataIntegrity } from './services/backup.js'

const app = express()
const server = http.createServer(app)
const PORT = process.env.API_PORT || process.env.PORT || 3001

// ── Trust proxy (nginx 反向代理) ──────────────────────────
app.set('trust proxy', 1)

// ── Middleware ─────────────────────────────────────────────
// CORS: restrict to same-origin by default, allow explicit origins via env
const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(s => s.trim())
  : []

const isProduction = process.env.NODE_ENV === 'production'

app.use(cors({
  origin(origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true)

    // Explicit whitelist configured
    if (allowedOrigins.length > 0) {
      if (allowedOrigins.includes(origin)) return callback(null, true)
      return callback(new Error('CORS not allowed'))
    }

    // No whitelist configured: in production, allow same-origin + private network only
    if (isProduction) {
      try {
        const url = new URL(origin)
        // 允许内网地址（NAS 局域网访问）：localhost / RFC1918 / .local / .lan
        if (url.hostname === 'localhost' || url.hostname === '127.0.0.1' ||
            url.hostname.startsWith('192.168.') || url.hostname.startsWith('10.') ||
            /^172\.(1[6-9]|2\d|3[01])\./.test(url.hostname) ||
            url.hostname.endsWith('.local') || url.hostname.endsWith('.lan')) {
          return callback(null, true)
        }
        // 同源请求：origin 主机与请求 Host 头一致
        const reqHost = (req.headers.host || '').split(':')[0]
        if (url.hostname === reqHost) return callback(null, true)
      } catch { /* invalid origin */ }
      // 其他来源（公网域名/IP）：默认拒绝，需显式配置 CORS_ORIGINS
      return callback(new Error('CORS not allowed (公网部署请在环境变量 CORS_ORIGINS 中配置允许的来源)'))
    }

    // Development: allow localhost
    const devAllowed = [
      'http://localhost:3000', 'http://localhost:3001',
      'http://127.0.0.1:3000', 'http://127.0.0.1:3001'
    ]
    if (devAllowed.includes(origin)) return callback(null, true)
    return callback(new Error('CORS not allowed'))
  },
  credentials: true
}))

app.use(express.json({ limit: '10mb' }))

// ── 静态文件服务：上传的背景图 ─────────────────────────────
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads', 'backgrounds')
app.use('/api/upload/backgrounds', express.static(UPLOAD_DIR))

// ── Public routes ─────────────────────────────────────────
// ── Swagger API Documentation (dev only) ──────────────────
if (process.env.NODE_ENV !== 'production') {
  try {
    const { default: swaggerJsdoc } = await import('swagger-jsdoc')
    const { default: swaggerUi } = await import('swagger-ui-express')
    const swaggerSpec = swaggerJsdoc({
      definition: {
        openapi: '3.0.0',
        info: { title: 'BestNav API', version: '1.5.0', description: 'BestNav NAS 导航系统 API 文档' },
        components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
        security: [{ bearerAuth: [] }],
      },
      apis: ['./server/routes/auth.js', './server/routes/system.js'],
    })
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec))
  } catch { /* swagger not installed in production */ }
}

// ── Routes ────────────────────────────────────────────────
app.use('/api/auth', authRoutes)

// ── Health check (no auth, must be before /api catch-all) ─
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() })
})

// ── Protected routes ──────────────────────────────────────
app.use('/api/system', authenticateToken, systemRoutes)
app.use('/api/docker', authenticateToken, servicesRoutes)
app.use('/api/data', authenticateToken, dataRoutes)
app.use('/api/metrics', authenticateToken, metricsRoutes)
app.use('/api/storage', authenticateToken, storageRoutes)
app.use('/api/upload', authenticateToken, uploadRoutes)
app.use('/api/activity', authenticateToken, activityRoutes)
app.use('/api/commands', authenticateToken, commandRoutes)
app.use('/api/visitor', visitorRoutes)
app.use('/api/stock', stockRoutes)
// share 路由：在路由内部自行处理认证逻辑
app.use('/api/share', shareRoutes)
// networkRoutes handles: /ip, /ping, /weather, /network/check-urls
app.use('/api', authenticateToken, networkRoutes)

// ── 前端静态资源托管（原生部署模式；Docker 部署由 nginx 托管 dist）──
const DIST_DIR = process.env.DIST_DIR || path.join(process.cwd(), '..', 'dist')
if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR))
  // SPA fallback：非 /api 的 GET 请求回退到 index.html
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      res.sendFile(path.join(DIST_DIR, 'index.html'))
    } else {
      next()
    }
  })
  logger.info(`Frontend served from ${DIST_DIR}`)
}

// ── Global error handler (must be after all routes) ──────
app.use(errorHandler)

// ── Start Server ──────────────────────────────────────────
rotateLogs()

// 启动时校验数据完整性
verifyDataIntegrity().then(results => {
  const issues = results.filter(r => !r.valid)
  if (issues.length > 0) {
    logger.info({ issues: issues.map(r => r.file) }, 'Some data files not found (normal on first startup)')
  }
})

// 启动定时自动备份
startAutoBackup()

// 优雅关闭
function gracefulShutdown() {
  logger.info('Shutting down gracefully...')
  stopAutoBackup()
  server.close(() => {
    logger.info('Server closed')
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 5000)
}
process.on('SIGTERM', gracefulShutdown)
process.on('SIGINT', gracefulShutdown)

server.listen(PORT, () => {
  logger.info(`🚀 Best Nav API Server running on http://localhost:${PORT}`)
  logger.info('📡 API Endpoints:')
  logger.info('   POST /api/auth/login            - Login')
  logger.info('   POST /api/auth/change-password   - Change password')
  logger.info('   GET  /api/auth/verify            - Verify token')
  logger.info('   GET  /api/system                 - System stats')
  logger.info('   GET  /api/ip                     - IP information')
  logger.info('   GET  /api/ping                   - Network ping test')
  logger.info('   GET  /api/weather                - Weather info')
  logger.info('   GET  /api/docker                 - Docker containers')
  logger.info('   POST /api/data/save              - Save user data')
  logger.info('   GET  /api/data/load              - Load user data')
  logger.info('   GET  /api/data/export            - Export all data')
  logger.info('   POST /api/data/import            - Import data')
})

import { logger } from '../utils/logger.js'

/**
 * Async route handler wrapper — catches async errors and forwards to errorHandler
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

/**
 * Global error handler middleware — must be registered after all routes
 */
export function errorHandler(err, req, res, next) {
  // Zod validation error
  if (err.name === 'ZodError') {
    return res.status(400).json({ error: err.errors?.[0]?.message || '参数校验失败' })
  }

  // JWT error
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Token 无效' })
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Token 已过期' })
  }

  // CORS error
  if (err.message === 'CORS not allowed' || err.message === 'CORS not allowed in production') {
    return res.status(403).json({ error: '跨域请求被拒绝' })
  }

  // Other errors
  logger.error({ err: err.message, stack: err.stack }, 'Unhandled error')
  res.status(500).json({ error: '服务器内部错误' })
}

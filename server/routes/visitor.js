import { Router } from 'express'
import { recordVisit, getVisitorStats, getVisitorList } from '../services/visitor.js'

const router = Router()

// 记录访问（公开接口，不需要认证）
router.post('/ping', async (req, res) => {
  try {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim()
      || req.headers['x-real-ip']?.toString()
      || req.ip
      || req.connection?.remoteAddress
      || 'unknown'

    const userAgent = req.headers['user-agent'] || ''
    const path = req.body?.path || '/'

    const stats = await recordVisit({ ip, userAgent, path })
    res.json(stats)
  } catch (error) {
    res.status(500).json({ error: '记录访问失败' })
  }
})

// 获取访客统计（公开接口）
router.get('/stats', async (req, res) => {
  try {
    const stats = await getVisitorStats()
    res.json(stats)
  } catch (error) {
    res.status(500).json({ error: '获取统计失败' })
  }
})

// 获取访客列表（需要认证）
router.get('/list', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50
    const list = await getVisitorList(limit)
    res.json({ visitors: list })
  } catch (error) {
    res.status(500).json({ error: '获取列表失败' })
  }
})

export default router

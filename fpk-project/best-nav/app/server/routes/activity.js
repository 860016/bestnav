import { Router } from 'express'
import { getActivities, clearActivities, appendActivity } from '../services/activity.js'

const router = Router()

// 获取活动记录
router.get('/', (req, res) => {
  const limit = parseInt(req.query.limit) || 50
  const type = req.query.type
  const activities = getActivities({ limit, type })
  res.json({ activities })
})

// 清除活动记录
router.delete('/', (req, res) => {
  clearActivities()
  res.json({ success: true })
})

// 手动添加活动记录（供其他模块调用）
router.post('/', (req, res) => {
  const { type, title, detail, status } = req.body
  if (!type || !title) {
    return res.status(400).json({ error: '缺少 type 或 title' })
  }
  const record = appendActivity({ type, title, detail, status })
  res.json({ success: true, record })
})

export default router

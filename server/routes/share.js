import { Router } from 'express'
import { readFile, writeFile, mkdir, unlink, readdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import crypto from 'crypto'
import { logger } from '../utils/logger.js'
import { authenticateToken } from '../middleware/auth.js'

const router = Router()
const SHARE_DIR = path.join(process.cwd(), 'data', 'shares')
const SHARE_TTL = 24 * 60 * 60 * 1000 // 24 小时

// 确保分享目录存在
if (!existsSync(SHARE_DIR)) {
  mkdir(SHARE_DIR, { recursive: true }).catch(() => {})
}

// 定期清理过期分享（每小时）
setInterval(async () => {
  try {
    if (!existsSync(SHARE_DIR)) return
    const files = await readdir(SHARE_DIR)
    let cleaned = 0
    for (const file of files) {
      if (!file.endsWith('.json')) continue
      try {
        const filePath = path.join(SHARE_DIR, file)
        const content = await readFile(filePath, 'utf-8')
        const data = JSON.parse(content)
        if (Date.now() - data.createdAt > SHARE_TTL) {
          await unlink(filePath)
          cleaned++
        }
      } catch { /* 忽略解析错误 */ }
    }
    if (cleaned > 0) {
      logger.info({ cleaned }, 'Cleaned expired shares')
    }
  } catch (e) {
    logger.warn({ err: e.message }, 'Share cleanup failed')
  }
}, 60 * 60 * 1000)

// 创建分享（需要认证）
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { categories, items } = req.body
    if (!categories && !items) {
      return res.status(400).json({ error: '缺少分享数据' })
    }

    const shareId = crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    const shareData = {
      id: shareId,
      categories: categories || [],
      items: items || [],
      createdAt: Date.now(),
    }

    await writeFile(
      path.join(SHARE_DIR, `${shareId}.json`),
      JSON.stringify(shareData),
      'utf-8'
    )

    logger.info({ shareId }, 'Share created')
    res.json({ shareId, url: `${req.headers.origin || ''}/#share=${shareId}` })
  } catch (e) {
    logger.error({ err: e.message }, 'Share create error')
    res.status(500).json({ error: '创建分享失败' })
  }
})

// 获取分享
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    // 防止路径遍历
    if (!/^[a-f0-9]{12}$/.test(id)) {
      return res.status(400).json({ error: '无效的分享ID' })
    }

    const filePath = path.join(SHARE_DIR, `${id}.json`)
    if (!existsSync(filePath)) {
      return res.status(404).json({ error: '分享不存在或已过期' })
    }

    const content = await readFile(filePath, 'utf-8')
    const data = JSON.parse(content)

    // 检查是否过期
    if (Date.now() - data.createdAt > SHARE_TTL) {
      await unlink(filePath).catch(() => {})
      return res.status(410).json({ error: '分享已过期' })
    }

    res.json({ categories: data.categories, items: data.items })
  } catch (e) {
    logger.error({ err: e.message }, 'Share get error')
    res.status(500).json({ error: '获取分享失败' })
  }
})

export default router

import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs/promises'
import { logger } from '../utils/logger.js'

const router = Router()

// ── 上传目录 ──────────────────────────────────────────────
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads', 'backgrounds'))

// 确保目录存在
async function ensureUploadDir() {
  try {
    await fs.access(UPLOAD_DIR)
  } catch {
    await fs.mkdir(UPLOAD_DIR, { recursive: true })
  }
}
ensureUploadDir()

// ── Multer 配置 ───────────────────────────────────────────
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR)
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    const name = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_')
    cb(null, `${Date.now()}-${name}${ext}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error(`不支持的文件类型: ${file.mimetype}，仅支持 jpg/png/webp/gif`))
    }
  }
})

// ── 上传背景图 ────────────────────────────────────────────
router.post('/background', (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: '文件大小不能超过 5MB' })
      }
      return res.status(400).json({ error: err.message || '上传失败' })
    }
    if (!req.file) {
      return res.status(400).json({ error: '请选择要上传的图片' })
    }

    const url = `/api/upload/backgrounds/${req.file.filename}`
    logger.info({ filename: req.file.filename, size: req.file.size }, 'Background image uploaded')

    res.json({
      success: true,
      filename: req.file.filename,
      url,
      size: req.file.size,
    })
  })
})

// ── 删除背景图 ────────────────────────────────────────────
router.delete('/background/:filename', async (req, res) => {
  const { filename } = req.params

  // 防止路径遍历
  if (/[\/\\]/.test(filename) || filename.includes('..')) {
    return res.status(400).json({ error: '非法文件名' })
  }

  const filePath = path.join(UPLOAD_DIR, filename)

  try {
    await fs.access(filePath)
    await fs.unlink(filePath)
    logger.info({ filename }, 'Background image deleted')
    res.json({ success: true })
  } catch {
    res.status(404).json({ error: '文件不存在' })
  }
})

// ── 获取背景图列表 ────────────────────────────────────────
router.get('/list', async (_req, res) => {
  try {
    await ensureUploadDir()
    const files = await fs.readdir(UPLOAD_DIR)
    const images = files
      .filter(f => /\.(jpe?g|png|webp|gif)$/i.test(f))
      .map(f => ({
        filename: f,
        url: `/api/upload/backgrounds/${f}`,
      }))

    res.json({ images })
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    logger.error({ err: msg }, 'List backgrounds error')
    res.status(500).json({ error: '服务器内部错误' })
  }
})

export default router

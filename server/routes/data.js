import { Router } from 'express'
import { readJsonFile, writeJsonFile } from '../utils/storage.js'
import { validate, saveDataSchema, importDataSchema } from '../middleware/validator.js'
import { createBackup, listBackups, restoreBackup } from '../services/backup.js'
import { logger } from '../utils/logger.js'

const router = Router()

// ── Save data ─────────────────────────────────────────────
router.post('/save', validate(saveDataSchema), async (req, res) => {
  try {
    const { data } = req.body
    await writeJsonFile('userdata.json', data)
    res.json({ success: true })
  } catch (error) {
    logger.error({ err: error.message }, 'Save data error')
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// ── Load data ──────────────────────────────────────────────
router.get('/load', async (req, res) => {
  try {
    const data = await readJsonFile('userdata.json', null)
    res.json({ data })
  } catch (error) {
    logger.error({ err: error.message }, 'Load data error')
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// ── Export data ────────────────────────────────────────────
router.get('/export', async (req, res) => {
  try {
    const data = await readJsonFile('userdata.json', {})
    res.json({
      version: 1,
      exportedAt: Date.now(),
      userdata: data,
    })
  } catch (error) {
    logger.error({ err: error.message }, 'Export data error')
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// ── Import data ────────────────────────────────────────────
router.post('/import', validate(importDataSchema), async (req, res) => {
  try {
    const { userdata } = req.body
    await writeJsonFile('userdata.json', userdata)
    logger.info('Data imported successfully')
    res.json({ success: true })
  } catch (error) {
    logger.error({ err: error.message }, 'Import data error')
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// ── Backup management ─────────────────────────────────────
router.post('/backup', async (req, res) => {
  const result = await createBackup()
  result.success ? res.json(result) : res.status(500).json(result)
})

router.get('/backups', async (req, res) => {
  const backups = await listBackups()
  res.json({ backups })
})

router.post('/backup/restore', async (req, res) => {
  const { filename } = req.body
  if (!filename) return res.status(400).json({ error: '缺少 filename 参数' })
  // 防止路径遍历：只允许纯文件名，禁止 / .. 等
  if (/[\/\\]/.test(filename) || filename.includes('..')) {
    return res.status(400).json({ error: '非法文件名' })
  }
  if (!filename.startsWith('backup-') || !filename.endsWith('.json')) {
    return res.status(400).json({ error: '非法备份文件名格式' })
  }
  const result = await restoreBackup(filename)
  result.success ? res.json(result) : res.status(500).json(result)
})

export default router

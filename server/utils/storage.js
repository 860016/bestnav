import fs from 'fs'
import path from 'path'
import { logger } from './logger.js'

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data')

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

// ── 简易文件锁：防止并发写入同一文件 ──────────────────────
const locks = new Map()

async function acquireLock(filename) {
  const lockKey = path.join(DATA_DIR, filename)
  while (locks.has(lockKey)) {
    await locks.get(lockKey)
  }
  let resolve
  const promise = new Promise(r => { resolve = r })
  locks.set(lockKey, promise)
  return () => {
    locks.delete(lockKey)
    resolve()
  }
}

/**
 * Read a JSON file asynchronously. Returns defaultValue on error/missing.
 */
export async function readJsonFile(filename, defaultValue) {
  const filepath = path.join(DATA_DIR, filename)
  try {
    await fs.promises.access(filepath, fs.constants.R_OK)
    const raw = await fs.promises.readFile(filepath, 'utf8')
    return JSON.parse(raw)
  } catch (e) {
    logger.debug({ filename, err: e.message }, 'readJsonFile fallback to default')
  }
  return defaultValue
}

/**
 * Write a JSON file asynchronously with atomic write (temp file + rename)
 * and concurrency protection via lock.
 */
export async function writeJsonFile(filename, data) {
  const filepath = path.join(DATA_DIR, filename)
  const tmpDir = path.join(DATA_DIR, '.tmp')
  const release = await acquireLock(filename)

  try {
    await fs.promises.mkdir(tmpDir, { recursive: true })
    const tmpFile = path.join(tmpDir, `${filename}.${Date.now()}.tmp`)
    await fs.promises.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8')
    // Atomic rename (same filesystem = atomic operation)
    await fs.promises.rename(tmpFile, filepath)
  } catch (e) {
    logger.error({ filename, err: e.message }, 'writeJsonFile failed')
    throw e
  } finally {
    release()
  }
}

/**
 * Synchronous read for startup / one-time init only.
 */
export function readJsonFileSync(filename, defaultValue) {
  const filepath = path.join(DATA_DIR, filename)
  try {
    if (fs.existsSync(filepath)) {
      return JSON.parse(fs.readFileSync(filepath, 'utf8'))
    }
  } catch (e) {
    logger.error({ filename, err: e.message }, 'readJsonFileSync failed')
  }
  return defaultValue
}

/**
 * Synchronous atomic write for startup / one-time init only.
 */
export function writeJsonFileSync(filename, data) {
  const filepath = path.join(DATA_DIR, filename)
  const tmpFile = filepath + '.tmp'
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8')
    fs.renameSync(tmpFile, filepath)
  } catch (e) {
    logger.error({ filename, err: e.message }, 'writeJsonFileSync failed')
    throw e
  }
}

export { DATA_DIR }

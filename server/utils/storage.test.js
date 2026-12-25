import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import { writeJsonFile, readJsonFile } from '../utils/storage.js'

describe('storage utils', () => {
  let tmpDir

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bestnav-test-'))
  })

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('writes and reads JSON data correctly', async () => {
    const filePath = path.join(tmpDir, 'test.json')
    const data = { name: 'test', items: [1, 2, 3] }

    await writeJsonFile(filePath, data)
    const result = await readJsonFile(filePath)

    expect(result).toEqual(data)
  })

  it('overwrites existing data', async () => {
    const filePath = path.join(tmpDir, 'test.json')

    await writeJsonFile(filePath, { version: 1 })
    await writeJsonFile(filePath, { version: 2 })
    const result = await readJsonFile(filePath)

    expect(result).toEqual({ version: 2 })
  })

  it('returns null for non-existent file', async () => {
    const filePath = path.join(tmpDir, 'nonexistent.json')
    const result = await readJsonFile(filePath)
    expect(result).toBeNull()
  })

  it('handles concurrent writes without corruption', async () => {
    const filePath = path.join(tmpDir, 'concurrent.json')

    const writes = Array.from({ length: 10 }, (_, i) =>
      writeJsonFile(filePath, { index: i })
    )

    await Promise.allSettled(writes)

    // File should exist and be valid JSON
    const result = await readJsonFile(filePath)
    expect(result).toHaveProperty('index')
    expect(typeof result.index).toBe('number')
  })
})

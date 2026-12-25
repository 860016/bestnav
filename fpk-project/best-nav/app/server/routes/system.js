import { Router } from 'express'
import os from 'os'
import fs from 'fs'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { logger } from '../utils/logger.js'

const router = Router()
const execFileAsync = promisify(execFile)

// ── CPU 采样辅助函数 ──────────────────────────────────────
// 优先从宿主机 /host-proc 读取 CPU 信息（Docker 环境下容器自身的 /proc 只显示容器视角）
function getCpuTimesFromProc(procRoot) {
  try {
    const statContent = fs.readFileSync(`${procRoot}/stat`, 'utf8')
    const cpuLine = statContent.split('\n')[0]
    const parts = cpuLine.split(/\s+/)
    // cpu  user nice system idle iowait irq softirq steal guest guest_nice
    const user = parseInt(parts[1]) || 0
    const nice = parseInt(parts[2]) || 0
    const system = parseInt(parts[3]) || 0
    const idle = parseInt(parts[4]) || 0
    const iowait = parseInt(parts[5]) || 0
    const irq = parseInt(parts[6]) || 0
    const softirq = parseInt(parts[7]) || 0
    const steal = parseInt(parts[8]) || 0
    const guest = parseInt(parts[9]) || 0
    const guestNice = parseInt(parts[10]) || 0

    const totalIdle = idle + iowait
    const total = user + nice + system + idle + iowait + irq + softirq + steal + guest + guestNice

    // 读取 CPU 核心数
    let cores = 0
    statContent.split('\n').forEach(line => {
      if (line.startsWith('cpu') && !line.startsWith('cpu ')) cores++
    })
    if (cores === 0) cores = os.cpus().length

    return { idle: totalIdle, total, cores }
  } catch {
    // 回退到 os 模块
    return getCpuTimes()
  }
}

function getCpuTimes() {
  const cpus = os.cpus()
  let idle = 0
  let total = 0
  cpus.forEach(cpu => {
    for (const type in cpu.times) {
      total += cpu.times[type]
    }
    idle += cpu.times.idle
  })
  return { idle, total, cores: cpus.length }
}

// 判断是否在 Docker 容器中运行，且挂载了宿主机 /proc
function getProcRoot() {
  return fs.existsSync('/host-proc/stat') ? '/host-proc' : '/proc'
}

// 缓存上一次 CPU 采样结果，避免请求阻塞 1 秒
let lastCpuSample = null
let lastCpuSampleTime = 0
const CPU_SAMPLE_INTERVAL = 2000 // 最小采样间隔 2 秒

function getCpuUsage() {
  const now = Date.now()
  const procRoot = getProcRoot()
  const current = fs.existsSync(`${procRoot}/stat`)
    ? getCpuTimesFromProc(procRoot)
    : getCpuTimes()

  if (!lastCpuSample || (now - lastCpuSampleTime) < CPU_SAMPLE_INTERVAL) {
    // 首次调用或间隔太短：用上一次结果，或启动后台采样
    if (!lastCpuSample) {
      lastCpuSample = current
      lastCpuSampleTime = now
      return 0 // 首次无数据，返回 0
    }
  }

  const idleDiff = current.idle - lastCpuSample.idle
  const totalDiff = current.total - lastCpuSample.total
  const cpuUsage = totalDiff > 0 ? 100 - (100 * idleDiff / totalDiff) : 0

  lastCpuSample = current
  lastCpuSampleTime = now

  return Math.max(0, Math.min(100, cpuUsage))
}

// 后台定时采样，保持数据新鲜
setInterval(() => {
  const procRoot = getProcRoot()
  lastCpuSample = fs.existsSync(`${procRoot}/stat`)
    ? getCpuTimesFromProc(procRoot)
    : getCpuTimes()
  lastCpuSampleTime = Date.now()
}, CPU_SAMPLE_INTERVAL)

// ── 网络流量采样 ──────────────────────────────────────────
let lastNetSample = null
let lastNetSampleTime = 0

// 后台定时采样网络流量，保持数据新鲜
setInterval(async () => {
  try {
    if (process.platform !== 'linux') return
    const procPath = fs.existsSync('/host-proc/net/dev') ? '/host-proc/net/dev' : '/proc/net/dev'
    const netDev = await fs.promises.readFile(procPath, 'utf8')
    let totalRx = 0, totalTx = 0
    netDev.split('\n').slice(2).forEach(line => {
      const parts = line.trim().split(/\s+/)
      if (parts.length >= 10 && !parts[0].startsWith('lo:')) {
        totalRx += parseInt(parts[1]) || 0
        totalTx += parseInt(parts[9]) || 0
      }
    })
    lastNetSample = { rx: totalRx, tx: totalTx }
    lastNetSampleTime = Date.now()
  } catch { /* ignore */ }
}, 5000)

// ── System stats ──────────────────────────────────────────
/**
 * @openapi
 * /api/system:
 *   get:
 *     tags: [System]
 *     summary: 获取系统状态信息
 *     description: 返回 CPU、内存、磁盘、网络、温度、运行时间等系统指标
 *     responses:
 *       200:
 *         description: 系统状态数据
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 cpu:
 *                   type: number
 *                   description: CPU 使用率百分比
 *                 cpuCores:
 *                   type: number
 *                 memory:
 *                   type: object
 *                   properties:
 *                     total: { type: number }
 *                     used: { type: number }
 *                     percentage: { type: number }
 *                 disk:
 *                   type: object
 *                   properties:
 *                     total: { type: number }
 *                     used: { type: number }
 *                     percentage: { type: number }
 *                 network:
 *                   type: object
 *                   properties:
 *                     up: { type: number }
 *                     down: { type: number }
 *                 uptime:
 *                   type: number
 *                 temperature:
 *                   type: number
 *                 hostname:
 *                   type: string
 */
router.get('/', async (req, res) => {
  try {
    // CPU usage: 非阻塞采样（后台定时采样 + 增量计算）
    const cpuUsage = getCpuUsage()

    // Memory: 优先从宿主机 /host-proc/meminfo 读取
    let totalMemory, freeMemory, usedMemory, uptime
    const procRoot = getProcRoot()
    try {
      const meminfo = await fs.promises.readFile(`${procRoot}/meminfo`, 'utf8')
      const parseLine = (key) => {
        const match = meminfo.match(new RegExp(`${key}:\\s+(\\d+)`))
        return match ? parseInt(match[1]) * 1024 : 0 // kB → bytes
      }
      totalMemory = parseLine('MemTotal')
      const memAvailable = parseLine('MemAvailable')
      const memFree = parseLine('MemFree')
      freeMemory = memAvailable || memFree
      usedMemory = totalMemory - freeMemory
    } catch {
      totalMemory = os.totalmem()
      freeMemory = os.freemem()
      usedMemory = totalMemory - freeMemory
    }

    // Uptime: 优先从宿主机 /host-proc/uptime 读取
    try {
      const uptimeStr = await fs.promises.readFile(`${procRoot}/uptime`, 'utf8')
      uptime = Math.floor(parseFloat(uptimeStr.split(' ')[0]))
    } catch {
      uptime = os.uptime()
    }

    // Hostname: 优先从宿主机 /host-disk/etc/hostname 读取
    let hostname = os.hostname()
    try {
      const hostnamePath = fs.existsSync('/host-disk/etc/hostname') ? '/host-disk/etc/hostname' : null
      if (hostnamePath) {
        hostname = (await fs.promises.readFile(hostnamePath, 'utf8')).trim()
      }
    } catch { /* use os.hostname() */ }

    // CPU 核心数：从 /proc/stat 或 os.cpus() 获取
    let cpuCores = os.cpus().length
    try {
      const statContent = await fs.promises.readFile(`${procRoot}/stat`, 'utf8')
      let count = 0
      statContent.split('\n').forEach(line => {
        if (line.startsWith('cpu') && !line.startsWith('cpu ')) count++
      })
      if (count > 0) cpuCores = count
    } catch { /* use os.cpus().length */ }

    // Disk usage: 优先读取宿主机磁盘信息（通过 /host-proc/mounts 判断挂载点）
    let diskUsage = { total: 0, used: 0, free: 0 }
    try {
      if (process.platform === 'win32') {
        const { stdout } = await execFileAsync('wmic', ['logicaldisk', 'get', 'size,freespace,caption', '/format:csv'], { encoding: 'utf8' })
        const lines = stdout.trim().split('\n').filter(l => l.trim())
        let totalSize = 0, totalFree = 0
        lines.forEach(line => {
          const parts = line.split(',')
          if (parts.length >= 4 && parts[1]) {
            const free = parseInt(parts[2]) || 0
            const size = parseInt(parts[3]) || 0
            totalSize += size
            totalFree += free
          }
        })
        diskUsage = { total: totalSize, used: totalSize - totalFree, free: totalFree }
      } else {
        // Docker 环境：df 读取宿主机挂载的路径
        // 如果 /host-disk 存在，说明宿主机根目录被挂载到了 /host-disk
        const hostDiskPath = fs.existsSync('/host-disk') ? '/host-disk' : '/'
        const { stdout } = await execFileAsync('df', ['-k', hostDiskPath], { encoding: 'utf8' })
        const parts = stdout.trim().split(/\s+/)
        const dataLine = parts.slice(-5)
        if (dataLine.length >= 4) {
          const total = parseInt(dataLine[1]) * 1024
          const used = parseInt(dataLine[2]) * 1024
          const free = parseInt(dataLine[3]) * 1024
          diskUsage = { total, used, free }
        }
      }
    } catch (e) {
      logger.debug({ err: e.message }, 'Disk info error')
    }

    // Network traffic — prefer host /proc if mounted (Docker container)
    let network = null
    try {
      if (process.platform === 'linux') {
        const procPath = fs.existsSync('/host-proc/net/dev') ? '/host-proc/net/dev' : '/proc/net/dev'
        const netDev = await fs.promises.readFile(procPath, 'utf8')
        let totalRx = 0, totalTx = 0
        netDev.split('\n').slice(2).forEach(line => {
          const parts = line.trim().split(/\s+/)
          if (parts.length >= 10 && !parts[0].startsWith('lo:')) {
            totalRx += parseInt(parts[1]) || 0
            totalTx += parseInt(parts[9]) || 0
          }
        })
        // 计算网速：基于两次采样的差值
        const now = Date.now()
        let upSpeed = 0, downSpeed = 0
        if (lastNetSample && lastNetSampleTime > 0) {
          const timeDiff = (now - lastNetSampleTime) / 1000 // 秒
          if (timeDiff > 0) {
            upSpeed = Math.max(0, (totalTx - lastNetSample.tx) / timeDiff / 1024) // KB/s
            downSpeed = Math.max(0, (totalRx - lastNetSample.rx) / timeDiff / 1024) // KB/s
          }
        }
        // 更新采样（仅在路由处理中更新，后台定时器也会更新）
        lastNetSample = { rx: totalRx, tx: totalTx }
        lastNetSampleTime = now
        network = { rx: totalRx, tx: totalTx, up: upSpeed, down: downSpeed }
      }
    } catch { /* network stays null */ }

    // Temperature — prefer host /sys if available
    let temperature = null
    try {
      if (process.platform === 'linux') {
        const thermalPaths = [
          '/sys/class/thermal/thermal_zone0/temp',
          '/host-disk/sys/class/thermal/thermal_zone0/temp',
        ]
        for (const thermalPath of thermalPaths) {
          try {
            const temp = parseInt(await fs.promises.readFile(thermalPath, 'utf8'))
            temperature = temp > 1000 ? temp / 1000 : temp
            break
          } catch { /* try next path */ }
        }
      }
    } catch { /* temperature stays null */ }

    res.json({
      cpu: cpuUsage.toFixed(1),
      cpuCores,
      memory: {
        total: totalMemory,
        used: usedMemory,
        free: freeMemory,
        percentage: ((usedMemory / totalMemory) * 100).toFixed(1)
      },
      disk: {
        total: diskUsage.total,
        used: diskUsage.used,
        free: diskUsage.free,
        percentage: diskUsage.total > 0 ? ((diskUsage.used / diskUsage.total) * 100).toFixed(1) : 0
      },
      uptime: Math.floor(uptime),
      hostname,
      platform: process.platform,
      loadAverage: os.loadavg(),
      network,
      temperature
    })
  } catch (error) {
    logger.error({ err: error.message }, 'System stats error')
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// ── Network interface stats ───────────────────────────────
router.get('/network', async (req, res) => {
  try {
    if (process.platform !== 'linux') {
      return res.json({ interfaces: [] })
    }

    const procPath = fs.existsSync('/host-proc/net/dev') ? '/host-proc/net/dev' : '/proc/net/dev'
    const netDev = await fs.promises.readFile(procPath, 'utf8')
    const interfaces = []

    netDev.split('\n').slice(2).forEach(line => {
      const parts = line.trim().split(/\s+/)
      if (parts.length < 10) return
      const name = parts[0].replace(':', '')
      // 过滤掉虚拟接口
      if (name === 'lo' || name.startsWith('docker') || name.startsWith('br-') || name.startsWith('veth') || name.startsWith('virbr')) return

      interfaces.push({
        name,
        rxBytes: parseInt(parts[1]) || 0,
        txBytes: parseInt(parts[9]) || 0,
      })
    })

    res.json({ interfaces, timestamp: Date.now() })
  } catch (error) {
    logger.error({ err: error.message }, 'Network stats error')
    res.status(500).json({ error: '获取网络信息失败' })
  }
})

export default router

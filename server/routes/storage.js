import { Router } from 'express'
import { execFile } from 'child_process'
import { promisify } from 'util'
import os from 'os'
import fs from 'fs'
import { logger } from '../utils/logger.js'

const router = Router()
const execFileAsync = promisify(execFile)

// 获取存储空间详情
router.get('/', async (req, res) => {
  try {
    const partitions = []

    if (process.platform === 'win32') {
      // Windows: 使用 wmic 获取磁盘信息
      try {
        const { stdout } = await execFileAsync('wmic', [
          'logicaldisk', 'get', 'DeviceID,Size,FreeSpace,FileSystem,VolumeName,DriveType,MediaType',
          '/format:csv'
        ], { timeout: 10000 })

        const lines = stdout.trim().split('\n').slice(1)
        for (const line of lines) {
          const parts = line.split(',').map(s => s.trim())
          if (parts.length < 5 || !parts[1]) continue
          const deviceId = parts[1]
          const freeSpace = parseInt(parts[2]) || 0
          const fileSystem = parts[3] || 'Unknown'
          const totalSize = parseInt(parts[4]) || 0
          const volumeName = parts[5] || deviceId
          const driveType = parts[6] ? parseInt(parts[6]) : undefined
          const mediaType = parts[7] || ''

          if (totalSize === 0) continue

          const used = totalSize - freeSpace
          const driveTypeLabel = driveType === 3 ? '本地磁盘' :
            driveType === 4 ? '网络驱动器' :
            driveType === 2 ? '可移动磁盘' :
            driveType === 5 ? '光盘' : '未知'

          partitions.push({
            device: deviceId,
            mount: deviceId,
            fileSystem,
            label: volumeName || deviceId,
            total: totalSize,
            used,
            free: freeSpace,
            percentage: Math.round((used / totalSize) * 100),
            type: driveTypeLabel,
            mediaType: mediaType || undefined,
          })
        }
      } catch (e) {
        logger.debug({ err: e.message }, 'wmic failed, falling back to os module')
      }
    } else {
      // Linux: Docker 环境，读取宿主机磁盘信息
      const hostDiskPath = fs.existsSync('/host-disk') ? '/host-disk' : null
      const hostProcPath = fs.existsSync('/host-proc/mounts') ? '/host-proc' : null

      if (hostDiskPath || hostProcPath) {
        // Docker 环境：读取宿主机的挂载信息
        try {
          // 从 /host-proc/mounts 读取挂载信息（这是宿主机的 /proc/mounts）
          let mountsContent = ''
          const mountsPaths = [
            hostProcPath ? `${hostProcPath}/mounts` : null,
            '/host-disk/proc/mounts',
            '/host-disk/etc/mtab',
            '/proc/mounts',
          ].filter(Boolean)

          for (const p of mountsPaths) {
            try {
              mountsContent = fs.readFileSync(p, 'utf8')
              if (mountsContent) break
            } catch { /* try next */ }
          }

          const mountEntries = []
          for (const line of mountsContent.split('\n')) {
            const parts = line.split(/\s+/)
            if (parts.length < 3) continue
            const [device, mountPoint, fsType] = parts
            // 跳过虚拟文件系统
            if (['proc', 'sysfs', 'devfs', 'tmpfs', 'devtmpfs', 'overlay', 'cgroup', 'cgroup2',
                 'mqueue', 'hugetlbfs', 'debugfs', 'tracefs', 'securityfs', 'configfs',
                 'fusectl', 'pstore', 'bpf', 'binfmt_misc', 'squashfs'].includes(fsType)) continue
            // 跳过非块设备
            if (!device.startsWith('/dev/')) continue
            mountEntries.push({ device, mountPoint, fsType })
          }

          // 对每个挂载点执行 df 获取使用量
          if (mountEntries.length > 0) {
            // 去重：同一个设备可能有多个挂载点，只取第一个
            const seenDevices = new Set()
            const uniqueEntries = mountEntries.filter(e => {
              if (seenDevices.has(e.device)) return false
              seenDevices.add(e.device)
              return true
            })

            // 使用 /host-disk 前缀路径执行 df
            const dfPaths = uniqueEntries.map(m => {
              // 如果有 /host-disk，使用 /host-disk 前缀
              if (hostDiskPath && fs.existsSync(`${hostDiskPath}${m.mountPoint}`)) {
                return `${hostDiskPath}${m.mountPoint}`
              }
              return m.mountPoint
            })

            try {
              const { stdout } = await execFileAsync('df', ['-k', '-P', ...dfPaths], { timeout: 10000 })
              const lines = stdout.trim().split('\n')

              for (let i = 1; i < lines.length; i++) {
                const parts = lines[i].split(/\s+/)
                if (parts.length < 6) continue

                const device = parts[0]
                const totalKB = parseInt(parts[1]) || 0
                const usedKB = parseInt(parts[2]) || 0
                const freeKB = parseInt(parts[3]) || 0
                const percentage = parseInt(parts[4]) || 0
                let mount = parts.slice(5).join(' ')

                // 跳过小分区
                if (totalKB < 1024) continue

                // 还原宿主机路径
                if (hostDiskPath && mount.startsWith(hostDiskPath)) {
                  mount = mount.substring(hostDiskPath.length) || '/'
                }

                // 从 mountEntries 中查找文件系统类型
                const entry = uniqueEntries.find(m => {
                  const hostMount = hostDiskPath ? `${hostDiskPath}${m.mountPoint}` : m.mountPoint
                  return hostMount === parts.slice(5).join(' ') || m.mountPoint === mount
                })
                const fileSystem = entry?.fsType || ''

                // 尝试读取卷标
                let label = mount
                try {
                  const { stdout: blkidOut } = await execFileAsync('blkid', [device, '-s', 'LABEL', '-o', 'value'], { timeout: 5000 })
                  const blkLabel = blkidOut.trim()
                  if (blkLabel) label = blkLabel
                } catch { /* blkid not available */ }

                partitions.push({
                  device,
                  mount,
                  fileSystem,
                  label,
                  total: totalKB * 1024,
                  used: usedKB * 1024,
                  free: freeKB * 1024,
                  percentage,
                  type: '本地磁盘',
                })
              }
            } catch (e) {
              logger.debug({ err: e.message }, 'df with host paths failed')
            }
          }

          // 如果没有结果，回退到简单方式
          if (partitions.length === 0) {
            const fallbackPaths = []
            if (hostDiskPath) fallbackPaths.push(hostDiskPath)
            fallbackPaths.push('/')
            try {
              const { stdout } = await execFileAsync('df', ['-k', '-P', ...fallbackPaths], { timeout: 10000 })
              const lines = stdout.trim().split('\n')
              for (let i = 1; i < lines.length; i++) {
                const parts = lines[i].split(/\s+/)
                if (parts.length < 6) continue
                const totalKB = parseInt(parts[1]) || 0
                if (totalKB < 1024) continue
                let mount = parts.slice(5).join(' ')
                if (hostDiskPath && mount.startsWith(hostDiskPath)) {
                  mount = mount.substring(hostDiskPath.length) || '/'
                }
                partitions.push({
                  device: parts[0],
                  mount,
                  fileSystem: '',
                  label: mount === '/' ? '系统存储' : mount,
                  total: totalKB * 1024,
                  used: parseInt(parts[2]) * 1024 || 0,
                  free: parseInt(parts[3]) * 1024 || 0,
                  percentage: parseInt(parts[4]) || 0,
                  type: '本地磁盘',
                })
              }
            } catch (e) {
              logger.debug({ err: e.message }, 'df fallback failed')
            }
          }
        } catch (e) {
          logger.debug({ err: e.message }, 'Host disk mount read failed')
        }
      } else {
        // 非 Docker 环境：直接执行 df
        try {
          const { stdout } = await execFileAsync('df', ['-k', '-P'], { timeout: 10000 })
          const lines = stdout.trim().split('\n')

          for (let i = 1; i < lines.length; i++) {
            const parts = lines[i].split(/\s+/)
            if (parts.length < 6) continue

            const device = parts[0]
            const totalKB = parseInt(parts[1]) || 0
            const usedKB = parseInt(parts[2]) || 0
            const freeKB = parseInt(parts[3]) || 0
            const percentage = parseInt(parts[4]) || 0
            const mount = parts.slice(5).join(' ')

            if (device.startsWith('tmpfs') || device.startsWith('devtmpfs') ||
                device.startsWith('overlay') || device.startsWith('shm') ||
                totalKB < 1024) continue

            partitions.push({
              device,
              mount,
              fileSystem: '',
              label: mount,
              total: totalKB * 1024,
              used: usedKB * 1024,
              free: freeKB * 1024,
              percentage,
              type: device.startsWith('/dev/') ? '本地磁盘' : '虚拟磁盘',
            })
          }
        } catch (e) {
          logger.debug({ err: e.message }, 'df failed')
        }
      }
    }

    // 如果所有方法都失败，使用 os 模块作为 fallback
    if (partitions.length === 0) {
      const totalMem = os.totalmem()
      const freeMem = os.freemem()
      partitions.push({
        device: 'system',
        mount: '/',
        fileSystem: '',
        label: '系统存储',
        total: totalMem,
        used: totalMem - freeMem,
        free: freeMem,
        percentage: Math.round(((totalMem - freeMem) / totalMem) * 100),
        type: '系统内存',
      })
    }

    // 计算汇总信息
    const totalUsed = partitions.reduce((s, p) => s + p.used, 0)
    const totalSize = partitions.reduce((s, p) => s + p.total, 0)
    const totalFree = partitions.reduce((s, p) => s + p.free, 0)

    res.json({
      partitions,
      summary: {
        totalPartitions: partitions.length,
        totalUsed,
        totalSize,
        totalFree,
        totalPercentage: totalSize > 0 ? Math.round((totalUsed / totalSize) * 100) : 0,
      }
    })
  } catch (error) {
    logger.error({ err: error.message }, 'Storage info error')
    res.json({ partitions: [], summary: null })
  }
})

export default router

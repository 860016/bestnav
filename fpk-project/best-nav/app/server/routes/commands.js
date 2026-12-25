import { Router } from 'express'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { logger } from '../utils/logger.js'

const router = Router()
const execFileAsync = promisify(execFile)

// 预定义的安全命令（只允许执行白名单内的命令，禁止任意命令执行）
const PREDEFINED_COMMANDS = {
  'docker-ps': {
    label: 'Docker 容器列表',
    description: '查看所有 Docker 容器状态',
    icon: 'container',
    category: 'docker',
    cmd: 'docker',
    args: ['ps', '-a', '--format', 'table {{.Names}}\t{{.Status}}\t{{.Image}}'],
    timeout: 10000,
    dangerous: false,
  },
  'docker-images': {
    label: 'Docker 镜像列表',
    description: '查看所有 Docker 镜像',
    icon: 'container',
    category: 'docker',
    cmd: 'docker',
    args: ['images', '--format', 'table {{.Repository}}\t{{.Tag}}\t{{.Size}}'],
    timeout: 10000,
    dangerous: false,
  },
  'docker-restart-all': {
    label: '重启所有容器',
    description: '重启所有运行中的 Docker 容器',
    icon: 'restart',
    category: 'docker',
    cmd: 'docker',
    args: ['restart', '$(docker ps -q)'],
    timeout: 30000,
    shell: true,
    dangerous: true,
    confirmMessage: '确定要重启所有运行中的 Docker 容器吗？这可能导致服务短暂中断。',
  },
  'docker-prune': {
    label: '清理 Docker 资源',
    description: '删除未使用的镜像、容器、网络',
    icon: 'clean',
    category: 'docker',
    cmd: 'docker',
    args: ['system', 'prune', '-f'],
    timeout: 60000,
    dangerous: true,
    confirmMessage: '确定要清理未使用的 Docker 资源吗？此操作不可撤销。',
  },
  'disk-usage': {
    label: '磁盘占用详情',
    description: '查看各目录磁盘占用',
    icon: 'disk',
    category: 'system',
    cmd: 'df',
    args: ['-h'],
    timeout: 5000,
    dangerous: false,
  },
  'cert-check': {
    label: 'SSL 证书检查',
    description: '检查域名的 SSL 证书到期时间',
    icon: 'cert',
    category: 'network',
    cmd: 'echo',
    args: ['|', 'openssl', 's_client', '-connect', '$HOST:443', '2>/dev/null', '|', 'openssl', 'x509', '-noout', '-dates'],
    timeout: 10000,
    shell: true,
    needsHost: true,
    dangerous: false,
  },
  'ping-test': {
    label: '网络连通测试',
    description: 'Ping 外网测试连通性',
    icon: 'network',
    category: 'network',
    cmd: 'ping',
    args: ['-c', '4', '8.8.8.8'],
    timeout: 15000,
    winArgs: ['-n', '4', '8.8.8.8'],
    dangerous: false,
  },
  'dns-flush': {
    label: '刷新 DNS 缓存',
    description: '清除本地 DNS 缓存',
    icon: 'dns',
    category: 'network',
    cmd: 'ipconfig',
    args: ['/flushdns'],
    timeout: 5000,
    linuxCmd: 'systemd-resolve',
    linuxArgs: ['--flush-caches'],
    dangerous: true,
    confirmMessage: '确定要刷新 DNS 缓存吗？',
  },
  'uptime': {
    label: '系统运行时间',
    description: '查看系统启动时间和负载',
    icon: 'uptime',
    category: 'system',
    cmd: 'uptime',
    args: [],
    timeout: 5000,
    dangerous: false,
  },
  'mem-info': {
    label: '内存使用详情',
    description: '查看内存使用情况',
    icon: 'disk',
    category: 'system',
    cmd: 'free',
    args: ['-h'],
    timeout: 5000,
    winCmd: 'wmic',
    winArgs: ['OS', 'get', 'FreePhysicalMemory,TotalVisibleMemorySize', '/format:csv'],
    dangerous: false,
  },
}

// 获取可用命令列表
router.get('/list', (req, res) => {
  const commands = Object.entries(PREDEFINED_COMMANDS).map(([id, cmd]) => ({
    id,
    label: cmd.label,
    description: cmd.description,
    icon: cmd.icon,
    category: cmd.category,
    needsHost: cmd.needsHost || false,
    dangerous: cmd.dangerous || false,
    confirmMessage: cmd.confirmMessage || null,
  }))
  res.json({ commands })
})

// 执行预定义命令
router.post('/execute', async (req, res) => {
  const { commandId, host } = req.body

  if (!commandId || typeof commandId !== 'string') {
    return res.status(400).json({ error: '缺少 commandId 参数' })
  }

  const cmdDef = PREDEFINED_COMMANDS[commandId]
  if (!cmdDef) {
    return res.status(400).json({ error: '未知的命令' })
  }

  if (cmdDef.needsHost && !host) {
    return res.status(400).json({ error: '该命令需要提供 host 参数' })
  }

  // 严格校验 host 参数：仅允许域名和 IP 格式，防止 shell 注入
  if (host) {
    const HOST_SAFE_REGEX = /^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?(:\d{1,5})?$/
    if (!HOST_SAFE_REGEX.test(host)) {
      return res.status(400).json({ error: 'host 参数格式不合法，仅允许域名和 IP 地址' })
    }
  }

  try {
    // 根据平台选择命令和参数
    let cmd = cmdDef.cmd
    let args = cmdDef.args

    if (process.platform === 'win32' && cmdDef.winArgs) {
      args = cmdDef.winArgs
      cmd = cmdDef.winCmd || cmd
    } else if (process.platform === 'linux' && cmdDef.linuxCmd) {
      cmd = cmdDef.linuxCmd
      args = cmdDef.linuxArgs
    }

    // 替换 $HOST 占位符
    if (host) {
      args = args.map(a => a.replace('$HOST', host))
    }

    const options = { timeout: cmdDef.timeout, encoding: 'utf8' }
    let stdout, stderr

    if (cmdDef.shell) {
      const shellCmd = `${cmd} ${args.join(' ')}`
      const result = await execFileAsync('sh', ['-c', shellCmd], options).catch(e => ({
        stdout: e.stdout || '',
        stderr: e.stderr || e.message,
      }))
      stdout = result.stdout
      stderr = result.stderr
    } else {
      try {
        const result = await execFileAsync(cmd, args, options)
        stdout = result.stdout
        stderr = result.stderr
      } catch (e) {
        stdout = e.stdout || ''
        stderr = e.stderr || e.message
      }
    }

    logger.info({ commandId, host }, 'Quick command executed')

    // 记录活动日志
    try {
      const { appendActivity } = await import('../services/activity.js')
      await appendActivity({
        type: 'command',
        title: `执行命令: ${cmdDef.label}`,
        detail: host ? `目标: ${host}` : undefined,
        status: 'success',
      })
    } catch { /* activity logging is optional */ }

    res.json({
      success: true,
      output: (stdout || '').trim(),
      error: (stderr || '').trim(),
      commandId,
    })
  } catch (error) {
    logger.error({ err: error.message, commandId }, 'Quick command failed')

    // 记录失败日志
    try {
      const { appendActivity } = await import('../services/activity.js')
      await appendActivity({
        type: 'command',
        title: `命令失败: ${cmdDef.label}`,
        detail: error.message,
        status: 'error',
      })
    } catch { /* ignore */ }

    res.json({
      success: false,
      output: '',
      error: error.message,
      commandId,
    })
  }
})

export default router

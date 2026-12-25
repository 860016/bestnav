import { Router } from 'express'
import net from 'net'
import http from 'http'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { logger } from '../utils/logger.js'

const execFileAsync = promisify(execFile)

const router = Router()

// ── Docker 连接方式 ──────────────────────────────────────
// 支持多种连接方式，按优先级尝试：
// 1. 环境变量 DOCKER_HOST
// 2. Unix Socket: /var/run/docker.sock 等
// 3. Windows Named Pipe
// 4. TCP 连接
// 5. docker CLI 命令回退（最通用，只要 docker 命令可用即可）

const DOCKER_SOCKETS = [
  { type: 'unix', path: '/var/run/docker.sock' },
  { type: 'unix', path: '/run/docker.sock' },
  { type: 'unix', path: '/host-run/docker.sock' },
  { type: 'unix', path: '/host/var/run/docker.sock' },
  { type: 'pipe', path: '//./pipe/docker_engine' },
  { type: 'tcp', host: '127.0.0.1', port: 2375 },
  { type: 'tcp', host: 'host.docker.internal', port: 2375 },
  { type: 'tcp', host: '172.17.0.1', port: 2375 },
]

// 环境变量覆盖：DOCKER_HOST=tcp://host:port 或 unix:///var/run/docker.sock
function getDockerHostFromEnv() {
  const dockerHost = process.env.DOCKER_HOST
  if (!dockerHost) return null
  if (dockerHost.startsWith('unix://')) {
    return { type: 'unix', path: dockerHost.replace('unix://', '') }
  }
  if (dockerHost.startsWith('tcp://')) {
    try {
      const url = new URL(dockerHost)
      return { type: 'tcp', host: url.hostname, port: parseInt(url.port) || 2375 }
    } catch { return null }
  }
  if (dockerHost.startsWith('npipe://')) {
    return { type: 'pipe', path: dockerHost.replace('npipe://', '//./pipe/') }
  }
  return null
}

// 缓存可用的连接方式，避免每次请求都探测
let cachedConnection = null
let cachedConnectionTime = 0
const CONNECTION_CACHE_TTL = 30000 // 30 秒缓存

/** 探测可用的 Docker 连接方式 */
async function detectDockerConnection() {
  const now = Date.now()
  if (cachedConnection && (now - cachedConnectionTime) < CONNECTION_CACHE_TTL) {
    return cachedConnection
  }

  logger.info('Detecting Docker connection...')

  // 优先使用环境变量
  const envHost = getDockerHostFromEnv()
  if (envHost) {
    const available = await testConnection(envHost)
    if (available) {
      cachedConnection = envHost
      cachedConnectionTime = now
      logger.info({ connection: envHost }, 'Docker connection detected (from env)')
      return envHost
    }
    logger.warn({ envHost }, 'DOCKER_HOST env set but connection failed')
  }

  // 优先尝试 curl + socket（最可靠，因为 curl 对 Unix socket 支持最好）
  const curlAvailable = await testCurlDocker()
  if (curlAvailable) {
    const curlConn = { type: 'curl' }
    cachedConnection = curlConn
    cachedConnectionTime = now
    logger.info('Docker connection via curl + socket')
    return curlConn
  }

  // 尝试 docker CLI 命令
  const cliAvailable = await testDockerCli()
  if (cliAvailable) {
    const cliConn = { type: 'cli' }
    cachedConnection = cliConn
    cachedConnectionTime = now
    logger.info('Docker connection via CLI fallback')
    return cliConn
  }

  // 依次尝试预定义的连接方式（Node.js 原生 socket）
  for (const conn of DOCKER_SOCKETS) {
    const available = await testConnection(conn)
    if (available) {
      cachedConnection = conn
      cachedConnectionTime = now
      logger.info({ connection: conn }, 'Docker connection detected')
      return conn
    }
  }

  cachedConnection = null
  cachedConnectionTime = now
  return null
}

/** 测试 docker CLI 是否可用 */
async function testDockerCli() {
  try {
    const { stdout } = await execFileAsync('docker', ['info', '--format', '{{.ServerVersion}}'], {
      timeout: 5000,
      env: { ...process.env, DOCKER_HOST: process.env.DOCKER_HOST || '' }
    })
    return !!stdout.trim()
  } catch {
    return false
  }
}

/** 测试 curl 是否能访问 Docker API */
async function testCurlDocker() {
  try {
    // 尝试用 curl 访问 Docker socket
    const { stdout } = await execFileAsync('curl', [
      '-s', '--unix-socket', '/var/run/docker.sock',
      'http://localhost/v1.24/_ping'
    ], { timeout: 5000 })
    return stdout.trim() === 'OK'
  } catch {
    // 尝试其他 socket 路径
    for (const sockPath of ['/run/docker.sock', '/host-run/docker.sock', '/host/var/run/docker.sock']) {
      try {
        const { stdout } = await execFileAsync('curl', [
          '-s', '--unix-socket', sockPath,
          'http://localhost/v1.24/_ping'
        ], { timeout: 5000 })
        if (stdout.trim() === 'OK') return true
      } catch { /* try next */ }
    }
    return false
  }
}

/** 测试单个连接方式是否可用 */
function testConnection(conn) {
  return new Promise((resolve) => {
    if (conn.type === 'tcp') {
      // TCP 连接：发送一个简单的 HTTP 请求测试
      const req = http.request({
        hostname: conn.host,
        port: conn.port,
        path: '/v1.24/_ping',
        method: 'GET',
        timeout: 3000,
      }, (res) => {
        res.resume()
        resolve(res.statusCode === 200)
      })
      req.on('error', () => resolve(false))
      req.on('timeout', () => { req.destroy(); resolve(false) })
      req.end()
    } else {
      // Unix Socket / Named Pipe
      const socket = net.connect(conn.path, () => {
        socket.destroy()
        resolve(true)
      })
      socket.on('error', () => resolve(false))
      socket.setTimeout(3000, () => {
        socket.destroy()
        resolve(false)
      })
    }
  })
}

/** 通过 Unix Socket / Named Pipe 发送 HTTP 请求到 Docker Engine API */
function dockerRequestSocket(socketPath, apiPath, method = 'GET') {
  return new Promise((resolve, reject) => {
    const socket = net.connect(socketPath, () => {
      const req = `${method} ${apiPath} HTTP/1.0\r\nHost: localhost\r\nAccept: application/json\r\n\r\n`
      socket.write(req)
    })

    let data = ''
    socket.on('data', (chunk) => { data += chunk.toString() })
    socket.on('end', () => {
      try {
        const headerEnd = data.indexOf('\r\n\r\n')
        if (headerEnd === -1) {
          reject(new Error('Invalid Docker API response'))
          return
        }
        const body = data.substring(headerEnd + 4)
        let jsonStr = body
        // chunked encoding 解析
        if (/^[0-9a-f]+\r\n/i.test(jsonStr)) {
          const chunks = []
          const lines = jsonStr.split('\r\n')
          for (let i = 0; i < lines.length; i++) {
            const size = parseInt(lines[i], 16)
            if (size > 0 && lines[i + 1]) {
              chunks.push(lines[i + 1])
              i++
            }
          }
          jsonStr = chunks.join('')
        }
        resolve(JSON.parse(jsonStr))
      } catch (e) {
        reject(e)
      }
    })
    socket.on('error', reject)
    socket.setTimeout(10000, () => {
      socket.destroy()
      reject(new Error('Docker API timeout'))
    })
  })
}

/** 通过 TCP 发送 HTTP 请求到 Docker Engine API */
function dockerRequestTcp(host, port, apiPath, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: host,
      port,
      path: apiPath,
      method,
      headers: { Accept: 'application/json' },
      timeout: 10000,
    }, (res) => {
      let data = ''
      res.on('data', (chunk) => { data += chunk.toString() })
      res.on('end', () => {
        try {
          resolve(JSON.parse(data))
        } catch (e) {
          reject(e)
        }
      })
    })
    req.on('error', reject)
    req.on('timeout', () => { req.destroy(); reject(new Error('Docker API timeout')) })
    req.end()
  })
}

/** 通过 docker CLI 执行命令并解析 JSON 输出 */
async function dockerRequestCli(apiPath, method = 'GET') {
  // 将 API 路径映射为 docker CLI 命令
  // /containers/json?all=true -> docker ps -a --format json
  // /images/json -> docker images --format json
  // /containers/{id}/stats?stream=false -> docker stats --no-stream --format json
  const env = { ...process.env, DOCKER_HOST: process.env.DOCKER_HOST || '' }

  if (apiPath.startsWith('/containers/json')) {
    const all = apiPath.includes('all=true')
    const { stdout } = await execFileAsync('docker', [
      'ps', all ? '-a' : '', '--format', '{{json .}}'
    ].filter(Boolean), { timeout: 15000, env, maxBuffer: 5 * 1024 * 1024 })

    if (!stdout.trim()) return []
    return stdout.trim().split('\n').map(line => {
      try { return JSON.parse(line) } catch { return null }
    }).filter(Boolean).map(c => ({
      Id: c.ID,
      Names: [c.Names ? `/${c.Names.split(',')[0]}` : '/unknown'],
      Image: c.Image || 'unknown',
      State: c.State || 'unknown',
      Status: c.Status || '',
      Created: 0,
      Ports: [],
    }))
  }

  if (apiPath.startsWith('/images/json')) {
    const { stdout } = await execFileAsync('docker', [
      'images', '--format', '{{json .}}'
    ], { timeout: 15000, env, maxBuffer: 5 * 1024 * 1024 })

    if (!stdout.trim()) return []
    return stdout.trim().split('\n').map(line => {
      try { return JSON.parse(line) } catch { return null }
    }).filter(Boolean)
  }

  if (apiPath.match(/\/containers\/[^/]+\/stats/)) {
    const containerId = apiPath.match(/\/containers\/([^/]+)\/stats/)?.[1]
    if (!containerId) throw new Error('Invalid stats path')

    const { stdout } = await execFileAsync('docker', [
      'stats', containerId, '--no-stream', '--format', '{{json .}}'
    ], { timeout: 15000, env, maxBuffer: 1024 * 1024 })

    if (!stdout.trim()) return null
    try {
      const s = JSON.parse(stdout.trim())
      // 将 CLI 格式转换为 API 格式
      const cpuStr = s.CPUPerc || '0%'
      const memStr = s.MemUsage || '0 / 0'
      const netStr = s.NetIO || '0 / 0'

      const cpuPercent = parseFloat(cpuStr.replace('%', ''))
      const memParts = memStr.split(' / ')
      const memUsage = parseDockerSize(memParts[0])
      const netParts = netStr.split(' / ')
      const netRx = parseDockerSize(netParts[0])
      const netTx = parseDockerSize(netParts[1])

      return {
        cpu_stats: { cpu_usage: { total_usage: 0 }, system_cpu_usage: 0, online_cpus: 1 },
        precpu_stats: { cpu_usage: { total_usage: 0 }, system_cpu_usage: 0 },
        memory_stats: { usage: memUsage },
        networks: { eth0: { rx_bytes: netRx, tx_bytes: netTx } },
        // 额外字段，供上层直接使用
        _cliCpuPercent: cpuPercent,
        _cliMemUsage: memUsage,
        _cliNetRx: netRx,
        _cliNetTx: netTx,
      }
    } catch {
      return null
    }
  }

  // 其他未知路径，尝试用 docker CLI 的通用方式
  throw new Error(`CLI mode does not support API path: ${apiPath}`)
}

/** 解析 docker stats 中的大小字符串 (如 "1.5GiB", "200MiB") */
function parseDockerSize(str) {
  if (!str || str === '0') return 0
  const match = str.match(/([\d.]+)\s*(KiB|MiB|GiB|TiB|kB|MB|GB|TB|B)/i)
  if (!match) return 0
  const num = parseFloat(match[1])
  const unit = match[2].toLowerCase()
  const multipliers = { b: 1, kib: 1024, kb: 1000, mib: 1024**2, mb: 1000**2, gib: 1024**3, gb: 1000**3, tib: 1024**4, tb: 1000**4 }
  return Math.round(num * (multipliers[unit] || 1))
}

/** 通过 curl + Docker socket 发送请求（最可靠的方式） */
async function dockerRequestCurl(apiPath) {
  const socketPaths = ['/var/run/docker.sock', '/run/docker.sock', '/host-run/docker.sock', '/host/var/run/docker.sock']
  for (const sockPath of socketPaths) {
    try {
      const { stdout, stderr } = await execFileAsync('curl', [
        '-s',
        '--unix-socket', sockPath,
        '-H', 'Accept: application/json',
        '-H', 'Host: localhost',
        // 使用 HTTP/1.0 避免 chunked encoding 问题
        '-0',
        `http://localhost${apiPath}`
      ], { timeout: 15000, maxBuffer: 5 * 1024 * 1024 })

      if (stdout.trim()) {
        try {
          return JSON.parse(stdout)
        } catch {
          // 可能是 chunked encoding，尝试提取 JSON
          const trimmed = stdout.trim()
          // chunked encoding 格式: hex\r\ndata\r\n...0\r\n\r\n
          if (/^[0-9a-f]+\r\n/i.test(trimmed)) {
            const chunks = []
            const lines = trimmed.split('\r\n')
            for (let i = 0; i < lines.length; i++) {
              const size = parseInt(lines[i], 16)
              if (size > 0 && lines[i + 1]) {
                chunks.push(lines[i + 1])
                i++
              }
            }
            const jsonStr = chunks.join('')
            try {
              return JSON.parse(jsonStr)
            } catch {
              logger.warn({ socketPath: sockPath, apiPath, sample: jsonStr.substring(0, 200) }, 'Failed to parse chunked Docker API response')
            }
          }
          logger.warn({ socketPath: sockPath, apiPath, sample: trimmed.substring(0, 200) }, 'Failed to parse Docker API response via curl')
        }
      } else if (stderr?.trim()) {
        logger.debug({ socketPath: sockPath, apiPath, stderr: stderr.substring(0, 200) }, 'curl stderr output')
      }
    } catch (e) {
      logger.debug({ socketPath: sockPath, apiPath, err: e.message }, 'curl Docker request failed')
    }
  }
  throw new Error('curl: 所有 Docker socket 路径均不可用')
}

/** 统一的 Docker API 请求入口 */
async function dockerRequest(apiPath, method = 'GET') {
  const conn = await detectDockerConnection()
  if (!conn) {
    throw new Error('Docker 不可用，无法连接 Docker Engine')
  }

  logger.debug({ connType: conn.type, apiPath }, 'Docker API request')

  try {
    if (conn.type === 'cli') {
      return await dockerRequestCli(apiPath, method)
    } else if (conn.type === 'curl') {
      return await dockerRequestCurl(apiPath)
    } else if (conn.type === 'tcp') {
      return await dockerRequestTcp(conn.host, conn.port, apiPath, method)
    } else {
      return await dockerRequestSocket(conn.path, apiPath, method)
    }
  } catch (e) {
    // 如果当前连接方式失败，清除缓存并重试一次
    logger.warn({ connType: conn.type, apiPath, err: e.message }, 'Docker request failed with cached connection, clearing cache and retrying')
    cachedConnection = null
    cachedConnectionTime = 0

    const retryConn = await detectDockerConnection()
    if (!retryConn || retryConn.type === conn.type) {
      throw e
    }

    logger.info({ newConnType: retryConn.type, apiPath }, 'Retrying with different connection type')

    if (retryConn.type === 'cli') {
      return await dockerRequestCli(apiPath, method)
    } else if (retryConn.type === 'curl') {
      return await dockerRequestCurl(apiPath)
    } else if (retryConn.type === 'tcp') {
      return await dockerRequestTcp(retryConn.host, retryConn.port, apiPath, method)
    } else {
      return await dockerRequestSocket(retryConn.path, apiPath, method)
    }
  }
}

/** 检查 Docker 是否可用 */
async function isDockerAvailable() {
  const conn = await detectDockerConnection()
  return conn !== null
}

// ── Docker containers ──────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    // 检查 Docker 是否可用
    const available = await isDockerAvailable()
    if (!available) {
      logger.warn('Docker not available - no connection method succeeded')
      return res.json({
        isOnline: false, totalContainers: 0, runningContainers: 0,
        stoppedContainers: 0, totalImages: 0, containers: [],
        error: 'Docker 不可用。请确保：1) Docker 服务已启动 2) 容器已挂载 /var/run/docker.sock 3) 设置环境变量 DOCKER_HOST'
      })
    }

    // 获取所有容器（包括停止的）
    const containers = await dockerRequest('/containers/json?all=true')

    // 获取所有镜像
    let images = []
    try {
      images = await dockerRequest('/images/json')
    } catch (e) {
      logger.debug({ err: e.message }, 'Images fetch failed')
    }

    // 获取运行中容器的资源使用统计
    const containerList = (containers || []).map(c => {
      const name = (c.Names?.[0] || 'unknown').replace(/^\//, '')
      const isRunning = c.State === 'running'
      return {
        name,
        status: isRunning ? 'running' : (c.State || 'stopped'),
        image: c.Image || 'unknown',
        created: c.Created,
        ports: c.Ports || [],
        cpu: 0,
        memory: 0,
        networkRx: 0,
        networkTx: 0,
      }
    })

    // 获取运行中容器的资源统计（使用容器 ID 而非名称，避免特殊字符问题）
    const runningContainers = containerList.filter(c => c.status === 'running')
    // 构建 name -> id 映射
    const nameToId = {}
    for (const c of (containers || [])) {
      const name = (c.Names?.[0] || '').replace(/^\//, '')
      if (name && c.Id) nameToId[name] = c.Id
    }

    for (const container of runningContainers) {
      try {
        const containerId = nameToId[container.name] || container.name
        const stats = await dockerRequest(`/containers/${containerId}/stats?stream=false`)
        if (stats) {
          // CLI 模式直接使用预解析的数据
          if (stats._cliCpuPercent !== undefined) {
            container.cpu = Math.round(stats._cliCpuPercent * 100) / 100
            container.memory = Math.round((stats._cliMemUsage / (1024 * 1024)) * 100) / 100
            container.networkRx = stats._cliNetRx || 0
            container.networkTx = stats._cliNetTx || 0
          } else {
            // API 模式：CPU 百分比
            const cpuDelta = stats.cpu_stats?.cpu_usage?.total_usage - stats.precpu_stats?.cpu_usage?.total_usage
            const systemDelta = stats.cpu_stats?.system_cpu_usage - stats.precpu_stats?.system_cpu_usage
            const cpuCount = stats.cpu_stats?.online_cpus || 1
            if (systemDelta > 0 && cpuDelta > 0) {
              container.cpu = Math.round(((cpuDelta / systemDelta) * cpuCount * 100) * 100) / 100
            }

            // 内存使用 (MiB)
            const memUsage = stats.memory_stats?.usage || 0
            container.memory = Math.round((memUsage / (1024 * 1024)) * 100) / 100

            // 网络统计
            const networks = stats.networks || {}
            for (const net of Object.values(networks)) {
              container.networkRx += (net.rx_bytes || 0)
              container.networkTx += (net.tx_bytes || 0)
            }
          }
        }
      } catch (e) {
        logger.debug({ err: e.message, container: container.name }, 'Container stats fetch failed')
      }
    }

    const runningCount = containerList.filter(c => c.status === 'running').length
    const stoppedCount = containerList.filter(c => c.status !== 'running').length

    logger.info({ running: runningCount, stopped: stoppedCount, images: images.length }, 'Docker stats fetched')

    res.json({
      isOnline: true,
      totalContainers: containerList.length,
      runningContainers: runningCount,
      stoppedContainers: stoppedCount,
      totalImages: (images || []).length,
      containers: containerList
    })
  } catch (error) {
    logger.error({ err: error.message, stack: error.stack }, 'Docker stats error')
    res.json({
      isOnline: false, totalContainers: 0, runningContainers: 0,
      stoppedContainers: 0, totalImages: 0, containers: [],
      error: `Docker 连接失败: ${error.message}。请确保 Docker 服务已启动且容器已挂载 /var/run/docker.sock`
    })
  }
})

// ── Docker container actions ──────────────────────────────
// 启动/停止/重启容器
router.post('/:name/start', async (req, res) => {
  try {
    const containerName = req.params.name
    // 校验容器名合法性（防注入）
    if (!/^[a-zA-Z0-9_.-]+$/.test(containerName)) {
      return res.status(400).json({ success: false, message: '无效的容器名称' })
    }

    // 查找容器 ID
    const containers = await dockerRequest('/containers/json?all=true')
    const target = (containers || []).find(c =>
      (c.Names?.[0] || '').replace(/^\//, '') === containerName
    )
    if (!target) {
      return res.status(404).json({ success: false, message: `容器 ${containerName} 不存在` })
    }

    await dockerRequest(`/containers/${target.Id}/start`, 'POST')
    logger.info({ container: containerName }, 'Container started')
    res.json({ success: true, message: `容器 ${containerName} 已启动` })
  } catch (error) {
    logger.error({ err: error.message, container: req.params.name }, 'Container start failed')
    res.status(500).json({ success: false, message: `启动失败: ${error.message}` })
  }
})

router.post('/:name/stop', async (req, res) => {
  try {
    const containerName = req.params.name
    if (!/^[a-zA-Z0-9_.-]+$/.test(containerName)) {
      return res.status(400).json({ success: false, message: '无效的容器名称' })
    }

    const containers = await dockerRequest('/containers/json?all=true')
    const target = (containers || []).find(c =>
      (c.Names?.[0] || '').replace(/^\//, '') === containerName
    )
    if (!target) {
      return res.status(404).json({ success: false, message: `容器 ${containerName} 不存在` })
    }

    await dockerRequest(`/containers/${target.Id}/stop`, 'POST')
    logger.info({ container: containerName }, 'Container stopped')
    res.json({ success: true, message: `容器 ${containerName} 已停止` })
  } catch (error) {
    logger.error({ err: error.message, container: req.params.name }, 'Container stop failed')
    res.status(500).json({ success: false, message: `停止失败: ${error.message}` })
  }
})

router.post('/:name/restart', async (req, res) => {
  try {
    const containerName = req.params.name
    if (!/^[a-zA-Z0-9_.-]+$/.test(containerName)) {
      return res.status(400).json({ success: false, message: '无效的容器名称' })
    }

    const containers = await dockerRequest('/containers/json?all=true')
    const target = (containers || []).find(c =>
      (c.Names?.[0] || '').replace(/^\//, '') === containerName
    )
    if (!target) {
      return res.status(404).json({ success: false, message: `容器 ${containerName} 不存在` })
    }

    await dockerRequest(`/containers/${target.Id}/restart`, 'POST')
    logger.info({ container: containerName }, 'Container restarted')
    res.json({ success: true, message: `容器 ${containerName} 已重启` })
  } catch (error) {
    logger.error({ err: error.message, container: req.params.name }, 'Container restart failed')
    res.status(500).json({ success: false, message: `重启失败: ${error.message}` })
  }
})

export default router

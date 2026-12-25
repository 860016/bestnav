import { Router } from 'express'
import os from 'os'
import dns from 'dns/promises'
import fs from 'fs'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { logger } from '../utils/logger.js'

const execFileAsync = promisify(execFile)

const router = Router()

// ── IP information ─────────────────────────────────────────
router.get('/ip', async (req, res) => {
  try {
    let publicIp = '未知'
    let isp = '未知'
    let location = '未知'

    // 公网 IP + ISP/位置：使用能返回详细信息的 API
    const ipApis = [
      { url: 'https://ipapi.co/json/', parse: (d) => ({ ip: d.ip, org: d.org, city: d.city, country: d.country_name, region: d.region }) },
      { url: 'https://ipwho.is/', parse: (d) => ({ ip: d.ip, org: d.connection?.isp, city: d.city, country: d.country, region: d.region }) },
      { url: 'http://ip-api.com/json/?lang=zh-CN', parse: (d) => ({ ip: d.query, org: d.isp, city: d.city, country: d.country, region: d.regionName }) },
      { url: 'https://api.ip.sb/geoip', parse: (d) => ({ ip: d.ip, org: d.organization, city: d.city, country: d.country, region: d.region }) },
      { url: 'https://api.ipify.org?format=json', parse: (d) => ({ ip: d.ip, org: null, city: null, country: null }) },
    ]

    // 并行请求所有 API
    const results = await Promise.allSettled(
      ipApis.map(async (api) => {
        const response = await fetch(api.url, {
          headers: { 'Accept': 'application/json' },
          signal: AbortSignal.timeout(8000),
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const data = await response.json()
        const parsed = api.parse(data)
        if (!parsed.ip) throw new Error('No IP in response')
        return parsed
      })
    )

    // 优先取带 ISP/位置信息的结果
    let bestResult = null
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.ip) {
        bestResult = r.value
        if (r.value.org && r.value.org !== '未知') break // 找到有 ISP 的就停
      }
    }

    if (bestResult) {
      publicIp = bestResult.ip
      isp = bestResult.org || '未知'
      const locationParts = [bestResult.city, bestResult.region, bestResult.country].filter(Boolean)
      location = locationParts.join(', ') || '未知'
    }

    if (publicIp === '未知') {
      logger.warn('All IP APIs failed')
    }

    // ── 内网 IP：获取宿主机 IP（Docker 环境下） ──
    let localIp = '未知'

    // 方法 1: 环境变量（飞牛 NAS 等容器平台可能设置）
    const envIp = process.env.HOST_IP || process.env.FN_HOST_IP || process.env.LOCAL_IP || process.env.HOST_GATEWAY
    if (envIp) {
      localIp = envIp
      logger.info({ localIp, source: 'env' }, 'Local IP from env')
    }

    // 方法 2: 通过默认网关获取宿主机 IP（Docker 中最可靠的方式）
    if (localIp === '未知') {
      try {
        // 读取路由表获取默认网关
        const routePaths = ['/proc/net/route', '/host-proc/net/route', '/host/proc/net/route']
        for (const p of routePaths) {
          try {
            const routeData = await fs.promises.readFile(p, 'utf8')
            const lines = routeData.trim().split('\n')
            for (const line of lines.slice(1)) {
              const parts = line.trim().split(/\s+/)
              // 目标 00000000 = 默认路由, 网关在第三列
              if (parts[1] === '00000000' && parts[2] !== '00000000') {
                // 将十六进制 IP 转为点分十进制（小端序）
                const hex = parts[2]
                const gateway = [
                  parseInt(hex.substr(6, 2), 16),
                  parseInt(hex.substr(4, 2), 16),
                  parseInt(hex.substr(2, 2), 16),
                  parseInt(hex.substr(0, 2), 16),
                ].join('.')
                if (gateway && !gateway.startsWith('0.')) {
                  localIp = gateway
                  logger.info({ localIp, source: 'gateway' }, 'Local IP from default gateway')
                  break
                }
              }
            }
            if (localIp !== '未知') break
          } catch { /* try next */ }
        }
      } catch { /* fallback */ }
    }

    // 方法 3: 通过 ip route 命令获取默认网关
    if (localIp === '未知') {
      try {
        const { stdout } = await execFileAsync('ip', ['route', 'show', 'default'], { timeout: 3000 })
        const match = stdout.match(/via\s+(\d+\.\d+\.\d+\.\d+)/)
        if (match && !match[1].startsWith('0.')) {
          localIp = match[1]
          logger.info({ localIp, source: 'ip-route' }, 'Local IP from ip route')
        }
      } catch { /* command not available */ }
    }

    // 方法 4: 从宿主机 /proc/net/fib_trie 读取
    if (localIp === '未知') {
      try {
        const fibPaths = [
          '/host-proc/net/fib_trie',
          '/host-disk/proc/net/fib_trie',
          '/host/proc/net/fib_trie',
          '/proc/net/fib_trie',
        ]
        let fibTrie = null
        for (const p of fibPaths) {
          try {
            fibTrie = await fs.promises.readFile(p, 'utf8')
            break
          } catch { /* try next */ }
        }

        if (fibTrie) {
          const localIps = []
          const lines = fibTrie.split('\n')
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].includes('/32 host LOCAL')) {
              const match = lines[i - 1]?.match(/\s+(\d+\.\d+\.\d+\.\d+)/)
              if (match && !match[1].startsWith('127.') && !match[1].startsWith('0.')) {
                localIps.push(match[1])
              }
            }
          }
          if (localIps.length > 0) {
            localIp = localIps.find(ip => ip.startsWith('192.168.') || ip.startsWith('10.')) || localIps[0]
            logger.info({ localIp, source: 'fib_trie' }, 'Local IP from fib_trie')
          }
        }
      } catch {
        // 回退到下一个方法
      }
    }

    // 方法 5: 从 ARP 表获取
    if (localIp === '未知') {
      try {
        const arpPaths = ['/host-proc/net/arp', '/host-disk/proc/net/arp', '/host/proc/net/arp', '/proc/net/arp']
        for (const p of arpPaths) {
          try {
            const arp = await fs.promises.readFile(p, 'utf8')
            const lines = arp.split('\n').slice(1)
            for (const line of lines) {
              const match = line.match(/^(\d+\.\d+\.\d+\.\d+)\s+\S+\s+\S+\s+(\S+)/)
              if (match && match[2] !== '00:00:00:00:00:00' && !match[1].startsWith('127.')) {
                localIp = match[1]
                break
              }
            }
            if (localIp !== '未知') break
          } catch { /* try next */ }
        }
      } catch { /* fallback */ }
    }

    // 方法 6: 从 os.networkInterfaces() 获取，排除 Docker/虚拟接口
    if (localIp === '未知') {
      const networkInterfaces = os.networkInterfaces()
      const excludedPatterns = ['docker', 'br-', 'veth', 'lo', 'tun', 'virbr', 'wg']

      const physicalInterfaces = Object.entries(networkInterfaces)
        .filter(([name]) => !excludedPatterns.some(p => name.startsWith(p)))
        .flatMap(([, ifaces]) => ifaces || [])

      for (const iface of physicalInterfaces) {
        if (!iface.internal && iface.family === 'IPv4') {
          if (iface.address.startsWith('192.168.') || iface.address.startsWith('10.')) {
            localIp = iface.address
            break
          }
        }
      }

      if (localIp === '未知') {
        for (const iface of physicalInterfaces) {
          if (!iface.internal && iface.family === 'IPv4') {
            localIp = iface.address
            break
          }
        }
      }

      if (localIp === '未知') {
        Object.entries(networkInterfaces).forEach(([, interfaces]) => {
          interfaces?.forEach(iface => {
            if (!iface.internal && iface.family === 'IPv4' && localIp === '未知') {
              localIp = iface.address
            }
          })
        })
      }
    }

    res.json({ publicIp, localIp, isp, location })
  } catch (error) {
    logger.error({ err: error.message }, 'IP info error')
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// ── Ping test ──────────────────────────────────────────────
const HOST_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9.-]+[a-zA-Z0-9]$/

router.get('/ping', async (req, res) => {
  const net = await import('net')

  const targets = [
    { name: 'Baidu', host: 'baidu.com', port: 443 },
    { name: 'QQ', host: 'qq.com', port: 443 },
    { name: 'Alibaba', host: 'alibaba.com', port: 443 },
    { name: 'Douyin', host: 'douyin.com', port: 443 },
    { name: 'GitHub', host: 'github.com', port: 443 },
    { name: 'Google', host: 'google.com', port: 443 },
    { name: 'YouTube', host: 'youtube.com', port: 443 },
    { name: 'TikTok', host: 'tiktok.com', port: 443 },
    { name: 'Cloudflare', host: 'cloudflare.com', port: 443 },
  ]

  const results = await Promise.allSettled(
    targets.map(async (target) => {
      if (!HOST_REGEX.test(target.host)) {
        return { name: target.name, host: target.host, ping: 0, alive: false }
      }

      try {
        const start = Date.now()
        const result = await new Promise((resolve) => {
          const socket = new net.Socket()
          socket.setTimeout(3000)
          socket.on('connect', () => {
            socket.destroy()
            resolve({ alive: true, ping: Math.min(Date.now() - start, 999) })
          })
          socket.on('timeout', () => {
            socket.destroy()
            resolve({ alive: false, ping: 0 })
          })
          socket.on('error', () => {
            socket.destroy()
            resolve({ alive: false, ping: 0 })
          })
          socket.connect(target.port, target.host)
        })
        return {
          name: target.name,
          host: target.host,
          ping: result.ping,
          alive: result.alive,
        }
      } catch {
        return {
          name: target.name,
          host: target.host,
          ping: 0,
          alive: false,
        }
      }
    })
  )

  res.json(results.map(r => r.status === 'fulfilled' ? r.value : {
    name: 'Unknown', host: '', ping: 0, alive: false
  }))
})

// ── IP-based city resolution (with memory cache, 5 min TTL) ──
let cachedLocation = null
let cachedLocationTime = 0
const LOCATION_CACHE_TTL = 5 * 60 * 1000

async function resolveCityByIp() {
  if (cachedLocation && Date.now() - cachedLocationTime < LOCATION_CACHE_TTL) {
    return cachedLocation
  }

  const ipApis = [
    { url: 'https://ipapi.co/json/', parse: (d) => ({ city: d.city, country: d.country_name, lat: d.latitude, lon: d.longitude }) },
    { url: 'https://ipwho.is/', parse: (d) => ({ city: d.city, country: d.country, lat: d.latitude, lon: d.longitude }) },
    { url: 'https://ip-api.com/json/', parse: (d) => ({ city: d.city, country: d.country, lat: d.lat, lon: d.lon }) },
  ]

  const results = await Promise.allSettled(
    ipApis.map(async (api) => {
      const response = await fetch(api.url, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(8000),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = await response.json()
      const parsed = api.parse(data)
      if (!parsed.city) throw new Error('No city in response')
      return parsed
    })
  )

  for (const r of results) {
    if (r.status === 'fulfilled') {
      cachedLocation = r.value
      cachedLocationTime = Date.now()
      return r.value
    }
  }
  return null
}

// ── Weather ───────────────────────────────────────────────
router.get('/weather', async (req, res) => {
  let { city } = req.query

  // 未指定城市时，通过公网 IP 自动定位
  if (!city || typeof city !== 'string' || city.length === 0) {
    const location = await resolveCityByIp()
    if (location) {
      city = location.city
    } else {
      city = 'Shanghai' // 最终兜底
    }
  }

  if (typeof city !== 'string' || city.length > 100) {
    return res.status(400).json({ error: 'Invalid city parameter' })
  }

  // 天气 API 优先级：和风天气（国内友好）→ wttr.in（国际通用）
  // 和风天气：免费版支持 1000 次/天，需注册获取 key
  const qweatherKey = process.env.QWEATHER_KEY

  if (qweatherKey) {
    try {
      // 先通过城市名获取 locationId
      const lookupRes = await fetch(
        `https://geoapi.qweather.com/v2/city/lookup?location=${encodeURIComponent(city)}&key=${qweatherKey}&lang=zh`,
        { headers: { 'Accept': 'application/json' }, signal: AbortSignal.timeout(8000) }
      )
      if (lookupRes.ok) {
        const lookupData = await lookupRes.json()
        const firstCity = lookupData?.location?.[0]
        if (firstCity) {
          const weatherRes = await fetch(
            `https://devapi.qweather.com/v7/weather/now?location=${firstCity.id}&key=${qweatherKey}&lang=zh`,
            { headers: { 'Accept': 'application/json' }, signal: AbortSignal.timeout(8000) }
          )
          if (weatherRes.ok) {
            const weatherData = await weatherRes.json()
            const now = weatherData?.now
            if (now) {
              return res.json({
                temperature: now.temp || '0',
                condition: now.text || '未知',
                humidity: now.humidity || '0',
                wind: now.windSpeed || '0',
                feelsLike: now.feelsLike || '0',
                visibility: now.vis || '0',
                uvIndex: '--',
                city: firstCity.name || city,
                country: firstCity.country || '',
              })
            }
          }
        }
      }
    } catch (e) {
      logger.warn({ err: e.message }, 'QWeather API failed, falling back to wttr.in')
    }
  }

  // 兜底：wttr.in
  try {
    const response = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(10000),
    })

    if (!response.ok) {
      throw new Error('Weather API error')
    }

    const data = await response.json()
    const current = data.current_condition?.[0]
    const weather = {
      temperature: current?.temp_C || '0',
      condition: current?.weatherDesc?.[0]?.value || '未知',
      humidity: current?.humidity || '0',
      wind: current?.windspeedKmph || '0',
      feelsLike: current?.FeelsLikeC || '0',
      visibility: current?.visibility || '0',
      uvIndex: current?.uvIndex || '0',
      city: data.nearest_area?.[0]?.areaName?.[0]?.value || city,
      country: data.nearest_area?.[0]?.country?.[0]?.value || ''
    }

    res.json(weather)
  } catch {
    // 两个 API 都不可用时返回明确标识
    res.json({
      temperature: '--',
      condition: '数据不可用',
      humidity: '--',
      wind: '--',
      feelsLike: '--',
      visibility: '--',
      uvIndex: '--',
      city,
      country: '',
      isMockData: true,
    })
  }
})

// ── Weather Forecast (next 3 days) ────────────────────────
router.get('/weather/forecast', async (req, res) => {
  let { city } = req.query

  if (!city || typeof city !== 'string' || city.length === 0) {
    const location = await resolveCityByIp()
    city = location?.city || 'Shanghai'
  }

  if (typeof city !== 'string' || city.length > 100) {
    return res.status(400).json({ error: 'Invalid city parameter' })
  }

  const qweatherKey = process.env.QWEATHER_KEY

  if (qweatherKey) {
    try {
      const lookupRes = await fetch(
        `https://geoapi.qweather.com/v2/city/lookup?location=${encodeURIComponent(city)}&key=${qweatherKey}&lang=zh`,
        { headers: { 'Accept': 'application/json' }, signal: AbortSignal.timeout(8000) }
      )
      if (lookupRes.ok) {
        const lookupData = await lookupRes.json()
        const firstCity = lookupData?.location?.[0]
        if (firstCity) {
          const forecastRes = await fetch(
            `https://devapi.qweather.com/v7/weather/3d?location=${firstCity.id}&key=${qweatherKey}&lang=zh`,
            { headers: { 'Accept': 'application/json' }, signal: AbortSignal.timeout(8000) }
          )
          if (forecastRes.ok) {
            const forecastData = await forecastRes.json()
            const days = forecastData?.daily || []
            return res.json({
              city: firstCity.name || city,
              forecast: days.map(d => ({
                date: d.fxDate || '',
                tempMax: d.tempMax || '--',
                tempMin: d.tempMin || '--',
                conditionDay: d.textDay || '未知',
                conditionNight: d.textNight || '',
                humidity: d.humidity || '--',
                windDay: d.windSpeedDay || '--',
                uvIndex: d.uvIndex || '--',
              }))
            })
          }
        }
      }
    } catch (e) {
      logger.warn({ err: e.message }, 'QWeather forecast API failed, falling back to wttr.in')
    }
  }

  // 兜底：wttr.in
  try {
    const response = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) throw new Error('Weather forecast API error')

    const data = await response.json()
    const days = data.weather || []
    return res.json({
      city: data.nearest_area?.[0]?.areaName?.[0]?.value || city,
      forecast: days.map(d => ({
        date: d.date || '',
        tempMax: d.maxtempC || '--',
        tempMin: d.mintempC || '--',
        conditionDay: d.hourly?.[4]?.weatherDesc?.[0]?.value || '未知',
        conditionNight: d.hourly?.[0]?.weatherDesc?.[0]?.value || '',
        humidity: d.hourly?.[4]?.humidity || '--',
        windDay: d.hourly?.[4]?.windspeedKmph || '--',
        uvIndex: d.uvIndex || '--',
      }))
    })
  } catch {
    return res.json({
      city,
      forecast: [],
      error: '预报数据不可用',
      isMockData: true,
    })
  }
})

// ── Health check (supports intranet via TCP connect) ──────
router.post('/health-check', async (req, res) => {
  const { urls } = req.body
  if (!Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: 'urls 参数必须是非空数组' })
  }
  if (urls.length > 30) {
    return res.status(400).json({ error: '最多同时检测 30 个 URL' })
  }

  const { createConnection } = await import('net')

  // 限制内网扫描范围：仅允许 RFC1918 私有地址段
  const ALLOWED_PRIVATE_REGEX = /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/
  // 允许的协议
  const ALLOWED_PROTOCOLS = /^https?:\/\//i
  // 私有 IP 正则
  const PRIVATE_IP_REGEX = /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.|0\.)/

  const results = await Promise.allSettled(
    urls.map(async (url) => {
      try {
        const parsed = new URL(url)

        // 内网地址：HTTP 请求检测（仅允许 RFC1918 私有地址段，防止端口扫描）
        if (ALLOWED_PRIVATE_REGEX.test(parsed.hostname)) {
          const controller = new AbortController()
          const start = Date.now()
          const timeout = setTimeout(() => controller.abort(), 5000)
          try {
            const response = await fetch(url, {
              method: 'HEAD',
              signal: controller.signal,
              redirect: 'follow',
            })
            clearTimeout(timeout)
            return { url, online: response.ok, responseTime: Date.now() - start }
          } catch {
            clearTimeout(timeout)
            // HTTP 请求失败时，回退到 TCP 端口检测
            return await new Promise((resolve) => {
              const startTcp = Date.now()
              const socket = createConnection({
                host: parsed.hostname,
                port: parseInt(parsed.port) || (parsed.protocol === 'https:' ? 443 : 80),
              })
              socket.setTimeout(3000)
              socket.on('connect', () => { const ms = Date.now() - startTcp; socket.destroy(); resolve({ url, online: true, responseTime: ms }) })
              socket.on('timeout', () => { socket.destroy(); resolve({ url, online: false }) })
              socket.on('error', () => { socket.destroy(); resolve({ url, online: false }) })
            })
          }
        }

        // 公网地址：HEAD 请求（复用 SSRF 防护逻辑）
        if (!ALLOWED_PROTOCOLS.test(url)) return { url, online: false }
        try {
          const addresses = await dns.resolve4(parsed.hostname)
          const hasPrivateIp = addresses.some(ip => PRIVATE_IP_REGEX.test(ip))
          if (hasPrivateIp) return { url, online: false }
        } catch { /* DNS 解析失败，允许继续 */ }

        const controller = new AbortController()
        const start = Date.now()
        const timeout = setTimeout(() => controller.abort(), 5000)
        const response = await fetch(url, {
          method: 'HEAD',
          signal: controller.signal,
          redirect: 'follow',
        })
        clearTimeout(timeout)
        return { url, online: response.ok, responseTime: Date.now() - start }
      } catch {
        return { url, online: false }
      }
    })
  )

  res.json(results.map(r => r.status === 'fulfilled' ? r.value : { url: '', online: false }))
})

// ── SSL certificate check ─────────────────────────────────
router.post('/ssl-check', async (req, res) => {
  const { urls } = req.body
  if (!Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: 'urls 参数必须是非空数组' })
  }
  if (urls.length > 20) {
    return res.status(400).json({ error: '最多同时检测 20 个 URL' })
  }

  const tls = await import('tls')

  const results = await Promise.allSettled(
    urls.map(async (url) => {
      try {
        const parsed = new URL(url)
        if (parsed.protocol !== 'https:') {
          return { url, error: '仅支持 HTTPS 地址' }
        }

        return await new Promise((resolve) => {
          const socket = tls.connect({
            host: parsed.hostname,
            port: parseInt(parsed.port) || 443,
            servername: parsed.hostname,
            rejectUnauthorized: false, // 允许自签名证书
          }, () => {
            const cert = socket.getPeerCertificate()
            socket.destroy()

            if (!cert || Object.keys(cert).length === 0) {
              return resolve({ url, error: '无法获取证书信息' })
            }

            if (!cert.valid_to) {
              return resolve({ url, error: '证书无有效期信息' })
            }

            const validTo = new Date(cert.valid_to)
            const now = new Date()
            const daysLeft = Math.floor((validTo - now) / 86400000)
            const validFrom = cert.valid_from ? new Date(cert.valid_from) : null

            resolve({
              url,
              hostname: parsed.hostname,
              issuer: cert.issuer?.O || cert.issuer?.CN || '未知',
              validFrom: validFrom ? validFrom.toISOString() : null,
              validTo: validTo.toISOString(),
              daysLeft,
              status: daysLeft <= 0 ? 'expired' : daysLeft <= 30 ? 'warning' : 'safe',
            })
          })

          socket.setTimeout(10000, () => {
            socket.destroy()
            resolve({ url, error: '连接超时(10s)' })
          })

          socket.on('error', (err) => {
            const errMsg = err.code === 'ENOTFOUND' ? '域名无法解析'
              : err.code === 'ECONNREFUSED' ? '连接被拒绝'
              : err.code === 'ECONNRESET' ? '连接被重置'
              : err.code === 'ETIMEDOUT' ? '连接超时'
              : err.code === 'EHOSTUNREACH' ? '主机不可达'
              : err.code === 'CERT_HAS_EXPIRED' ? '证书已过期'
              : err.code === 'DEPTH_ZERO_SELF_SIGNED_CERT' ? '自签名证书'
              : err.code === 'ERR_TLS_CERT_ALTNAME_INVALID' ? '证书域名不匹配'
              : err.message || err.code || '未知错误'
            resolve({ url, error: errMsg })
          })
        })
      } catch (e) {
        return { url, error: e.message }
      }
    })
  )

  res.json(results.map(r => r.status === 'fulfilled' ? r.value : { url: '', error: '检测失败' }))
})

// ── Wake-on-LAN ───────────────────────────────────────────
router.post('/wol', async (req, res) => {
  const { mac, broadcastIp } = req.body
  if (!mac || typeof mac !== 'string') {
    return res.status(400).json({ success: false, message: 'MAC 地址不能为空' })
  }

  // 校验 MAC 地址格式
  const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$/
  if (!macRegex.test(mac)) {
    return res.status(400).json({ success: false, message: 'MAC 地址格式无效' })
  }

  const dgram = await import('dgram')

  try {
    // 构造魔术包：6 个 0xFF + MAC 地址重复 16 次
    const macBytes = mac.split(/[:-]/).map(h => parseInt(h, 16))
    const magicPacket = Buffer.alloc(102)
    magicPacket.fill(0xFF, 0, 6)
    for (let i = 6; i < 102; i += 6) {
      Buffer.from(macBytes).copy(magicPacket, i)
    }

    const broadcast = broadcastIp || '255.255.255.255'

    await new Promise((resolve, reject) => {
      const socket = dgram.createSocket('udp4')
      socket.on('error', reject)
      socket.bind(() => {
        socket.setBroadcast(true)
        socket.send(magicPacket, 0, 102, 9, broadcast, (err) => {
          socket.close()
          if (err) reject(err)
          else resolve(undefined)
        })
      })
    })

    logger.info({ mac, broadcast }, 'WOL magic packet sent')
    res.json({ success: true, message: `魔术包已发送至 ${mac}` })
  } catch (error) {
    logger.error({ err: error.message, mac }, 'WOL failed')
    res.status(500).json({ success: false, message: `发送失败: ${error.message}` })
  }
})

// ── Port scan: detect listening ports on the host ──────────
router.get('/ports', async (req, res) => {
  try {
    const ports = []

    // 方法1: 使用 ss 命令（Linux）获取监听端口
    try {
      const { stdout } = await execFileAsync('ss', ['-tlnp'])
      const lines = stdout.trim().split('\n').slice(1) // skip header
      for (const line of lines) {
        const match = line.match(/LISTEN\s+\d+\s+\d+\s+([\d.:]+):(\d+)/)
        if (match) {
          const bindAddr = match[1]
          const port = parseInt(match[2])
          // 提取进程名
          const procMatch = line.match(/users:\(\("([^"]+)"/)
          const process = procMatch ? procMatch[1] : ''
          ports.push({ port, protocol: 'tcp', bindAddr, process })
        }
      }
    } catch {
      // ss 不可用，尝试 netstat
      try {
        const { stdout } = await execFileAsync('netstat', ['-tlnp'])
        const lines = stdout.trim().split('\n').slice(2)
        for (const line of lines) {
          const parts = line.trim().split(/\s+/)
          if (parts.length >= 4 && parts[0].startsWith('tcp')) {
            const addrParts = parts[3].split(':')
            const port = parseInt(addrParts[addrParts.length - 1])
            if (!isNaN(port) && port > 0) {
              const procMatch = line.match(/(\d+)\/(.+)/)
              const process = procMatch ? procMatch[2] : ''
              const bindAddr = addrParts.slice(0, -1).join(':')
              ports.push({ port, protocol: 'tcp', bindAddr, process })
            }
          }
        }
      } catch {
        // netstat 也不可用，忽略
      }
    }

    // 去重并按端口号排序
    const seen = new Set()
    const unique = ports.filter(p => {
      const key = `${p.port}-${p.protocol}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    }).sort((a, b) => a.port - b.port)

    res.json({ ports: unique })
  } catch (error) {
    logger.error({ err: error.message }, 'Port scan failed')
    res.json({ ports: [] })
  }
})

export default router

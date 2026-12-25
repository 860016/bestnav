import express from 'express'
import https from 'https'
import iconv from 'iconv-lite'

const router = express.Router()

/**
 * GBK 编码请求新浪财经 API，返回 UTF-8 字符串
 */
function fetchSina(url, timeout = 8000) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, {
      headers: {
        'Referer': 'https://finance.sina.com.cn',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout,
    }, (response) => {
      const chunks = []
      response.on('data', (chunk) => { chunks.push(chunk) })
      response.on('end', () => {
        const buf = Buffer.concat(chunks)
        // 新浪财经 API 返回 GBK 编码，转换为 UTF-8
        const text = iconv.decode(buf, 'gbk')
        resolve(text)
      })
    })
    request.on('error', reject)
    request.on('timeout', () => { request.destroy(); reject(new Error('timeout')) })
  })
}

/**
 * GET /api/stock/quote?symbols=sh600519,sz000001
 * 获取股票实时行情（使用新浪财经 API）
 * 支持A股、港股、美股
 * A股前缀: sh(上海) sz(深圳)
 * 港股前缀: hk
 * 美股前缀: gb_
 */
router.get('/quote', (req, res) => {
  const { symbols } = req.query
  if (!symbols || typeof symbols !== 'string') {
    return res.json({ stocks: [] })
  }

  const symbolList = symbols.split(',').filter(Boolean).slice(0, 20) // 最多20个
  if (symbolList.length === 0) {
    return res.json({ stocks: [] })
  }

  const url = `https://hq.sinajs.cn/list=${symbolList.join(',')}`

  fetchSina(url)
    .then(data => {
      try {
        const stocks = []
        const lines = data.split('\n').filter(l => l.includes('="'))
        for (const line of lines) {
          const match = line.match(/var hq_str_(\S+?)="(.+?)"/)
          if (!match) continue
          const symbol = match[1]
          const fields = match[2].split(',')

          const name = fields[0]

          let current, prevClose, open, high, low, change, changePercent, volume, amount

          if (symbol.startsWith('gb_')) {
            current = parseFloat(fields[1])
            change = parseFloat(fields[2])
            changePercent = parseFloat(fields[3])
            open = parseFloat(fields[4])
            high = parseFloat(fields[5])
            low = parseFloat(fields[6])
            prevClose = parseFloat(fields[7])
            volume = parseFloat(fields[8])
            amount = 0
          } else if (symbol.startsWith('hk')) {
            open = parseFloat(fields[1])
            prevClose = parseFloat(fields[2])
            high = parseFloat(fields[3])
            low = parseFloat(fields[4])
            current = parseFloat(fields[5])
            change = current - prevClose
            changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0
            volume = parseFloat(fields[12]) || 0
            amount = parseFloat(fields[11]) || 0
          } else {
            if (fields.length < 32) continue
            open = parseFloat(fields[1])
            prevClose = parseFloat(fields[2])
            current = parseFloat(fields[3])
            high = parseFloat(fields[4])
            low = parseFloat(fields[5])
            change = current - prevClose
            changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0
            volume = parseFloat(fields[8])
            amount = parseFloat(fields[9])
          }

          if (!current || current === 0) continue

          stocks.push({
            symbol,
            name,
            current: current.toFixed(2),
            open: open ? open.toFixed(2) : '0.00',
            prevClose: prevClose ? prevClose.toFixed(2) : '0.00',
            high: high ? high.toFixed(2) : '0.00',
            low: low ? low.toFixed(2) : '0.00',
            change: change.toFixed(2),
            changePercent: changePercent.toFixed(2),
            volume: volume || 0,
            amount: amount || 0,
            isUp: change > 0,
            isDown: change < 0,
          })
        }
        res.json({ stocks, timestamp: Date.now() })
      } catch (e) {
        res.json({ stocks: [], error: '解析失败' })
      }
    })
    .catch(() => {
      res.json({ stocks: [], error: '请求失败' })
    })
})

/**
 * GET /api/stock/search?keyword=茅台
 * 搜索股票代码
 */
router.get('/search', (req, res) => {
  const { keyword } = req.query
  if (!keyword || typeof keyword !== 'string') {
    return res.json({ results: [] })
  }

  const kw = keyword.trim()

  // 如果输入的是股票代码格式（如 sh600519, sz000001, hk00700, gb_aapl），直接验证
  const codeMatch = kw.match(/^(sh|sz|hk|gb_)?(\d{6}|[a-zA-Z]{1,5})$/i)
  if (codeMatch) {
    let symbol = kw.toLowerCase()
    // 纯数字自动添加前缀
    if (/^\d{6}$/.test(kw)) {
      symbol = kw.startsWith('6') ? `sh${kw}` : `sz${kw}`
    }
    // 尝试获取行情验证代码有效性
    const url = `https://hq.sinajs.cn/list=${symbol}`
    fetchSina(url, 5000)
      .then(data => {
        try {
          const match = data.match(/var hq_str_\S+?="(.+?)"/)
          if (match && match[1]) {
            const name = match[1].split(',')[0]
            if (name) {
              return res.json({ results: [{ symbol, name, type: symbol.startsWith('sh') ? '沪A' : symbol.startsWith('sz') ? '深A' : symbol.startsWith('hk') ? '港股' : '美股' }] })
            }
          }
          return res.json({ results: [] })
        } catch {
          return res.json({ results: [] })
        }
      })
      .catch(() => res.json({ results: [] }))
    return
  }

  // 关键词搜索
  const url = `https://suggest3.sinajs.cn/suggest/type=11,12&key=${encodeURIComponent(kw)}&name=suggestdata`

  fetchSina(url, 5000)
    .then(data => {
      try {
        const match = data.match(/var suggestdata="(.+?)"/)
        if (!match || !match[1]) {
          return res.json({ results: [] })
        }
        const content = match[1]
        const items = content.split(';').filter(Boolean).slice(0, 10)
        const results = []
        for (const item of items) {
          const parts = item.split(',')
          if (parts.length < 5) continue
          const marketCode = parts[1] || ''
          const code = parts[3] || ''
          const name = parts[4] || ''
          if (!code || !name) continue

          let symbol = code
          let type = '其他'
          if (marketCode === '11' || marketCode === 'sh') {
            symbol = code.startsWith('sh') ? code : `sh${code}`
            type = '沪A'
          } else if (marketCode === '12' || marketCode === 'sz') {
            symbol = code.startsWith('sz') ? code : `sz${code}`
            type = '深A'
          } else if (code.startsWith('hk')) {
            type = '港股'
          } else if (code.startsWith('gb_')) {
            type = '美股'
          }

          results.push({ symbol, name, type })
        }
        res.json({ results })
      } catch {
        res.json({ results: [] })
      }
    })
    .catch(() => {
      res.json({ results: [] })
    })
})

export default router

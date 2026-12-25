import { Router } from 'express'
import os from 'os'

const router = Router()

// 简易 Prometheus 格式指标端点
router.get('/', (req, res) => {
  const metrics = []

  // 系统指标
  const totalMemory = os.totalmem()
  const freeMemory = os.freemem()
  const usedMemory = totalMemory - freeMemory

  metrics.push('# HELP bestnav_memory_total_bytes Total memory in bytes')
  metrics.push('# TYPE bestnav_memory_total_bytes gauge')
  metrics.push(`bestnav_memory_total_bytes ${totalMemory}`)

  metrics.push('# HELP bestnav_memory_used_bytes Used memory in bytes')
  metrics.push('# TYPE bestnav_memory_used_bytes gauge')
  metrics.push(`bestnav_memory_used_bytes ${usedMemory}`)

  metrics.push('# HELP bestnav_uptime_seconds System uptime in seconds')
  metrics.push('# TYPE bestnav_uptime_seconds gauge')
  metrics.push(`bestnav_uptime_seconds ${Math.floor(os.uptime())}`)

  // 应用指标
  metrics.push('# HELP bestnav_info Application info')
  metrics.push('# TYPE bestnav_info gauge')
  metrics.push(`bestnav_info{version="1.0.0",node="${process.version}"} 1`)

  res.set('Content-Type', 'text/plain; version=0.0.4')
  res.send(metrics.join('\n'))
})

export default router

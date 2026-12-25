export interface NavigationItem {
  id: string
  name: string
  description?: string
  
  intranetUrl?: string
  publicUrl?: string
  
  iconType: 'preset' | 'custom' | 'auto' | 'emoji'
  iconPreset?: string
  iconCustom?: string
  iconEmoji?: string
  
  fontColor?: string
  
  category: string
  order: number
  showWhenLoggedOut: boolean
  memberIds?: string[]
  createdAt: number
  updatedAt: number
  clickCount: number
  lastClickedAt: number
}

export interface Category {
  id: string
  name: string
  icon: string
  order: number
  isCollapsed: boolean
}

export interface CardConfig {
  id: string
  name: string
  type: 'public' | 'private' | 'admin'
  showWhenLoggedOut: boolean
  order: number
  visible: boolean
  rowSpan: 1 | 2
}

export interface User {
  id: string
  username: string
  password: string
  role: 'admin'
  createdAt: number
  lastLogin?: number
}

export interface SystemStats {
  cpu: string
  cpuCores: number
  memory: {
    total: number
    used: number
    free: number
    percentage: string
  }
  disk: {
    total: number
    used: number
    free: number
    percentage: string | number
  }
  uptime: number
  hostname: string
  platform: string
  loadAverage: number[]
  network?: { up: number; down: number } | null
  temperature?: number | null
}

export interface DockerStats {
  isOnline: boolean
  totalContainers: number
  runningContainers: number
  stoppedContainers: number
  totalImages: number
  containers: DockerContainer[]
  error?: string
}

export interface DockerContainer {
  name: string
  status: string
  image: string
  cpu: number
  memory: number
  networkRx?: number
  networkTx?: number
  created?: number
  ports?: Array<{ PrivatePort?: number; PublicPort?: number; Type?: string; IP?: string }>
}

export interface WeatherInfo {
  temperature: string
  condition: string
  humidity: string
  wind: string
  feelsLike: string
  visibility: string
  uvIndex: string
  city: string
  country: string
  error?: string
  isMockData?: boolean
}

export interface WeatherForecastDay {
  date: string
  tempMax: string
  tempMin: string
  conditionDay: string
  conditionNight: string
  humidity: string
  windDay: string
  uvIndex: string
}

export interface WeatherForecast {
  city: string
  forecast: WeatherForecastDay[]
  error?: string
  isMockData?: boolean
}

export interface PingResult {
  name: string
  host: string
  ping: number
  alive: boolean
}

export interface IpInfo {
  publicIp: string
  localIp: string
  isp: string
  location: string
}

export interface APIProvider {
  id: string
  name: string
  apiKey: string
  baseUrl: string
  currency?: 'USD' | 'CNY'  // 默认根据 baseUrl 自动判断
}

export interface UsageRecord {
  date: string
  tokens: number
  cost: number
}

export interface BookmarkItem {
  id: string
  title: string
  url: string
  favicon?: string
}

export interface StockWatchItem {
  symbol: string   // 如 sh600519, sz000001, hk00700
  name: string     // 如 贵州茅台
  addedAt: number
}

export interface MonitorUrlItem {
  id: string
  name: string
  url: string
  addedAt: number
}

export interface Countdown {
  id: string
  title: string
  targetDate: number
  createdAt: number
}

export interface TimeRemaining {
  days: number
  hours: number
  minutes: number
  seconds: number
  total: number
}

export interface Note {
  id: string
  content: string
  createdAt: number
}

export interface FamilyMember {
  id: string
  name: string
  color: string
  avatarEmoji: string
  createdAt: number
}

export interface BackgroundSettings {
  type: 'solid' | 'gradient' | 'image'
  value: string
  enableRotation: boolean
  rotationInterval: number
  blur: number
  opacity: number
  overlayColor: string
  fitMode: 'cover' | 'contain' | 'center'
}

export const PRESET_ICONS: Record<string, string[]> = {
  media: ['film', 'music', 'tv', 'radio', 'headphones', 'video'],
  download: ['download', 'upload', 'cloud-download', 'hard-drive', 'server'],
  file: ['folder', 'file', 'file-text', 'archive', 'database'],
  system: ['settings', 'cpu', 'server', 'terminal', 'shield', 'lock'],
  ai: ['brain', 'sparkles', 'bot', 'message-square', 'zap'],
  network: ['globe', 'wifi', 'ethernet', 'router', 'link'],
  social: ['users', 'message-circle', 'mail', 'share-2', 'rss'],
  tools: ['wrench', 'hammer', 'tool', 'puzzle', 'lightbulb'],
  common: ['home', 'star', 'heart', 'bookmark', 'clock', 'calendar', 'image', 'camera']
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'common', name: '常用', icon: 'star', order: 0, isCollapsed: false },
  { id: 'media', name: '媒体', icon: 'film', order: 1, isCollapsed: false },
  { id: 'download', name: '下载', icon: 'download', order: 2, isCollapsed: false },
  { id: 'system', name: '系统', icon: 'settings', order: 3, isCollapsed: false },
  { id: 'tools', name: '工具', icon: 'tool', order: 4, isCollapsed: false },
  { id: 'favorites', name: '收藏', icon: 'bookmark', order: 99, isCollapsed: false },
]

export const DEFAULT_CARD_CONFIG: CardConfig[] = [
  { id: 'weather', name: '天气', type: 'public', showWhenLoggedOut: true, order: 0, visible: true, rowSpan: 1 },
  { id: 'datetime', name: '日期时间', type: 'public', showWhenLoggedOut: true, order: 1, visible: true, rowSpan: 1 },
  { id: 'ip', name: 'IP地址', type: 'public', showWhenLoggedOut: true, order: 2, visible: true, rowSpan: 1 },
  { id: 'system', name: '系统监控', type: 'private', showWhenLoggedOut: false, order: 3, visible: true, rowSpan: 1 },
  { id: 'network', name: '实时带宽', type: 'private', showWhenLoggedOut: false, order: 4, visible: true, rowSpan: 1 },
  { id: 'docker', name: 'Docker容器', type: 'private', showWhenLoggedOut: false, order: 5, visible: true, rowSpan: 1 },
  { id: 'service-monitor', name: '服务监控', type: 'private', showWhenLoggedOut: false, order: 6, visible: true, rowSpan: 2 },
  { id: 'bookmark', name: '书签', type: 'private', showWhenLoggedOut: false, order: 7, visible: true, rowSpan: 1 },
  { id: 'token', name: 'Token使用', type: 'private', showWhenLoggedOut: false, order: 8, visible: true, rowSpan: 1 },
  { id: 'visitor', name: '访客统计', type: 'public', showWhenLoggedOut: true, order: 9, visible: true, rowSpan: 1 },
  { id: 'stock', name: '股票行情', type: 'private', showWhenLoggedOut: false, order: 10, visible: true, rowSpan: 1 },
]
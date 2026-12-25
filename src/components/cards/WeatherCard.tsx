import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sun, Cloud, CloudRain, Wind, Droplets, MapPin, RefreshCw, CalendarDays } from 'lucide-react'
import { fetchWeather, fetchWeatherForecast, type WeatherInfo } from '../../services/api'
import type { WeatherForecastDay } from '../../types'
import { flipVariants } from './variants'

interface DisplayWeather {
  temp: number
  condition: string
  icon: string
  humidity: number
  wind: number
  location: string
  feelsLike: number
  uvIndex: number
  isMockData: boolean
}

const CONDITION_ICONS: Record<string, string> = {
  '晴': '☀️', 'Sunny': '☀️', 'Clear': '☀️',
  '多云': '⛅', 'Cloudy': '⛅', 'Partly cloudy': '⛅',
  '阴': '☁️', 'Overcast': '☁️',
  '雨': '🌧️', 'Rain': '🌧️', 'Light rain': '🌧️',
  'Heavy rain': '⛈️',
  'Mist': '🌫️', 'Fog': '🌫️',
}

const WEATHER_ICONS: Record<string, React.ComponentType<{ style?: React.CSSProperties }>> = {
  '晴': Sun, 'Sunny': Sun, 'Clear': Sun,
  '多云': Cloud, 'Cloudy': Cloud, 'Partly cloudy': Cloud,
  '阴': Cloud, 'Overcast': Cloud,
  '雨': CloudRain, 'Rain': CloudRain, 'Light rain': CloudRain,
  'Heavy rain': CloudRain,
  'Mist': Cloud, 'Fog': Cloud,
}

const CONDITION_CN: Record<string, string> = {
  'Sunny': '晴', 'Clear': '晴',
  'Cloudy': '多云', 'Partly cloudy': '多云',
  'Overcast': '阴',
  'Rain': '雨', 'Light rain': '小雨', 'Heavy rain': '大雨',
  'Mist': '薄雾', 'Fog': '雾',
}

function translateCondition(condition: string): string {
  if (CONDITION_CN[condition]) return CONDITION_CN[condition]
  if (condition.includes('rain') || condition.includes('雨')) return '雨'
  if (condition.includes('cloud') || condition.includes('云')) return '多云'
  if (condition.includes('sun') || condition.includes('晴')) return '晴'
  return condition
}

function getWeatherIcon(condition: string): string {
  const cn = translateCondition(condition)
  return CONDITION_ICONS[cn] || CONDITION_ICONS[condition] || '🌡️'
}

function mapWeatherInfo(data: WeatherInfo): DisplayWeather {
  const conditionCn = translateCondition(data.condition)
  return {
    temp: parseInt(data.temperature) || 0,
    condition: conditionCn,
    icon: getWeatherIcon(conditionCn),
    humidity: parseInt(data.humidity) || 0,
    wind: parseInt(data.wind) || 0,
    location: data.city || '未知',
    feelsLike: parseInt(data.feelsLike) || 0,
    uvIndex: parseInt(data.uvIndex) || 0,
    isMockData: !!data.isMockData,
  }
}

function getDayLabel(dateStr: string): string {
  if (!dateStr) return ''
  const today = new Date()
  const target = new Date(dateStr)
  const diffDays = Math.round((target.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86400000)
  if (diffDays === 0) return '今天'
  if (diffDays === 1) return '明天'
  if (diffDays === 2) return '后天'
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return weekDays[target.getDay()]
}

export function WeatherCard() {
  const [weather, setWeather] = useState<DisplayWeather>({
    temp: 0, condition: '加载中', icon: '🌡️', humidity: 0,
    wind: 0, location: '...', feelsLike: 0, uvIndex: 0, isMockData: false
  })
  const [forecast, setForecast] = useState<WeatherForecastDay[]>([])
  const [forecastError, setForecastError] = useState<string | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [showForecast, setShowForecast] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const fetchWeatherData = useCallback(async () => {
    setIsRefreshing(true)
    try {
      const data = await fetchWeather()
      setWeather(mapWeatherInfo(data))
    } catch {
      setWeather(prev => ({ ...prev, condition: '获取失败', icon: '❌' }))
    }
    setIsRefreshing(false)
  }, [])

  const fetchForecastData = useCallback(async (city?: string) => {
    setForecastError(null)
    try {
      const data = await fetchWeatherForecast(city)
      if (data.forecast?.length) {
        setForecast(data.forecast)
      } else if (data.error) {
        setForecastError(data.error)
      } else {
        setForecastError('暂无预报数据')
      }
    } catch (e) {
      setForecastError('预报数据不可用')
    }
  }, [])

  useEffect(() => {
    fetchWeatherData()
  }, [fetchWeatherData])

  // 当天气数据加载后，预加载预报数据
  useEffect(() => {
    if (weather.location && weather.location !== '...') {
      fetchForecastData(weather.location)
    }
  }, [weather.location, fetchForecastData])

  const WeatherIconComponent = WEATHER_ICONS[weather.condition] || WEATHER_ICONS[translateCondition(weather.condition)] || Sun

  // 预报视图：跳过今天（forecast[0]），显示未来3天
  const futureForecast = showForecast ? forecast.slice(1, 4) : []

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      onClick={() => setShowDetails(!showDetails)}
      style={{ cursor: 'pointer', perspective: '1000px', height: '100%' }}
    >
      <AnimatePresence mode="wait">
        {!showDetails ? (
          <motion.div
            key="weather"
            variants={flipVariants}
            initial="exitFront"
            animate="front"
            exit="exitFront"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.2) 0%, rgba(245, 158, 11, 0.15) 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <WeatherIconComponent style={{ width: '20px', height: '20px', color: '#f59e0b' }} />
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin style={{ width: '10px', height: '10px' }} />
                    {weather.location}
                    {weather.isMockData && <span style={{ fontSize: '9px', color: '#f59e0b' }}> (模拟)</span>}
                  </div>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{weather.condition}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowForecast(!showForecast); }}
                  style={{
                    width: '36px', height: '36px', borderRadius: '10px',
                    background: showForecast ? 'rgba(59, 130, 246, 0.15)' : 'var(--bg-surface)',
                    border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  title="查看明日天气"
                >
                  <CalendarDays style={{ width: '16px', height: '16px', color: showForecast ? '#3b82f6' : 'var(--text-muted)' }} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); fetchWeatherData(); }}
                  disabled={isRefreshing}
                  style={{
                    width: '36px', height: '36px', borderRadius: '10px',
                    background: 'var(--bg-surface)', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                  }}
                >
                  <RefreshCw style={{ width: '16px', height: '16px', color: 'var(--text-muted)', animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }} />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={showForecast ? 'forecast' : 'today'}
                initial={{ opacity: 0, x: showForecast ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: showForecast ? -20 : 20 }}
                transition={{ duration: 0.25 }}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '12px' }}
              >
                {!showForecast ? (
                  <>
                    <div style={{ fontSize: '40px' }}>{weather.icon}</div>
                    <div>
                      <div style={{ fontSize: '30px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
                        {weather.temp}°
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        体感 {weather.feelsLike}°C
                      </div>
                    </div>
                  </>
                ) : futureForecast.length > 0 ? (
                  <div style={{
                    display: 'flex', flexDirection: 'column', gap: '2px',
                    width: '100%', maxHeight: '140px', overflowY: 'auto'
                  }}>
                    {futureForecast.map((day, i) => (
                      <div key={day.date || i} style={{
                        display: 'flex', alignItems: 'center', gap: '4px',
                        padding: '3px 6px', background: 'var(--bg-surface)', borderRadius: '5px',
                        flexShrink: 0
                      }}>
                        <span style={{ fontSize: '14px', width: '20px', textAlign: 'center' }}>
                          {getWeatherIcon(translateCondition(day.conditionDay))}
                        </span>
                        <span style={{ fontSize: '10px', color: '#3b82f6', width: '28px', fontWeight: 500 }}>
                          {getDayLabel(day.date)}
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', flex: 1 }}>
                          {day.tempMax}°/{day.tempMin}°
                        </span>
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>
                          {translateCondition(day.conditionDay)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                    {forecastError || '预报数据加载中...'}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginTop: '6px' }}>
              {!showForecast ? (
                <>
                  <div style={{ textAlign: 'center', padding: '5px 4px', background: 'var(--bg-surface)', borderRadius: '6px' }}>
                    <Droplets style={{ width: '12px', height: '12px', color: '#06b6d4', margin: '0 auto 2px' }} />
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>湿度</div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{weather.humidity}%</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '5px 4px', background: 'var(--bg-surface)', borderRadius: '6px' }}>
                    <Wind style={{ width: '12px', height: '12px', color: '#10b981', margin: '0 auto 2px' }} />
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>风速</div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{weather.wind} km/h</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '5px 4px', background: 'var(--bg-surface)', borderRadius: '6px' }}>
                    <Sun style={{ width: '12px', height: '12px', color: '#f59e0b', margin: '0 auto 2px' }} />
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>UV</div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{weather.uvIndex}</div>
                  </div>
                </>
              ) : futureForecast.length > 0 ? (
                <>
                  <div style={{ textAlign: 'center', padding: '5px 4px', background: 'var(--bg-surface)', borderRadius: '6px' }}>
                    <Droplets style={{ width: '12px', height: '12px', color: '#06b6d4', margin: '0 auto 2px' }} />
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>湿度</div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{futureForecast[0].humidity}%</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '5px 4px', background: 'var(--bg-surface)', borderRadius: '6px' }}>
                    <Wind style={{ width: '12px', height: '12px', color: '#10b981', margin: '0 auto 2px' }} />
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>风速</div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{futureForecast[0].windDay} km/h</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '5px 4px', background: 'var(--bg-surface)', borderRadius: '6px' }}>
                    <Sun style={{ width: '12px', height: '12px', color: '#f59e0b', margin: '0 auto 2px' }} />
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>UV</div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{futureForecast[0].uvIndex}</div>
                  </div>
                </>
              ) : null}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="details"
            variants={flipVariants}
            initial="exitBack"
            animate="back"
            exit="exitBack"
            className="card"
            style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>天气详情</span>
              <button
                onClick={(e) => { e.stopPropagation(); fetchWeatherData(); }}
                disabled={isRefreshing}
                style={{
                  padding: '6px 12px', borderRadius: '8px',
                  background: 'rgba(245, 158, 11, 0.15)', border: 'none',
                  display: 'flex', alignItems: 'center', gap: '6px',
                  cursor: 'pointer', fontSize: '12px', color: '#f59e0b'
                }}
              >
                <RefreshCw style={{ width: '12px', height: '12px' }} />
                刷新
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, overflow: 'auto', minHeight: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <span style={{ fontSize: '20px' }}>{weather.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>天气状况</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{weather.condition}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                <MapPin style={{ width: '16px', height: '16px', color: '#ef4444' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>位置</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{weather.location}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px' }}>
                <div style={{ padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>温度</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{weather.temp}°C</div>
                </div>
                <div style={{ padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>体感温度</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{weather.feelsLike}°C</div>
                </div>
                <div style={{ padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>湿度</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{weather.humidity}%</div>
                </div>
                <div style={{ padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>风速</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{weather.wind} km/h</div>
                </div>
              </div>

              {/* 未来天气 */}
              {forecast.length > 0 && (
                <div style={{ marginTop: '2px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '3px' }}>未来天气</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {forecast.map((day, i) => (
                      <div key={day.date || i} style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '4px 8px', background: 'var(--bg-surface)', borderRadius: '6px'
                      }}>
                        <span style={{ fontSize: '14px' }}>{getWeatherIcon(translateCondition(day.conditionDay))}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-primary)' }}>
                            {getDayLabel(day.date)}
                          </span>
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: '4px' }}>
                            {translateCondition(day.conditionDay)}
                          </span>
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {day.tempMax}°/{day.tempMin}°
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  )
}

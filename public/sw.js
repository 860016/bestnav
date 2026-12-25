const CACHE_NAME = 'best-nav-v5'
const API_CACHE_NAME = 'best-nav-api-v5'

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo.png'
]

// 公开 API（无需认证，可缓存）
const PUBLIC_API_ROUTES = [
  '/api/health',
  '/api/weather',
  '/api/ip',
]

// 需要认证的 API（不缓存，仅网络请求）
const AUTH_REQUIRED_ROUTES = [
  '/api/system',
  '/api/docker',
  '/api/ping',
  '/api/storage',
  '/api/data',
  '/api/auth',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS)
    }).then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== API_CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    }).then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (request.method !== 'GET') {
    return
  }

  // 需要认证的 API：仅网络请求，不缓存
  if (AUTH_REQUIRED_ROUTES.some(route => url.pathname.startsWith(route))) {
    event.respondWith(
      fetch(request).catch(() => new Response(JSON.stringify({ error: 'Offline' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }))
    )
    return
  }

  // 公开 API：网络优先 + 缓存回退
  if (PUBLIC_API_ROUTES.some(route => url.pathname.startsWith(route))) {
    event.respondWith(networkFirstWithCache(request, API_CACHE_NAME, 30000))
    return
  }

  if (request.destination === 'image' || url.pathname.endsWith('.png') || url.pathname.endsWith('.jpg') || url.pathname.endsWith('.svg')) {
    event.respondWith(cacheFirst(request, CACHE_NAME))
    return
  }

  if (url.origin === location.origin) {
    event.respondWith(staleWhileRevalidate(request, CACHE_NAME))
    return
  }

  event.respondWith(fetch(request).catch(() => new Response('Offline')))
})

async function networkFirstWithCache(request, cacheName, maxAge) {
  const cache = await caches.open(cacheName)

  try {
    const networkResponse = await fetch(request)
    if (networkResponse.ok) {
      const responseClone = networkResponse.clone()
      cache.put(request, responseClone)
    }
    return networkResponse
  } catch (error) {
    const cachedResponse = await cache.match(request)
    if (cachedResponse) {
      const cachedTime = cachedResponse.headers.get('x-cached-time')
      if (cachedTime) {
        const age = Date.now() - parseInt(cachedTime)
        if (age < maxAge) {
          return cachedResponse
        }
      }
      return cachedResponse
    }
    return new Response(JSON.stringify({ error: 'Offline', cached: false }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cachedResponse = await cache.match(request)

  if (cachedResponse) {
    return cachedResponse
  }

  try {
    const networkResponse = await fetch(request)
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone())
    }
    return networkResponse
  } catch (error) {
    return new Response('Offline', { status: 503 })
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cachedResponse = await cache.match(request)

  const fetchPromise = fetch(request).then((networkResponse) => {
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone())
    }
    return networkResponse
  }).catch(() => cachedResponse || new Response('Offline', { status: 503 }))

  return cachedResponse || fetchPromise
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

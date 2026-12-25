export interface TranslationMap {
  [key: string]: string | TranslationMap
}

const loadedLocales: Record<string, TranslationMap> = {}

let currentLocale = 'zh'

export function getLocale(): string {
  return currentLocale
}

export function setLocale(locale: string): void {
  currentLocale = locale
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('best-nav-locale', locale)
  }
}

export function initLocale(): string {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem('best-nav-locale')
    if (saved && ['zh', 'en'].includes(saved)) {
      currentLocale = saved
    }
  }
  return currentLocale
}

async function loadLocale(locale: string): Promise<TranslationMap> {
  if (loadedLocales[locale]) return loadedLocales[locale]
  switch (locale) {
    case 'en': {
      const mod = await import('./locales/en')
      loadedLocales[locale] = mod.default as unknown as TranslationMap
      return loadedLocales[locale]
    }
    default: {
      const mod = await import('./locales/zh')
      loadedLocales[locale] = mod.default as unknown as TranslationMap
      return loadedLocales[locale]
    }
  }
}

/**
 * Get a nested value from an object using a dot-path string.
 */
function getNestedValue(obj: TranslationMap, path: string): string {
  const keys = path.split('.')
  let current: TranslationMap | string = obj
  for (const key of keys) {
    if (typeof current === 'object' && current !== null && key in current) {
      current = current[key]
    } else {
      return path // fallback to key path
    }
  }
  return typeof current === 'string' ? current : path
}

/**
 * Translate a key. Usage: t('auth.login')
 */
export function t(key: string, params?: Record<string, string | number>): string {
  const locale = loadedLocales[currentLocale]
  if (!locale) return key
  let value = getNestedValue(locale, key)
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      value = value.replace(`{${k}}`, String(v))
    })
  }
  return value
}

/**
 * Pre-load the current locale. Call once on app startup.
 */
export async function initI18n(): Promise<void> {
  initLocale()
  await loadLocale(currentLocale)
}

/**
 * Switch locale at runtime.
 */
export async function switchLocale(locale: string): Promise<void> {
  setLocale(locale)
  await loadLocale(locale)
}

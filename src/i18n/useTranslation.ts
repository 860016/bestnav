import { useState, useCallback } from 'react'
import { t, switchLocale, getLocale } from './index'

/**
 * React hook for i18n. Returns the t function and locale switcher.
 * Call `setLocaleAndReload` to change locale and trigger re-render.
 */
export function useTranslation() {
  const [, setCounter] = useState(0)

  const setLocaleAndReload = useCallback(async (newLocale: string) => {
    await switchLocale(newLocale)
    setCounter(c => c + 1) // trigger re-render
  }, [])

  return {
    t,
    locale: getLocale(),
    setLocale: setLocaleAndReload,
  }
}

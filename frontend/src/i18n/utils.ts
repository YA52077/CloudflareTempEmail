import { LOCALE_REGISTRY, SUPPORTED_LOCALES } from './locale-registry'

export { SUPPORTED_LOCALES } from './locale-registry'
export type { SupportedLocale } from './locale-registry'

import type { SupportedLocale } from './locale-registry'

export const DEFAULT_LOCALE: SupportedLocale = 'zh'
export const FALLBACK_LOCALE: SupportedLocale = 'zh'
export const PREFERRED_LOCALE_STORAGE_KEY = 'preferredLocale'
export const EMPTY_LOCALE_MESSAGES = Object.fromEntries(
  SUPPORTED_LOCALES.map((supportedLocale) => [supportedLocale, {}]),
) as Record<SupportedLocale, Record<string, never>>

export const isSupportedLocale = (locale: unknown): locale is SupportedLocale => {
  return locale === 'zh'
}

export const resolveSupportedLocale = (locale: string | null | undefined): SupportedLocale | null => {
  if (!locale) return null
  return locale.trim().toLowerCase() === 'zh' ? 'zh' : null
}

export const matchSupportedLocale = (locale: string | null | undefined): SupportedLocale | null => {
  if (!locale) return null
  const normalizedLocale = locale.trim().toLowerCase()

  for (const entry of LOCALE_REGISTRY) {
    if (entry.browserMatches.some((prefix) => normalizedLocale === prefix || normalizedLocale.startsWith(`${prefix}-`))) {
      return entry.locale
    }
  }

  return null
}

export const getBrowserLocales = (): string[] => {
  if (typeof navigator === 'undefined') return []

  const locales = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language]

  return locales.filter(Boolean)
}

export const getStoredLocale = (): SupportedLocale | '' => {
  return 'zh'
}

export const getPreferredLocale = (
  _storedLocale?: string | null | undefined,
  _browserLocales: string[] = [],
): SupportedLocale => {
  return FALLBACK_LOCALE
}

export const getInitialLocale = () => DEFAULT_LOCALE

const splitPathSuffix = (fullPath: string) => {
  const match = fullPath.match(/^([^?#]*)(.*)$/)
  return {
    path: match?.[1] || '/',
    suffix: match?.[2] || '',
  }
}

export const stripLocaleFromPath = (path: string): string => {
  if (!path || path === '/') return '/'

  const pathLocale = resolveSupportedLocale(path.split('/')[1])
  if (!pathLocale) {
    return path
  }

  const localePrefix = `/${path.split('/')[1]}`
  if (path === localePrefix || path === `${localePrefix}/`) {
    return '/'
  }
  if (path.startsWith(`${localePrefix}/`)) {
    return path.slice(localePrefix.length) || '/'
  }

  return path
}

export const getPathWithLocale = (path: string, _locale: SupportedLocale = DEFAULT_LOCALE): string => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return stripLocaleFromPath(normalizedPath)
}

export const replaceLocaleInFullPath = (fullPath: string, _locale: SupportedLocale = DEFAULT_LOCALE): string => {
  const { path, suffix } = splitPathSuffix(fullPath)
  return `${getPathWithLocale(path)}${suffix}`
}

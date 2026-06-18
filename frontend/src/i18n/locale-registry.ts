import {
  dateZhCN,
  zhCN,
} from 'naive-ui'

import type { NDateLocale, NLocale } from 'naive-ui'

export type NaiveLocaleConfig = {
  locale: NLocale
  dateLocale: NDateLocale
}

export const LOCALE_REGISTRY = [
  {
    locale: 'zh',
    label: '中文',
    browserMatches: ['zh'],
    naive: { locale: zhCN, dateLocale: dateZhCN },
    turnstileLocale: 'zh-CN',
  },
] as const

export type SupportedLocale = (typeof LOCALE_REGISTRY)[number]['locale']

export const SUPPORTED_LOCALES = LOCALE_REGISTRY.map(({ locale }) => locale) as SupportedLocale[]

const localeRegistryMap = Object.fromEntries(
  LOCALE_REGISTRY.map((entry) => [entry.locale, entry]),
) as Record<SupportedLocale, (typeof LOCALE_REGISTRY)[number]>

export const getLocaleRegistryEntry = (locale: SupportedLocale) => {
  return localeRegistryMap[locale]
}

export const getLocaleLabel = (locale: SupportedLocale) => {
  return getLocaleRegistryEntry(locale).label
}

export const getLocaleOptions = () => {
  return LOCALE_REGISTRY.map(({ locale, label }) => ({
    label,
    value: locale,
    key: locale,
  }))
}

export const getNaiveLocaleConfig = (locale: SupportedLocale) => {
  return getLocaleRegistryEntry(locale).naive
}

export const getTurnstileLocale = (locale: SupportedLocale) => {
  return getLocaleRegistryEntry(locale).turnstileLocale
}

export const LOCALES = ['en', 'ko', 'ja'] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'
export const LOCALE_STORAGE_KEY = 'photo-scanner.locale'

export const LOCALE_PATH: Record<Locale, string> = {
    en: '/',
    ko: '/ko',
    ja: '/ja',
}

export const LOCALE_LABEL: Record<Locale, string> = {
    en: 'EN',
    ko: 'KO',
    ja: 'JP',
}

export const LOCALE_NAME: Record<Locale, string> = {
    en: 'English',
    ko: '한국어',
    ja: '日本語',
}

export const isLocale = (value: unknown): value is Locale => typeof value === 'string' && LOCALES.some((locale) => locale === value)

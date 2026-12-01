import { DEFAULT_LOCALE, isLocale, LOCALE_STORAGE_KEY, type Locale } from './locale'

const listeners = new Set<() => void>()
let memoryLocale: Locale | null = null
let isStorageListening = false

const notify = () => {
    listeners.forEach((listener) => listener())
}

const handleStorage = () => notify()

export const subscribeLocale = (listener: () => void) => {
    listeners.add(listener)

    if (!isStorageListening && typeof window !== 'undefined') {
        window.addEventListener('storage', handleStorage)
        isStorageListening = true
    }

    return () => {
        listeners.delete(listener)

        if (listeners.size === 0 && isStorageListening && typeof window !== 'undefined') {
            window.removeEventListener('storage', handleStorage)
            isStorageListening = false
        }
    }
}

export const getLocaleSnapshot = (): Locale => {
    if (typeof window === 'undefined') {
        return DEFAULT_LOCALE
    }

    try {
        const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY)
        return isLocale(stored) ? stored : (memoryLocale ?? DEFAULT_LOCALE)
    } catch {
        return memoryLocale ?? DEFAULT_LOCALE
    }
}

export const getServerLocaleSnapshot = () => DEFAULT_LOCALE

export const setStoredLocale = (locale: Locale) => {
    memoryLocale = locale

    if (typeof window === 'undefined') {
        return
    }

    try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
    } catch {
        document.documentElement.lang = locale
        notify()
        return
    }

    document.documentElement.lang = locale
    notify()
}

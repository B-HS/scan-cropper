'use client'

import { useEffect, useSyncExternalStore, type FC, type PropsWithChildren } from 'react'
import { I18nContext } from './i18n-context'
import { getLocaleSnapshot, getServerLocaleSnapshot, setStoredLocale, subscribeLocale } from './locale-store'
import { MESSAGES } from './messages'
import type { TranslationKey } from './messages/en'
import { translate, type TranslationParams } from './translator'

export const I18nProvider: FC<PropsWithChildren> = ({ children }) => {
    const locale = useSyncExternalStore(subscribeLocale, getLocaleSnapshot, getServerLocaleSnapshot)

    useEffect(() => {
        document.documentElement.lang = locale
    }, [locale])

    const t = (key: TranslationKey, params?: TranslationParams) => translate(MESSAGES[locale], key, params)

    return <I18nContext.Provider value={{ locale, setLocale: setStoredLocale, t }}>{children}</I18nContext.Provider>
}

import type { MetadataRoute } from 'next'
import { DEFAULT_LOCALE, LOCALES } from '@shared/i18n/locale'
import { LOCALE_URL, SITE_UPDATED_AT } from '@shared/seo/site'

const languages: Record<string, string> = Object.fromEntries(LOCALES.map((locale) => [locale, LOCALE_URL[locale]]))
languages['x-default'] = LOCALE_URL[DEFAULT_LOCALE]

export default function sitemap(): MetadataRoute.Sitemap {
    return LOCALES.map((locale) => ({
        url: LOCALE_URL[locale],
        lastModified: SITE_UPDATED_AT,
        alternates: { languages },
    }))
}

const CACHE_VERSION = '__BUILD_ID__'
const STATIC_CACHE = `photo-scanner-static-${CACHE_VERSION}`
const HTML_CACHE = `photo-scanner-html-${CACHE_VERSION}`
const CORE_PAGES = ['/', '/ko', '/ja']

const cacheAsset = async (cache, url) => {
    try {
        const response = await fetch(url, { cache: 'reload' })

        if (response.ok) {
            await cache.put(url, response)
        }
    } catch {
        return
    }
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        (async () => {
            const staticCache = await caches.open(STATIC_CACHE)
            let assets = []

            try {
                const response = await fetch('/sw-assets.json', { cache: 'no-store' })

                if (response.ok) {
                    const manifest = await response.json()
                    assets = Array.isArray(manifest.assets) ? manifest.assets : []
                }
            } catch {
                assets = []
            }

            await Promise.all(assets.map((url) => cacheAsset(staticCache, url)))

            const htmlCache = await caches.open(HTML_CACHE)

            await Promise.all(
                CORE_PAGES.map(async (path) => {
                    try {
                        const response = await fetch(path, { cache: 'reload' })

                        if (response.ok) {
                            await htmlCache.put(path, response.clone())
                        }
                    } catch {
                        return
                    }
                }),
            )

            await self.skipWaiting()
        })(),
    )
})

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys()

            await Promise.all(
                keys.filter((key) => key.startsWith('photo-scanner-') && key !== STATIC_CACHE && key !== HTML_CACHE).map((key) => caches.delete(key)),
            )

            await self.clients.claim()
        })(),
    )
})

self.addEventListener('fetch', (event) => {
    const { request } = event

    if (request.method !== 'GET') {
        return
    }

    const url = new URL(request.url)

    if (url.origin !== self.location.origin || url.pathname.startsWith('/_vercel/')) {
        return
    }

    if (request.mode === 'navigate') {
        event.respondWith(
            (async () => {
                try {
                    const response = await fetch(request)

                    if (response.ok) {
                        const cache = await caches.open(HTML_CACHE)
                        await cache.put(request, response.clone())
                    }

                    return response
                } catch {
                    const cache = await caches.open(HTML_CACHE)
                    const cached = await cache.match(request, { ignoreSearch: true })

                    return cached || (await cache.match('/')) || new Response('Offline', { status: 503 })
                }
            })(),
        )
        return
    }

    const isStaticAsset =
        url.pathname.startsWith('/_next/static/') ||
        url.pathname.startsWith('/icons/') ||
        url.pathname.startsWith('/og/') ||
        url.pathname.startsWith('/screenshots/') ||
        url.pathname === '/icon.svg' ||
        url.pathname === '/manifest.webmanifest' ||
        url.pathname === '/apple-touch-icon.png'

    if (!isStaticAsset) {
        return
    }

    event.respondWith(
        (async () => {
            const cache = await caches.open(STATIC_CACHE)
            const cached = await cache.match(request, { ignoreSearch: true })

            if (cached) {
                return cached
            }

            try {
                const response = await fetch(request)

                if (response.ok) {
                    await cache.put(request, response.clone())
                }

                return response
            } catch {
                return new Response('Offline', { status: 503 })
            }
        })(),
    )
})

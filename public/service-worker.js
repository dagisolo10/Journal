// Generated from scripts/service-worker.template.js by scripts/build-service-worker.mjs.
// Do not edit public/service-worker.js directly.

const PWA_VERSION = "Yv1pBy2tp-RMw5DN_mxrZ";
const CACHE_NAME = `journal-pwa-${PWA_VERSION}`;
const CORE_ASSETS = [
    "/",
    "/goal",
    "/entry",
    "/archive",
    "/settings",
    "/accomplishment",
    "/offline.html",
    "/manifest.webmanifest",
    "/icon.svg",
    "/icon-192.png",
    "/icon-512.png",
    "/icon-maskable-512.png",
    "/apple-touch-icon.png",
    "/backgrounds/1.jpg",
    "/backgrounds/2.jpg",
    "/backgrounds/3.jpg",
    "/backgrounds/4.jpg",
    "/backgrounds/5.jpg",
    "/backgrounds/6.jpg",
    "/backgrounds/7.jpg",
    "/backgrounds/8.jpg",
    "/backgrounds/9.jpg",
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAME);

            await Promise.allSettled(
                CORE_ASSETS.map(async (url) => {
                    try {
                        const request = new Request(url, { cache: "reload" });
                        const response = await fetch(request);
                        if (response && response.ok) {
                            await cache.put(request, response);
                        }
                    } catch {
                        // Individual failures are fine; runtime caching fills gaps later.
                    }
                }),
            );

            const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
            for (const client of clients) {
                client.postMessage({ type: "SW_UPDATE_READY", version: PWA_VERSION });
            }

            // Do not skipWaiting here. The app shows an update prompt and asks for activation.
        })(),
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();
            await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));

            await self.clients.claim();

            const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
            for (const client of clients) {
                client.postMessage({ type: "SW_ACTIVATED", version: PWA_VERSION });
            }
        })(),
    );
});

self.addEventListener("message", (event) => {
    if (event.data?.type === "SKIP_WAITING") {
        void self.skipWaiting();
    }
});

async function cacheFirst(request) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response && response.ok) {
        await cache.put(request, response.clone());
    }
    return response;
}

async function networkFirst(request) {
    const cache = await caches.open(CACHE_NAME);

    try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === "opaqueredirect")) {
            await cache.put(request, response.clone());
        }
        return response;
    } catch {
        const url = new URL(request.url);

        const cachedByRequest = await cache.match(request);
        const cachedByPathname = await cache.match(url.pathname);
        const cachedAcrossCaches = await caches.match(request);
        const cachedHomepage = request.mode === "navigate" ? (await cache.match("/")) || (await caches.match("/")) : undefined;
        const offlinePage = request.mode === "navigate" ? (await cache.match("/offline.html")) || (await caches.match("/offline.html")) : undefined;

        return cachedByRequest || cachedByPathname || cachedAcrossCaches || cachedHomepage || offlinePage || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
}

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET") return;
    // Dev builds change chunks in place; let the network serve them directly.
    // if (PWA_VERSION.startsWith("dev-")) return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth")) return;

    const isNavigation = request.mode === "navigate";
    const isNextStatic = url.pathname.startsWith("/_next/static/");
    const isBackground = url.pathname.startsWith("/backgrounds/");
    const isManifestOrIcon = url.pathname === "/manifest.webmanifest" || url.pathname === "/icon.svg" || url.pathname === "/favicon.ico";
    const isStaticFile = /\.(?:js|css|woff2?|woff|ttf|otf|png|jpg|jpeg|gif|svg|webp|avif|ico|txt|map)$/i.test(url.pathname);

    if (isNavigation) {
        event.respondWith(networkFirst(request));
        return;
    }

    if (isNextStatic || isBackground || isManifestOrIcon || isStaticFile) {
        event.respondWith(cacheFirst(request));
        return;
    }

    event.respondWith(networkFirst(request));
});

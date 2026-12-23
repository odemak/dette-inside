/**
 * Keeps a full copy of the build on the device, so the game starts offline.
 * Online, opening the page always loads the latest version; the copy of the
 * previous one stays until no page uses it, so a run in progress is never cut
 * off from its files.
 */

declare const self: ServiceWorkerGlobalScope

/** Filled in by the build (`vite.config.ts`); `version` changes with any file. */
declare const __BUILD__: { version: string; files: string[] }

const build = __BUILD__
const cacheName = `dette-inside-${build.version}`
/** Beyond this wait for the page, the network counts as absent. */
const networkTimeout = 3000

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      // `no-cache`: never store a file the browser kept from an older version.
      .then((cache) =>
        cache.addAll(build.files.map((file) => new Request(file, { cache: 'no-cache' }))),
      ),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(deleteOldCopies().then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  event.respondWith(request.mode === 'navigate' ? loadPage(request) : loadFile(request))
})

async function deleteOldCopies() {
  const names = await caches.keys()
  await Promise.all(names.filter((name) => name !== cacheName).map((name) => caches.delete(name)))
}

/** The page from the network, else from the copy. */
async function loadPage(request: Request): Promise<Response> {
  const network = fetch(request)
  const timeout = new Promise<undefined>((resolve) => setTimeout(resolve, networkTimeout))
  const response = await Promise.race([network, timeout]).catch(() => undefined)
  // A redirect is for the browser to follow, e.g. to the sign-in page of a protected preview.
  if (response?.ok || response?.type === 'opaqueredirect') return response
  return (await copyOf('/')) ?? network
}

/** Any other file from the copy: its name changes with its content. */
async function loadFile(request: Request): Promise<Response> {
  return (await copyOf(request)) ?? fetch(request)
}

async function copyOf(request: RequestInfo): Promise<Response | undefined> {
  const cache = await caches.open(cacheName)
  return cache.match(request, { ignoreVary: true })
}

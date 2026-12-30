// Guarda la app completa en el teléfono para que abra sin señal.
// Al publicar cambios, sube el número de VERSION.
const VERSION = '3.5.0';
const PREFIJO = 'carpeta-terreno-';
const CACHE = PREFIJO + VERSION;
const LECTOR = 'carpeta-terreno-lector'; // lector de escaneados: se guarda la primera vez que se usa
const DEL_LECTOR = /\/(ocr\.min\.js|ocr-worker\.min\.js|tesseract-core[\w-]*\.wasm\.js|spa\.traineddata\.gz)$/;
const CONVERSOR = 'carpeta-terreno-conversor-1'; // conversor a PDF: igual, se guarda la primera vez
const DEL_CONVERSOR = /\/office[\w-]*\.(js|bin)$/;
const COMPARTIDO = 'carpeta-terreno-compartido';
const ARCHIVOS = ['index.html', 'app.css', 'app.js', 'escaner.js', 'conversor.js', 'reportes.js', 'pdf-lib.min.js', 'config.js', 'manifest.webmanifest', 'logo.png', 'icono-app-180.png', 'icono-app-192.png', 'icono-app-512.png', 'icono-app-m192.png', 'icono-app-m512.png', 'icono-aviso.png',
  'pdf.min.mjs', 'pdf.worker.min.mjs', 'jszip.min.js', 'docx-preview.min.js',
  'barlow-latin-400-normal.woff2', 'barlow-latin-600-normal.woff2',
  'barlow-semi-condensed-latin-600-normal.woff2', 'barlow-semi-condensed-latin-700-normal.woff2',
  'carlito-latin-400-normal.woff2', 'carlito-latin-400-italic.woff2', 'carlito-latin-700-normal.woff2', 'carlito-latin-700-italic.woff2',
  'FoxitDingbats.pfb', 'FoxitFixed.pfb', 'FoxitFixedBold.pfb', 'FoxitFixedBoldItalic.pfb', 'FoxitFixedItalic.pfb',
  'FoxitSerif.pfb', 'FoxitSerifBold.pfb', 'FoxitSerifBoldItalic.pfb', 'FoxitSerifItalic.pfb', 'FoxitSymbol.pfb',
  'LiberationSans-Regular.ttf', 'LiberationSans-Bold.ttf', 'LiberationSans-Italic.ttf', 'LiberationSans-BoldItalic.ttf'];
const url = f => new URL(f, self.registration.scope).href;

async function completar() {
  const c = await caches.open(CACHE);
  const faltan = [];
  for (const f of ARCHIVOS) if (!await c.match(url(f))) faltan.push(new Request(url(f), {cache: 'reload'}));
  if (faltan.length) await c.addAll(faltan);
  return true;
}
self.addEventListener('install', e => e.waitUntil(completar()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Solo borra cachés antiguas de esta app: otras apps del mismo sitio no se tocan.
  for (const k of await caches.keys()) if (k.startsWith(PREFIJO) && k !== CACHE && k !== COMPARTIDO && k !== LECTOR && k !== CONVERSOR) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'activar') self.skipWaiting();
  if (e.data === 'verificar') e.waitUntil(completar().then(() => true, () => false).then(ok => e.ports[0] && e.ports[0].postMessage({ok, version: VERSION})));
});
// Notificaciones: llegan aunque la app esté cerrada
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch (err) { /* sin contenido */ }
  e.waitUntil(self.registration.showNotification(String(m.t || 'Control Documental WF'), {body: String(m.c || ''), icon: url('icono-app-192.png'), badge: url('icono-aviso.png'), tag: String(m.g || 'wf'), lang: 'es-CL', data: {ir: String(m.r || '')}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const r = e.notification.data?.ir || '';
  e.waitUntil((async () => {
    const l = (await self.clients.matchAll({type: 'window', includeUncontrolled: true})).filter(c => c.url.startsWith(self.registration.scope)), c = l.find(x => x.visibilityState === 'visible') || l[0];
    if (c) { try { await c.focus(); c.postMessage({ir: r}); return; } catch (err) { /* no dejó enfocarla: se abre otra */ } }
    await self.clients.openWindow(self.registration.scope + '?ir=' + encodeURIComponent(r));
  })());
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/compartir')) { e.respondWith(recibir(e.request)); return; }
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => aislar(await (async () => {
    const c = await caches.open(CACHE);
    if (u.pathname.endsWith('/config.js')) { // la conexión puede cambiar sin publicar otra versión
      try { const n = await fetch(url('config.js'), {cache: 'no-store', signal: AbortSignal.timeout(3000)}); if (n.ok) { await c.put(url('config.js'), n.clone()); return n; } } catch (err) { /* sin señal */ }
    }
    if (DEL_LECTOR.test(u.pathname)) { const l = await caches.open(LECTOR), h = await l.match(e.request); if (h) return h; const n = await fetch(e.request); if (n.ok) await l.put(e.request, n.clone()); return n; }
    if (DEL_CONVERSOR.test(u.pathname)) { const l = await caches.open(CONVERSOR), h = await l.match(e.request); if (h) return h; const n = await fetch(e.request, {cache: 'no-store'}); if (n.ok) await l.put(e.request, n.clone()); return n; }
    const r = await c.match(e.request.mode === 'navigate' ? url('index.html') : e.request, {ignoreSearch: true});
    return r || fetch(e.request);
  })(), e.request.url))());
});
// El conversor usa varios hilos y el navegador solo lo permite en páginas con estas dos cabeceras
function aislar(r, ruta) {
  if (!r || r.type === 'opaque' || r.type === 'opaqueredirect' || r.type === 'error') return r;
  const h = new Headers(r.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); h.set('Cross-Origin-Resource-Policy', 'same-origin'); h.set('X-Content-Type-Options', 'nosniff'); h.set('X-Frame-Options', 'DENY');
  // Página: nadie la puede incrustar. Procesos de fondo (PDF, conversor, lector de escaneados): sin salida a internet
  const p = new URL(r.url || ruta).pathname; h.set('Content-Security-Policy', /\.m?js$/.test(p) ? `default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'${DEL_CONVERSOR.test(p) ? " 'unsafe-eval'" : ''}; connect-src 'self' blob: data:; worker-src 'self' blob:; font-src 'self' blob: data:; img-src blob: data:` : "frame-ancestors 'none'");
  return new Response([101, 204, 205, 304].includes(r.status) ? null : r.body, {status: r.status, statusText: r.statusText, headers: h});
}
async function recibir(req) {
  try {
    const datos = await req.formData();
    const c = await caches.open(COMPARTIDO);
    let i = 0;
    for (const f of datos.getAll('archivos')) if (f instanceof File)
      await c.put(url('compartido/' + Date.now() + '-' + i++), new Response(f, {headers: {'x-nombre': encodeURIComponent(f.name), 'content-type': f.type || 'application/octet-stream'}}));
  } catch (err) { /* se abre la app igual */ }
  return Response.redirect(url('index.html') + '?compartido=1', 303);
}

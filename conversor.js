// Convierte a PDF dentro del equipo, sin enviar el archivo a ningún servicio.
// El motor es LibreOffice compilado para navegador: se descarga una vez, la primera que se usa.
export const PESO_MOTOR = 67e6;
const PARTES = {datos: 3, motor: 7}, BYTES = 66132537;
const OFFICE = ['doc', 'docx', 'docm', 'rtf', 'odt', 'xls', 'xlsx', 'xlsm', 'xlsb', 'ods', 'ppt', 'pptx', 'pptm', 'pps', 'ppsx', 'odp', 'txt'], FOTO = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic', 'heif'];
const PLANILLA = ['xls', 'xlsx', 'xlsm', 'xlsb', 'ods'];
const ext = n => (/\.([a-z0-9]{1,5})$/i.exec(n)?.[1] || '').toLowerCase();
export const clase = n => OFFICE.includes(ext(n)) ? 'office' : FOTO.includes(ext(n)) ? 'foto' : '';
export const nombrePdf = n => n.replace(/\.[a-z0-9]{1,5}$/i, '') + '.pdf';
const direccion = f => new URL(f, import.meta.url).href;
export async function motorListo() { try { for (const n in PARTES) for (let i = 1; i <= PARTES[n]; i++) if (!await caches.match(direccion(`office-${n}-${i}.bin`))) return false; return true; } catch { return false; } }

/* ---------- motor ---------- */
let w = null, abriendo = null, n = 0, siesta = 0; const espera = new Map();
export function cerrar() { clearTimeout(siesta); w?.terminate(); w = null; abriendo = null; for (const [, mal] of espera.values()) mal(new Error('El conversor se detuvo')); espera.clear(); }
const manda = (type, x, plazo) => new Promise((ok, mal) => {
  const id = ++n, t = setTimeout(() => { espera.delete(id); cerrar(); mal(new Error('tardó demasiado')); }, plazo);
  espera.set(id, [r => { clearTimeout(t); ok(r); }, e => { clearTimeout(t); mal(e); }]); w.postMessage({type, id, ...x});
});
async function abrir(paso) {
  if (!self.crossOriginIsolated) throw Object.assign(new Error('Recarga la página y vuelve a intentarlo'), {motor: true});
  if (!self.DecompressionStream) throw Object.assign(new Error('Este navegador es muy antiguo para convertir'), {motor: true});
  let van = 0;
  const pieza = async (nombre, type) => {
    let i = 1, l = null;
    const s = new ReadableStream({async pull(c) {
      for (;;) {
        if (!l) { if (i > PARTES[nombre]) return c.close(); const r = await fetch(direccion(`office-${nombre}-${i++}.bin`)); if (!r.ok) throw new Error('Falta un archivo del conversor'); l = r.body.getReader(); }
        const {done, value} = await l.read(); if (done) { l = null; continue; }
        van += value.length; paso?.(van / BYTES); return c.enqueue(value);
      }
    }});
    return URL.createObjectURL(new Blob([await new Response(s.pipeThrough(new DecompressionStream('gzip'))).blob()], {type}));
  };
  const u = []; try {
    u.push(...await Promise.all([pieza('datos', 'application/octet-stream'), pieza('motor', 'application/wasm')])); paso?.(1);
    w = new Worker(direccion('office-trabajo.js')); await new Promise((ok, mal) => { w.onmessage = ok; w.onerror = e => mal(new Error(e.message || 'No se pudo iniciar el conversor')); });
    w.onerror = () => cerrar(); w.onmessage = ({data: m}) => { const p = espera.get(m.id); if (!p || m.type === 'progress') return; espera.delete(m.id); m.type === 'error' ? p[1](new Error(m.error)) : p[0](m); };
    await manda('init', {sofficeJs: direccion('office.js'), sofficeWasm: u[1], sofficeData: u[0], sofficeWorkerJs: direccion('office-hilo.js')}, 150000);
  } catch (e) { cerrar(); throw Object.assign(e, {motor: true}); } finally { u.forEach(x => URL.revokeObjectURL(x)); }
}
const PDF = JSON.stringify({ReduceImageResolution: {type: 'boolean', value: 'true'}, MaxImageResolution: {type: 'long', value: '200'}, Quality: {type: 'long', value: '85'}, ExportBookmarks: {type: 'boolean', value: 'true'}});
async function pasar(bytes, de, a, paso) {
  clearTimeout(siesta); if (!w || abriendo) await (abriendo ??= abrir(paso).finally(() => { abriendo = null; }));
  try { const r = await manda('convert', {inputData: bytes, inputExt: de, outputFormat: a, ...(a === 'pdf' && {filterOptions: PDF})}, 240000); if (!r.data?.length) throw new Error('salió vacío'); return r.data; }
  finally { siesta = setTimeout(cerrar, 60000); } // libera la memoria cuando deja de usarse
}

/* ---------- planillas ---------- */
// Una planilla ancha se partiría en varias hojas. Si nadie definió cómo imprimirla, cada hoja se ajusta al ancho de la página.
export async function ajustarPlanilla(bytes, JSZip) {
  const z = await JSZip.loadAsync(bytes), despues = new Set(['headerFooter', 'rowBreaks', 'colBreaks', 'customProperties', 'cellWatches', 'ignoredErrors', 'smartTags', 'drawing', 'legacyDrawing', 'legacyDrawingHF', 'picture', 'oleObjects', 'controls', 'webPublishItems', 'tableParts', 'extLst']);
  for (const f of Object.keys(z.files).filter(f => /^xl\/worksheets\/[^/]+\.xml$/.test(f))) {
    const x = new DOMParser().parseFromString(await z.file(f).async('string'), 'application/xml'), r = x.documentElement, W = r.namespaceURI, hijo = (p, t) => [...(p?.children || [])].find(c => c.localName === t), crea = t => x.createElementNS(W, t); if (r.localName !== 'worksheet') continue;
    let pr = hijo(r, 'sheetPr'), aj = hijo(pr, 'pageSetUpPr'), ps = hijo(r, 'pageSetup'); const esc = +ps?.getAttribute('scale') || 100;
    if (/^(1|true)$/.test(aj?.getAttribute('fitToPage') || '') || esc !== 100 || hijo(r, 'colBreaks')) continue;
    if (!pr) { pr = crea('sheetPr'); r.prepend(pr); } if (!aj) { aj = crea('pageSetUpPr'); pr.append(aj); } aj.setAttribute('fitToPage', '1');
    if (!ps) { ps = crea('pageSetup'); const s = [...r.children].find(c => despues.has(c.localName)); s ? s.before(ps) : r.append(ps); }
    if (!ps.getAttribute('paperSize')) ps.setAttribute('paperSize', '1'); ps.setAttribute('fitToWidth', '1'); ps.setAttribute('fitToHeight', '0');
    if (!/portrait|landscape/.test(ps.getAttribute('orientation') || '')) {
      const col = s => [...s].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0), def = +hijo(r, 'sheetFormatPr')?.getAttribute('defaultColWidth') || 9, an = [...(hijo(r, 'cols')?.children || [])].map(c => [+c.getAttribute('min'), +c.getAttribute('max'), c.getAttribute('hidden') === '1' ? 0 : +c.getAttribute('width') || def]);
      let fin = 0; for (const c of x.getElementsByTagNameNS(W, 'c')) if (c.firstElementChild) { const m = /^[A-Z]+/.exec(c.getAttribute('r') || ''); if (m) fin = Math.max(fin, col(m[0])); }
      let t = 0; for (let i = 1; i <= Math.min(fin, 400); i++) t += an.find(([a, b]) => i >= a && i <= b)?.[2] ?? def; if (t > 105) ps.setAttribute('orientation', 'landscape');
    }
    z.file(f, new XMLSerializer().serializeToString(x));
  }
  return z.generateAsync({type: 'uint8array'});
}

/* ---------- entrada ---------- */
async function foto(blob, titulo) {
  const {hacerPdf} = await import('./escaner.js'), b = await createImageBitmap(blob), k = Math.min(1, 2600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  const j = await new Promise(r => c.toBlob(r, 'image/jpeg', .84)); if (!j) throw new Error('no se pudo leer la imagen'); return hacerPdf([{blob: j, w: c.width, h: c.height}], '', titulo);
}
export async function aPdf(blob, nombre, {paso, JSZip} = {}) { // devuelve un File PDF, o lanza un error
  const e = ext(nombre); let d;
  if (clase(nombre) === 'foto') d = await foto(blob, nombre.replace(/\.[^.]+$/, ''));
  else {
    let b = new Uint8Array(await blob.arrayBuffer()), de = e === 'pps' ? 'ppt' : e === 'ppsx' ? 'pptx' : e;
    if (PLANILLA.includes(e) && JSZip) { try { if (!/^xls[xm]$/.test(e)) { b = await pasar(b, e, 'xlsx', paso); de = 'xlsx'; } b = await ajustarPlanilla(b, await JSZip()); } catch (x) { if (x.motor || de === e && !/^xls[xm]$/.test(e)) throw x; console.warn('Planilla sin ajustar', x); } }
    d = await pasar(b, de, 'pdf', paso); if (d[0] !== 37 || d[1] !== 80) throw new Error('no salió un PDF');
  }
  return new File([d], nombrePdf(nombre), {type: 'application/pdf'});
}

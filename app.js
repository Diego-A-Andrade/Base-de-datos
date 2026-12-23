// Carpeta de terreno: documentos guardados en el teléfono (IndexedDB), sin servidor.
const $ = s => document.querySelector(s);
const vista = $('#vista'), hoja = $('#hoja'), aviso = $('#aviso');

/* ---------- utilidades ---------- */
function el(tag, at = {}, ...hijos) {
  const [t, ...cl] = tag.split('.');
  const n = document.createElement(t || 'div');
  if (cl.length) n.className = cl.join(' ');
  for (const [k, v] of Object.entries(at || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) n.style.setProperty(p, x);
    else if (k in n && k !== 'list' && k !== 'type' && typeof v !== 'string') n[k] = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...hijos.flat(9).filter(h => h != null && h !== false));
  return n;
}
const ICO = {
  atras: 'M15 5l-7 7 7 7', cerrar: 'M6 6l12 12M18 6L6 18', lupa: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4',
  estrella: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z', mas: 'M12 5.5v.01M12 12v.01M12 18.5v.01',
  menos: 'M5 12h14', suma: 'M12 5v14M5 12h14', sube: 'M6 15l6-6 6 6', baja: 'M6 9l6 6 6-6', sigue: 'M9 5l7 7-7 7', candado: 'M8 11V8a4 4 0 0 1 8 0v3M5 11h14v9H5z'
};
function ico(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICO[n]);
  if (n === 'mas') s.style.strokeWidth = 4;
  s.append(p); return s;
}
const boton = (i, nombre, fn, at = {}) => el('button.ico', {'aria-label': nombre, onclick: fn, ...at}, ico(i));
// Sin tildes ni mayúsculas, conservando el largo para poder resaltar
const norm = s => (s || '').normalize('NFC').replace(/[^\x00-\x7f]/g, c => { const x = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return x.length === c.length ? x : c; }).toLowerCase();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const hoy = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const fecha = s => s ? s.split('-').reverse().join('-') : '';
const peso = b => b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' KB' : b < 1e9 ? (b / 1e6).toFixed(1).replace('.', ',') + ' MB' : (b / 1e9).toFixed(1).replace('.', ',') + ' GB';
const n_docs = n => n === 1 ? '1 documento' : n + ' documentos';
let tAviso;
function avisar(texto, accion, fn, ms = 4000) {
  clearTimeout(tAviso);
  aviso.replaceChildren(el('span', {}, texto), accion ? el('button', {onclick: () => { aviso.hidden = true; fn(); }}, accion) : '');
  aviso.hidden = false;
  if (ms) tAviso = setTimeout(() => aviso.hidden = true, ms);
}
function abrirHoja(...c) { hoja.oncancel = null; hoja.replaceChildren(el('div.int', {}, ...c)); if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; }
const cerrarHoja = () => hoja.open && hoja.close();
hoja.addEventListener('click', e => { if (e.target === hoja && !hoja.dataset.fija) cerrarHoja(); });
hoja.addEventListener('cancel', e => { if (hoja.dataset.fija) e.preventDefault(); });
const cargarScript = src => cargarScript[src] ??= new Promise((ok, mal) => document.head.append(el('script', {src, onload: ok, onerror: () => { delete cargarScript[src]; mal(new Error('No cargó ' + src)); }})));

/* ---------- base de datos ---------- */
const bd = await new Promise((ok, mal) => {
  const r = indexedDB.open('carpeta-terreno', 2);
  r.onupgradeneeded = () => { const hay = r.result.objectStoreNames;
    for (const s of ['docs', 'textos', 'cats', 'areas']) if (!hay.contains(s)) r.result.createObjectStore(s, {keyPath: 'id'});
    for (const s of ['archivos', 'ajustes']) if (!hay.contains(s)) r.result.createObjectStore(s); };
  r.onblocked = () => vista.replaceChildren(el('h1', {}, 'Cierra la otra ventana'), el('p', {}, 'La app está abierta en otra pestaña con la versión anterior. Ciérrala para continuar.'));
  r.onsuccess = () => { vista.replaceChildren(); r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => mal(r.error);
}).catch(e => { vista.append(el('h1', {}, 'No se puede guardar en este navegador'), el('p', {}, 'Abre la app fuera del modo incógnito y vuelve a intentarlo.')); throw e; });
const req = r => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const leer = (s, k) => req(bd.transaction(s).objectStore(s).get(k));
const todos = s => req(bd.transaction(s).objectStore(s).getAll());
function escribir(ops) { // [[store, valor, clave?] | [store, null, clave]] en una sola transacción
  return new Promise((ok, mal) => {
    const t = bd.transaction([...new Set(ops.map(o => o[0]))], 'readwrite');
    for (const [s, v, k] of ops) v === null ? t.objectStore(s).delete(k) : t.objectStore(s).put(v, k);
    t.oncomplete = ok; t.onerror = t.onabort = () => mal(t.error);
  });
}

/* ---------- áreas y tipos de documento ---------- */
const COLORES = ['#1f4e8c', '#1e6b4a', '#dba51f', '#0f7480', '#a3322a', '#5f3f86', '#46525c', '#8a4b1f', '#a8b1b5', '#8c2f63', '#51661f', '#b14a12'];
// Los valores guardados no cambian; en pantalla se ven con la paleta de la empresa
const VISTA = ['#2f5f95', '#3f7466', '#cc5a0c', '#2b7488', '#8f3a40', '#5b5f93', '#5a6876', '#85633c', '#6b7986', '#7a5376', '#617345', '#a65a34'];
const visto = c => VISTA[COLORES.indexOf(c)] || VISTA[6];
const tono = c => ({'--c': visto(c?.color), '--t': '#fff'});
let areas = (await todos('areas')).sort((a, b) => a.orden - b.orden);
const primeraVez = !areas.length;
if (primeraVez) {
  areas = [['comunes', 'Comunes', 2], ['topografia', 'Topografía', 0], ['hidrogeologia', 'Hidrogeología', 3], ['oc-ug', 'Geología ore control UG', 1], ['oc-op', 'Geología ore control OP', 10], ['geotecnia-ug', 'Geotecnia UG', 5], ['geotecnia-op', 'Geotecnia OP', 9], ['administrativos', 'Administrativos', 6], ['jefatura', 'Jefatura', 4]].map(([id, nombre, c], orden) => ({id, nombre, color: COLORES[c], orden, clave: null}));
  await escribir(areas.map(a => ['areas', a]));
}
const BASE = [
  ['procedimientos', 'Procedimientos', 'procedimiento, instructivo, pts, pets, paso a paso, estandar'],
  ['checklist', 'Check list', 'check list, checklist, lista de verificacion, lista de chequeo, pauta de inspeccion, inspeccion'],
  ['fortificacion', 'Notas de fortificación', 'nota de fortificacion, notas de fortificacion, nota fortificacion, nota geotecnica, fortificacion, pernos, shotcrete, malla'],
  ['transito', 'Planes de tránsito', 'plan de transito, planes de transito, reglamento de transito, transito, vialidad', 'comunes'],
  ['emergencia', 'Evacuación y emergencia', 'cartilla de evacuacion, plan de emergencia, evacuacion, emergencia, refugio', 'comunes'],
  ['planos', 'Planos y mapas', 'plano, planta, mapa, layout, seccion, perfil'],
  ['seguridad', 'Seguridad', 'matriz de riesgo, miper, iper, hcr, analisis de riesgo, art, riesgos criticos, controles criticos, reglamento, charla, hoja de seguridad, epp'],
  ['informes', 'Informes', 'informe, reporte, estudio, minuta'],
  ['manuales', 'Manuales y fichas', 'manual, ficha tecnica, guia, catalogo'],
  ['otros', 'Sin clasificar', '']
];
let cats = (await todos('cats')).sort((a, b) => a.orden - b.orden);
if (primeraVez) { // instalación nueva, o paso desde la versión sin áreas
  const seg = cats.find(c => c.id === 'seguridad'); if (seg) seg.claves = seg.claves.replace(' emergencia, evacuacion,', '');
  BASE.forEach(([id, nombre, claves, area], i) => { if (!cats.some(c => c.id === id) && (!cats.length || ['transito', 'emergencia'].includes(id) || cats.nueva)) { if (!cats.length) cats.nueva = true; cats.splice(Math.min(i, cats.length), 0, {id, nombre, claves, area: area || ''}); } });
  cats.forEach((c, i) => c.orden = i); await escribir(cats.map(c => ['cats', c]));
}
const cat = id => cats.find(c => c.id === id) || cats.find(c => c.id === 'otros');
const area = id => areas.find(a => a.id === id);

/* ---------- áreas con clave: cifrado AES-256, la clave no se guarda ---------- */
const llaves = new Map(); // solo en memoria, mientras el área está abierta
const abierta = a => !a.clave || llaves.has(a.id);
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const azar = n => crypto.getRandomValues(new Uint8Array(n));
async function cifrar(k, datos) { const iv = azar(12), c = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, k, datos)), r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r; }
const descifrar = async (k, u) => new Uint8Array(await crypto.subtle.decrypt({name: 'AES-GCM', iv: u.subarray(0, 12)}, k, u.subarray(12)));
const cJson = (k, o) => cifrar(k, new TextEncoder().encode(JSON.stringify(o)));
const dJson = async (k, u) => JSON.parse(new TextDecoder().decode(await descifrar(k, u)));
const llave = u => crypto.subtle.importKey('raw', u, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function derivar(clave, salt, iter) { const m = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave.normalize('NFC')), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter}, m, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']); }
async function envolver(clave, maestra, kid) { const salt = azar(16), iter = 600000; return {kid, salt: b64(salt), iter, dek: b64(await cifrar(await derivar(clave, salt, iter), maestra)), mod: Date.now()}; }
const maestra = async (a, clave) => descifrar(await derivar(clave, de64(a.clave.salt), a.clave.iter), de64(a.clave.dek)); // falla si la clave no es

let docs = [], textos = new Map();
{ const cerr = new Set(areas.filter(a => a.clave).map(a => a.id));
  docs = (await todos('docs')).filter(d => !d.sec && !cerr.has(d.area)); const ids = new Set(docs.map(d => d.id));
  textos = new Map((await todos('textos')).filter(t => ids.has(t.id)).map(t => [t.id, t]));
  if (primeraVez && docs.length) { for (const d of docs) { d.area = cat(d.cat).area || ''; d.nuevo = true; d.mod = d.creado; } await escribir(docs.map(d => ['docs', d])); } }

// Toda escritura de documentos pasa por aquí: si el área tiene clave, se guarda cifrado
async function ops(d, blob, tx, plano) {
  const {_n, _ck, _ar, ...m} = d, a = area(d.area);
  if (!a?.clave || plano) return [['docs', m], ...(blob ? [['archivos', blob, d.id]] : []), ...(tx ? [['textos', tx]] : [])];
  const k = llaves.get(a.id); if (!k) throw new Error('Área cerrada');
  const {id, area: ar, mod, fav, visto, rec, srvMod, pend, ...s} = m;
  return [['docs', {id, area: ar, mod, fav, visto, rec, srvMod, pend, sec: await cJson(k, s)}], ...(blob ? [['archivos', {sec: new Blob([await cifrar(k, await blob.arrayBuffer())])}, id]] : []), ...(tx ? [['textos', {id, sec: await cJson(k, tx)}]] : [])];
}
const guardar = async (d, cambio) => { if (cambio) { d.mod = Date.now(); if (CON) d.pend = true; } await escribir(await ops(d)); };
async function leerArchivo(d) { const x = await leer('archivos', d.id); return x?.sec ? new Blob([await descifrar(llaves.get(d.area), new Uint8Array(await x.sec.arrayBuffer()))], {type: MIME[ext(d.archivo)] || 'application/octet-stream'}) : x; }
async function mover(d, id) { // cambia de área y vuelve a guardar el archivo según corresponda
  if ((d.area || '') === (id || '')) return guardar(d, true);
  const blob = await leerArchivo(d), antes = d.area; d.area = id; d.mod = Date.now(); if (CON) d.pend = true;
  try { await escribir(await ops(d, blob, textos.get(d.id))); } catch (e) { d.area = antes; throw e; }
}
async function abrirArea(a, clave) {
  llaves.set(a.id, await llave(await maestra(a, clave))); await cargarArea(a);
}
async function cargarArea(a) {
  const k = llaves.get(a.id); docs = docs.filter(d => d.area !== a.id);
  for (const c of (await todos('docs')).filter(d => d.area === a.id)) {
    try {
      const {sec, ...m} = c, t = await leer('textos', c.id), d = sec ? {...await dJson(k, sec), ...m} : m, tx = t?.sec ? await dJson(k, t.sec) : t;
      docs.push(d); if (tx) textos.set(d.id, tx);
      if (k && !sec) await escribir(await ops(d, await leerArchivo(d), tx)); // termina un cifrado que quedó a medias
    } catch (e) { console.warn('No se pudo abrir un documento', e); }
  }
}
function cerrarArea(a) { llaves.delete(a.id); for (const d of docs) if (d.area === a.id) textos.delete(d.id); docs = docs.filter(d => d.area !== a.id); }
async function ponerClave(a, clave) {
  if (a.clave) { throw new Error('ya tiene clave'); }
  const m = azar(32), suyos = docs.filter(d => d.area === a.id); a.clave = await envolver(clave, m, uid()); llaves.set(a.id, await llave(m)); await escribir([['areas', a]]);
  for (const d of suyos) await escribir(await ops(d, await leerArchivo(d), textos.get(d.id)));
}
async function quitarClave(a) {
  for (const d of docs.filter(d => d.area === a.id)) await escribir(await ops(d, await leerArchivo(d), textos.get(d.id), true));
  a.clave = null; llaves.delete(a.id); await escribir([['areas', a]]);
}
let oculta = 0; // se cierran solas si la app queda más de 5 minutos en segundo plano
document.addEventListener('visibilitychange', () => { if (document.hidden) oculta = Date.now(); else if (oculta && Date.now() - oculta > 3e5 && llaves.size && !ocupado) { cerrarHoja(); areas.filter(a => a.clave).forEach(cerrarArea); pintar(); } });

const enTexto = s => ' ' + norm(s).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
function sugerirArea(ruta, nombre, texto, idCat, contexto) {
  if (contexto) return contexto;
  const ok = areas.filter(abierta).sort((a, b) => b.nombre.length - a.nombre.length);
  for (const t of [enTexto(ruta), enTexto(nombre), enTexto(texto.slice(0, 600))]) { const a = ok.find(a => a.id !== 'comunes' && t.includes(enTexto(a.nombre))); if (a) return a.id; }
  if (enTexto(ruta).includes(' comunes ')) return 'comunes';
  const p = cat(idCat).area; return p && area(p) && abierta(area(p)) ? p : '';
}
function clasificar(nombre, texto, carpeta) {
  if (carpeta) { const f = norm(carpeta), c = cats.find(c => c.id !== 'otros' && (norm(c.nombre) === f || f.includes(norm(c.nombre)))); if (c) return c.id; nombre = carpeta + ' ' + nombre; }
  const limpio = s => ' ' + norm(s).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const a = limpio(nombre), b = limpio(texto.slice(0, 500)), c = limpio(texto.slice(0, 4000));
  let mejor = 'otros', max = 0;
  for (const k of cats) {
    let p = 0;
    for (const w of (k.claves || '').split(',').map(limpio)) {
      if (!w.trim()) continue;
      const largo = w.trim().split(' ').length, w2 = w.trimEnd() + 's ', hay = t => t.includes(w) || t.includes(w2);
      p = Math.max(p, (hay(a) ? 6 * largo : 0) + (hay(b) ? 3 * largo : 0) + (hay(c) ? largo : 0));
    }
    if (p > max) { max = p; mejor = k.id; }
  }
  return mejor;
}
function deducir(nombre, texto) {
  const n = nombre.replace(/_/g, ' '), t = n + '\n' + texto.slice(0, 1500), r = {};
  const v = /(?:^|[\s\-(.])(?:rev(?:isi[oó]n)?|versi[oó]n|ver|v)[\s.:°Nº\-]*(\d{1,3}(?:\.\d+)?|[A-Z](?![a-z]))/i.exec(n) || /\b(?:revisi[oó]n|rev|versi[oó]n)[\s.:°Nº\-]*(\d{1,3}(?:\.\d+)?)\b/i.exec(texto.slice(0, 1500));
  if (v) r.version = v[1].toUpperCase();
  const x = norm(t);
  r.mina = /\bcandelaria norte\b/.test(x) ? 'Candelaria Norte' : /\bcandelaria sur\b/.test(x) ? 'Candelaria Sur' : /\bmina santos\b|\bsantos\b/.test(norm(n)) || /\bmina santos\b/.test(x) ? 'Mina Santos' : '';
  const l = /\b(?:nivel|nv|cota)[\s.\-]*(\d{1,4})\b/.exec(norm(n));
  r.lugar = l ? 'Nivel ' + l[1] : '';
  return r;
}
const titulo = n => n.replace(/\.[a-z0-9]{1,5}$/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim() || 'Documento';
const raiz = s => norm(s).replace(/\(\d+\)|\bcopia\b/g, ' ').replace(/(?:^|[\s\-(.])(?:rev(?:ision)?|version|ver|v)[\s.:°\-]*(?:\d+(?:\.\d+)?|[a-z]\b)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

/* ---------- tipos y lectura de contenido ---------- */
const ext = n => (/\.([a-z0-9]{1,5})$/i.exec(n)?.[1] || '').toLowerCase();
function tipo(nombre, mime = '') {
  const e = ext(nombre);
  if (e === 'pdf' || mime === 'application/pdf') return 'pdf';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic', 'heif'].includes(e) || (!e && mime.startsWith('image/'))) return 'img';
  if (['docx', 'xlsx', 'pptx'].includes(e)) return e;
  if (e === 'xlsm') return 'xlsx';
  if (['txt', 'csv', 'md'].includes(e)) return 'txt';
  return 'otro';
}
const SELLO = {pdf: 'PDF', img: 'Foto', docx: 'Word', xlsx: 'Excel', pptx: 'PPT', txt: 'Texto'};
const sello = d => SELLO[d.tipo] || ext(d.archivo).toUpperCase() || '?';
let _pdf;
async function pdfjs() { if (!_pdf) { _pdf = await import('./pdf.min.mjs'); _pdf.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', location.href).href; } return _pdf; }
async function abrirPdf(blob) {
  const p = await pdfjs();
  const t = p.getDocument({data: await blob.arrayBuffer(), standardFontDataUrl: new URL('./', location.href).href, isEvalSupported: false});
  t.onPassword = () => t.destroy();
  return t.promise;
}
const parseXml = s => new DOMParser().parseFromString(s, 'application/xml');
const porTag = (n, t) => [...n.getElementsByTagNameNS('*', t)];
async function leerZipOffice(blob) { await cargarScript('jszip.min.js'); return JSZip.loadAsync(blob); }

async function leerXlsx(blob) {
  const z = await leerZipOffice(blob), xml = async p => z.file(p) ? parseXml(await z.file(p).async('string')) : null;
  const libro = await xml('xl/workbook.xml'), rels = await xml('xl/_rels/workbook.xml.rels'), cs = await xml('xl/sharedStrings.xml'), st = await xml('xl/styles.xml');
  const txt = n => porTag(n, 't').filter(t => !t.parentNode.localName.startsWith('rPh')).map(t => t.textContent).join('');
  const comp = cs ? porTag(cs, 'si').map(txt) : [];
  const fmt = {}; if (st) for (const f of porTag(st, 'numFmt')) fmt[f.getAttribute('numFmtId')] = f.getAttribute('formatCode');
  const hijos = (n, t) => n ? [...n.children].filter(c => c.localName === t) : [];
  const fuentes = st ? hijos(porTag(st, 'fonts')[0], 'font').map(f => porTag(f, 'b').some(b => b.getAttribute('val') !== '0')) : [];
  const fondos = st ? hijos(porTag(st, 'fills')[0], 'fill').map(f => { const c = porTag(f, 'fgColor')[0]?.getAttribute('rgb'); return porTag(f, 'patternFill')[0]?.getAttribute('patternType') === 'solid' && /^[0-9A-F]{8}$/i.test(c || '') ? '#' + c.slice(2) : ''; }) : [];
  const xf = st ? hijos(porTag(st, 'cellXfs')[0], 'xf').map(x => { const id = +x.getAttribute('numFmtId'), f = fmt[id] || '';
    return {b: fuentes[+x.getAttribute('fontId')], f: fondos[+x.getAttribute('fillId')], pct: id === 9 || id === 10 || /%/.test(f), hora: [18, 19, 20, 21].includes(id) || (/h/i.test(f) && !/[dy]/i.test(f)), dia: [14, 15, 16, 17, 22].includes(id) || /[dy]/i.test(f.replace(/\[[^\]]*\]|"[^"]*"/g, ''))}; }) : [];
  const col = r => { let n = 0; for (const c of /^[A-Z]+/.exec(r)[0]) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  const pos = r => [parseInt(/\d+/.exec(r)[0]) - 1, col(r)];
  const num = (v, x) => {
    const n = +v; if (!isFinite(n)) return v;
    if (x?.dia && n > 0) { const d = new Date(Math.round((n - 25569) * 864e5)); return isNaN(d) ? v : d.toISOString().slice(0, 10).split('-').reverse().join('-'); }
    if (x?.hora) { const m = Math.round((n % 1) * 1440); return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
    return x?.pct ? (Math.round(n * 1e4) / 100).toLocaleString('es-CL') + '%' : (Math.round(n * 1e6) / 1e6).toLocaleString('es-CL', {useGrouping: false, maximumFractionDigits: 6});
  };
  const hojas = [];
  for (const s of porTag(libro, 'sheet')) {
    if ((s.getAttribute('state') || 'visible') !== 'visible') continue;
    const rid = [...s.attributes].find(a => a.localName === 'id' && a.name !== 'sheetId')?.value;
    const dest = porTag(rels, 'Relationship').find(r => r.getAttribute('Id') === rid)?.getAttribute('Target'); if (!dest) continue;
    const h = await xml(dest.startsWith('/') ? dest.slice(1) : 'xl/' + dest); if (!h) continue;
    const celdas = new Map(); let mf = -1, mc = -1;
    for (const c of porTag(h, 'c')) {
      const r = c.getAttribute('r'); if (!r) continue;
      const [f, k] = pos(r), t = c.getAttribute('t'), v = porTag(c, 'v')[0]?.textContent, x = xf[+c.getAttribute('s')];
      const val = t === 's' ? comp[+v] ?? '' : t === 'inlineStr' ? txt(c) : t === 'b' ? (v === '1' ? 'Sí' : 'No') : v == null ? '' : t === 'str' || t === 'e' ? v : num(v, x);
      if (val !== '' || x?.f) { celdas.set(f + ',' + k, {v: val, b: x?.b, f: x?.f}); if (val !== '') { mf = Math.max(mf, f); mc = Math.max(mc, k); } }
    }
    const anchos = []; for (const c of porTag(h, 'col')) for (let i = +c.getAttribute('min') - 1; i < Math.min(+c.getAttribute('max'), 200); i++) anchos[i] = c.getAttribute('hidden') === '1' ? 0 : +c.getAttribute('width');
    const unidas = porTag(h, 'mergeCell').map(m => m.getAttribute('ref').split(':').map(pos));
    hojas.push({nombre: s.getAttribute('name'), celdas, filas: Math.min(mf + 1, 3000), cols: Math.min(mc + 1, 100), anchos, unidas, cortada: mf >= 3000 || mc >= 100});
  }
  return hojas;
}

// Devuelve texto por página + miniatura
async function extraer(blob, t, paso = () => {}) {
  const r = {paginas: [], tam: null, mini: null, img: null};
  if (t === 'pdf') {
    const pdf = await abrirPdf(blob);
    try {
      r.tam = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const p = await pdf.getPage(i), v = p.getViewport({scale: 1});
        r.tam.push([v.width, v.height]);
        if (i === 1) {
          const e = 220 / v.width, w = p.getViewport({scale: e}), c = el('canvas', {}); c.width = 220; c.height = Math.min(Math.round(w.height), 320);
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
          await p.render({canvasContext: g, viewport: w}).promise; r.mini = c.toDataURL('image/jpeg', .7);
        }
        const x = await p.getTextContent();
        r.paginas.push(x.items.map(s => (s.str || '') + (s.hasEOL ? ' ' : '')).join('').replace(/\s+/g, ' ').trim());
        p.cleanup(); if (i % 5 === 0) paso(i, pdf.numPages);
      }
    } finally { pdf.loadingTask.destroy(); }
  } else if (t === 'img') {
    const b = await createImageBitmap(blob); r.tam = [[b.width, b.height]];
    const c = el('canvas', {}); c.width = 220; c.height = Math.min(320, Math.round(220 * b.height / b.width)); c.getContext('2d').drawImage(b, 0, 0, 220, 220 * b.height / b.width); r.mini = c.toDataURL('image/jpeg', .7); b.close();
  } else if (t === 'docx') {
    const z = await leerZipOffice(blob), partes = Object.keys(z.files).filter(f => /^word\/(header\d*|document|footer\d*)\.xml$/.test(f)).sort((a, b) => b.includes('header') - a.includes('header'));
    let s = ''; for (const p of partes) { const x = parseXml(await z.file(p).async('string')); s += porTag(x, 'p').map(p => porTag(p, 't').map(t => t.textContent).join('')).filter(Boolean).join('\n') + '\n'; }
    r.paginas = [s];
  } else if (t === 'xlsx') {
    r.paginas = (await leerXlsx(blob)).map(h => h.nombre + '\n' + [...h.celdas.values()].map(c => c.v).filter(Boolean).join(' '));
  } else if (t === 'pptx') {
    const z = await leerZipOffice(blob), l = Object.keys(z.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
    for (const f of l) r.paginas.push(porTag(parseXml(await z.file(f).async('string')), 'p').map(p => porTag(p, 't').map(t => t.textContent).join('')).filter(Boolean).join('\n'));
  } else if (t === 'txt') r.paginas = [(await leerTexto(blob)).slice(0, 2e6)];
  return r;
}
async function leerTexto(b) { const a = await b.arrayBuffer(); try { return new TextDecoder('utf-8', {fatal: true}).decode(a); } catch { return new TextDecoder('windows-1252').decode(a); } }

/* ---------- ZIP (respaldo) ---------- */
const TCRC = Uint32Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; });
const crc32 = u => { let c = -1; for (let i = 0; i < u.length; i++) c = TCRC[(c ^ u[i]) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; };
function armarZip(items) { // items: {nombre, blob, crc}. Los archivos no se copian a memoria.
  const partes = [], dir = []; let off = 0; const d = new Date(), enc = new TextEncoder();
  const hora = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dia = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
  const cab = (firma, extra, it, nom) => { const b = new DataView(new ArrayBuffer(firma === 0x04034b50 ? 30 : 46)); let p = 0; const s = v => { b.setUint16(p, v, true); p += 2; }, l = v => { b.setUint32(p, v, true); p += 4; };
    l(firma); if (extra) s(20); s(20); s(0x800); s(0); s(hora); s(dia); l(it.crc); l(it.blob.size); l(it.blob.size); s(nom.length); s(0); if (extra) { s(0); s(0); s(0); l(0); l(it.off); } return b.buffer; };
  for (const it of items) { const nom = enc.encode(it.nombre); it.off = off; partes.push(cab(0x04034b50, false, it, nom), nom, it.blob); dir.push(cab(0x02014b50, true, it, nom), nom); off += 30 + nom.length + it.blob.size; }
  const td = dir.reduce((a, x) => a + x.byteLength, 0), f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, items.length, true); f.setUint16(10, items.length, true); f.setUint32(12, td, true); f.setUint32(16, off, true);
  return new Blob([...partes, ...dir, f.buffer], {type: 'application/zip'});
}
const CP850 = {0x82: 'é', 0xA0: 'á', 0xA1: 'í', 0xA2: 'ó', 0xA3: 'ú', 0xA4: 'ñ', 0xA5: 'Ñ', 0x81: 'ü', 0xB5: 'Á', 0x90: 'É', 0xD6: 'Í', 0xE0: 'Ó', 0xE9: 'Ú', 0xA7: 'º', 0xF8: '°'};
async function abrirZip(blob) {
  const cola = new Uint8Array(await blob.slice(-66000).arrayBuffer()); let i = cola.length - 22;
  while (i >= 0 && !(cola[i] === 0x50 && cola[i + 1] === 0x4b && cola[i + 2] === 5 && cola[i + 3] === 6)) i--;
  if (i < 0) throw new Error('El ZIP está incompleto o dañado');
  const f = new DataView(cola.buffer, i), tam = f.getUint32(12, true), ini = f.getUint32(16, true);
  if (ini === 0xffffffff) throw new Error('El ZIP es demasiado grande; divídelo en partes');
  const buf = await blob.slice(ini, ini + tam).arrayBuffer(), v = new DataView(buf), out = []; let p = 0;
  while (p + 46 <= buf.byteLength && v.getUint32(p, true) === 0x02014b50) {
    const g = o => v.getUint16(p + o, true), u = new Uint8Array(buf, p + 46, g(28)); let nombre;
    try { nombre = new TextDecoder('utf-8', {fatal: true}).decode(u); } catch { nombre = [...u].map(c => c < 128 ? String.fromCharCode(c) : CP850[c] || '_').join(''); }
    const e = {nombre: nombre.replace(/\\/g, '/'), met: g(10), cifrado: g(8) & 1, tc: v.getUint32(p + 20, true), off: v.getUint32(p + 42, true)};
    e.leer = async () => {
      if (e.cifrado) throw new Error('ZIP con clave');
      const h = new DataView(await blob.slice(e.off, e.off + 30).arrayBuffer()), d = e.off + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = blob.slice(d, d + e.tc);
      if (e.met === 0) return b;
      if (e.met !== 8) throw new Error('Compresión no compatible');
      return new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    };
    if (!nombre.endsWith('/') && !/(^|\/)(__MACOSX|\.|Thumbs\.db|desktop\.ini|~\$)/i.test(nombre)) out.push(e);
    p += 46 + g(28) + g(30) + g(32);
  }
  return out;
}

/* ---------- cargar documentos ---------- */
const MIME = {pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', txt: 'text/plain', csv: 'text/csv'};
let ocupado = false;
async function preparar(archivo, nombre) {
  const buf = await archivo.arrayBuffer();
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
  return {hash, crc: crc32(new Uint8Array(buf)), blob: new Blob([buf], {type: archivo.type || MIME[ext(nombre)] || 'application/octet-stream'})};
}
async function guardarNuevo(archivo, nombre, carpeta, extra, paso, ruta = '') {
  const {hash, crc, blob} = await preparar(archivo, nombre);
  const igual = docs.find(d => d.hash === hash); if (igual) return {repetido: igual};
  const t = tipo(nombre, blob.type); let x = {paginas: [], tam: null, mini: null}, fallo = false;
  try { x = await extraer(blob, t, paso); } catch (e) { console.warn(e); fallo = true; }
  const texto = x.paginas.join('\n'), ti = extra?.titulo || titulo(nombre), ded = deducir(titulo(nombre), texto);
  const d = {id: uid(), titulo: ti, archivo: nombre, tipo: t, tam: blob.size, hash, crc, cat: clasificar(nombre, texto, carpeta), version: ded.version || '', mina: ded.mina, lugar: ded.lugar, vence: '', notas: '', fav: false,
    creado: Date.now(), visto: 0, mini: x.mini, nuevo: true, paginas: t === 'pdf' ? x.tam?.length || 0 : 0, sinTexto: t === 'pdf' && !fallo && texto.trim().length < 20, fallo};
  d.area = sugerirArea(ruta, ti, texto, d.cat, extra?.area); d.mod = d.creado; if (CON) d.pend = true;
  const r = raiz(ti), previo = r.length > 5 && docs.find(o => raiz(o.titulo) === r && (!d.area || !o.area || o.area === d.area)); if (previo) d.reemplaza = previo.id;
  const tx = {id: d.id, paginas: x.paginas, medidas: x.tam};
  await escribir(await ops(d, blob, tx));
  docs.push(d); textos.set(d.id, tx); return {nuevo: d};
}
async function cargar(archivos, extra) {
  if (!puedeEditar()) return avisar('Solo quien sube documentos puede cargar archivos');
  archivos = [...archivos]; if (!archivos.length || ocupado) return;
  ocupado = true; hoja.dataset.fija = 1;
  const que = el('p.sec', {style: {'overflow-wrap': 'anywhere'}}, 'Leyendo…'), barra = el('progress', {max: 1, value: 0});
  abrirHoja(el('h2', {}, 'Guardando en el teléfono'), que, barra);
  navigator.storage?.persist?.();
  const nuevos = [], repetidos = [], malos = []; let respaldo = null, lleno = false;
  try {
    const cola = [];
    for (const a of archivos) {
      if (ext(a.name) !== 'zip') { cola.push({nombre: a.name || 'Archivo', leer: async () => a}); continue; }
      try {
        const z = await abrirZip(a), idx = z.find(e => e.nombre === 'carpeta.json');
        if (idx) respaldo = await restaurar(z, idx, (i, n) => { que.textContent = `Restaurando ${i} de ${n}`; barra.max = n; barra.value = i; });
        else for (const e of z) { const p = e.nombre.split('/'); cola.push({nombre: p.pop(), ruta: p.join('/'), carpeta: p.pop() || '', leer: e.leer}); }
      } catch (e) { if (e.name === 'QuotaExceededError') throw e; malos.push(a.name + ': ' + e.message); }
    }
    for (const [i, c] of cola.entries()) {
      const base = `${i + 1} de ${cola.length}: ${c.nombre}`; que.textContent = base; barra.max = cola.length; barra.value = i;
      try { const r = await guardarNuevo(await c.leer(), c.nombre, c.carpeta, extra, (p, n) => { que.textContent = `${base} (página ${p} de ${n})`; barra.value = i + p / n; }, c.ruta); r.nuevo ? nuevos.push(r.nuevo) : repetidos.push(r.repetido); }
      catch (e) { if (e?.name === 'QuotaExceededError') throw e; malos.push(c.nombre + ': no se pudo leer'); }
    }
  } catch (e) { console.error(e); lleno = true; }
  ocupado = false; delete hoja.dataset.fija; cerrarHoja();
  if (lleno) malos.push('El teléfono no tiene espacio para guardar más. Libera espacio y vuelve a cargar lo que falta.');
  if (malos.length) abrirHoja(el('h2', {}, 'Algunos archivos no se guardaron'), malos.map(m => el('p', {}, m)), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido')));
  if (nuevos.length) { ir('revisar'); if (repetidos.length) avisar(`${n_docs(repetidos.length)} ya estaba${repetidos.length > 1 ? 'n' : ''} en la carpeta`); }
  else { pintar(); if (respaldo !== null) avisar(respaldo, null, null, 7000); else if (repetidos.length) avisar('Ya estaba en la carpeta', 'Ver', () => ir('d/' + repetidos[0].id)); }
}
async function restaurar(z, idx, paso) {
  const b = JSON.parse(await (await idx.leer()).text()), txt = v => String(v ?? ''), cuenta = {n: 0, act: 0, ret: 0}, mapa = {}, tocadas = new Set();
  for (const c of b.cats || []) if (!cats.some(x => x.id === c.id)) { const x = {id: txt(c.id), nombre: txt(c.nombre), claves: txt(c.claves), area: txt(c.area), orden: cats.length, pend: !!CON}; cats.push(x); await escribir([['cats', x]]); }
  let crudos = new Map((await todos('docs')).map(d => [d.id, d]));
  for (const a of b.areas || []) {
    const cl = a.clave && {kid: txt(a.clave.kid), salt: txt(a.clave.salt), iter: Math.min(Math.max(+a.clave.iter || 0, 1e5), 5e6), dek: txt(a.clave.dek), mod: +a.clave.mod || 0};
    const nueva = async (id, nombre) => { const x = {id, nombre, color: COLORES.includes(a.color) ? a.color : COLORES[6], orden: areas.length, clave: cl || null, pend: !!CON}; areas.push(x); await escribir([['areas', x]]); return id; };
    let l = area(a.id); if (!l) { mapa[a.id] = await nueva(txt(a.id), txt(a.nombre)); continue; }
    const vacia = ![...crudos.values()].some(d => d.area === l.id);
    if (cl && !l.clave && vacia && l.id !== 'comunes') { l.clave = cl; await escribir([['areas', l]]); }
    else if (cl && l.clave?.kid === cl.kid) { if (cl.mod > l.clave.mod) { l.clave = cl; await escribir([['areas', l]]); } }
    else if (cl || (l.clave && !abierta(l))) { const id = l.id + '-' + (cl?.kid || 'abierta'); mapa[a.id] = area(id) ? id : await nueva(id, txt(a.nombre) + (cl ? ' (otra clave)' : ' (recibida)')); continue; }
    mapa[a.id] = l.id;
  }
  const lista = b.docs || [], rec = b.tipo === 'envio' ? txt(b.origen) : undefined, vienen = new Set(lista.map(o => o.id));
  for (const [i, o] of lista.entries()) {
    paso(i + 1, lista.length);
    const prev = crudos.get(o.id), ar = mapa[o.area] || '', e = z.find(e => e.nombre === o.ruta); if (!e || typeof o.id !== 'string') continue;
    if (prev && (+o.mod || 0) <= (prev.mod || prev.creado || 0)) continue;
    if (o.sec) {
      const t = z.find(e => e.nombre === o.rutaTexto), base = {id: o.id, area: ar, mod: +o.mod || 0, fav: prev ? !!prev.fav : !!o.fav, visto: prev?.visto || o.visto || 0, rec: rec ?? prev?.rec, sec: de64(o.sec)};
      await escribir([['docs', base], ['archivos', {sec: await e.leer()}, o.id], ...(t ? [['textos', {id: o.id, sec: new Uint8Array(await (await t.leer()).arrayBuffer())}]] : [])]); tocadas.add(ar);
    } else {
      const {hash, crc, blob} = await preparar(await e.leer(), txt(o.archivo)), {ruta, texto, reemplaza, srvMod, srvArch, pend, ...m} = o;
      if (!prev && docs.some(d => d.hash === hash && (d.area || '') === ar)) continue;
      const d = {...m, area: ar, hash, crc, tam: blob.size, tipo: tipo(m.archivo, blob.type), mini: /^data:image\/jpeg;base64,[\w+/=]*$/.test(m.mini || '') ? m.mini : null, fav: prev ? !!prev.fav : !!m.fav, visto: prev?.visto || m.visto || 0, rec: rec ?? prev?.rec, mod: +m.mod || +m.creado || 0, nuevo: !ar || !!m.nuevo, ...(CON && {pend: true, srvMod: docs.find(x => x.id === m.id)?.srvMod, srvArch: docs.find(x => x.id === m.id)?.srvArch})}, tx = {id: d.id, paginas: texto?.paginas || [], medidas: texto?.medidas || null};
      await escribir(await ops(d, blob, tx)); docs = docs.filter(x => x.id !== d.id); docs.push(d); textos.set(d.id, tx);
    }
    prev ? cuenta.act++ : cuenta.n++;
  }
  // Un envío manda el área completa: lo que esa persona ya sacó, se retira también aquí
  if (rec) for (const c of crudos.values()) if (c.rec === rec && !vienen.has(c.id) && Object.values(mapa).includes(c.area)) { await escribir(['docs', 'archivos', 'textos'].map(s => [s, null, c.id])); docs = docs.filter(d => d.id !== c.id); textos.delete(c.id); cuenta.ret++; }
  for (const id of tocadas) { const a = area(id); if (a?.clave && llaves.has(id)) await cargarArea(a); }
  const p = [cuenta.n && `${cuenta.n} nuevo${cuenta.n > 1 ? 's' : ''}`, cuenta.act && `${cuenta.act} actualizado${cuenta.act > 1 ? 's' : ''}`, cuenta.ret && `${cuenta.ret} retirado${cuenta.ret > 1 ? 's' : ''}`].filter(Boolean);
  return p.length ? 'Documentos: ' + p.join(', ') : 'Ya tenías todo al día';
}
async function empaquetar(ids) { // sin ids = respaldo de todo; con ids = envío de esas áreas
  hoja.dataset.fija = 1; abrirHoja(el('h2', {}, ids ? 'Preparando envío' : 'Preparando respaldo'), el('p.sec', {}, 'Reuniendo documentos'), el('progress', {}));
  try {
    const seguro = s => s.replace(/[\\/:*?"<>|\x00-\x1f]/g, '-').replace(/[. ]+$/, '').slice(0, 110) || 'Documento', usados = new Set(), items = [], lista = [];
    for (const d of (await todos('docs')).filter(d => !ids || ids.includes(d.area))) {
      const x = await leer('archivos', d.id), a = area(d.area); if (!x) continue;
      const {fav, visto, rec, nuevo, reemplaza, srvMod, srvArch, pend, ...m} = d, meta = ids ? m : d;
      if (d.sec) {
        const ruta = `Con clave/${d.id}.bin`, rutaTexto = `Con clave/${d.id}.texto.bin`, t = await leer('textos', d.id);
        items.push({nombre: ruta, blob: x.sec, crc: crc32(new Uint8Array(await x.sec.arrayBuffer()))}); if (t?.sec) items.push({nombre: rutaTexto, blob: new Blob([t.sec]), crc: crc32(t.sec)});
        lista.push({...meta, sec: b64(d.sec), ruta, rutaTexto}); continue;
      }
      if (a?.clave) throw new Error(`Abre primero «${a.nombre}» con su clave y vuelve a intentarlo.`);
      const e = ext(d.archivo), base = [a?.nombre || 'Sin área', cat(d.cat).nombre, d.titulo].map(seguro).join('/'); let ruta = base + (e ? '.' + e : ''), i = 2;
      while (usados.has(norm(ruta))) ruta = `${base} (${i++})${e ? '.' + e : ''}`;
      const t = textos.get(d.id); usados.add(norm(ruta)); items.push({nombre: ruta, blob: x, crc: d.crc}); lista.push({...meta, ruta, texto: t && {paginas: t.paginas, medidas: t.medidas}});
    }
    if (!aj.origen) await ajustar('origen', uid());
    const env = areas.filter(a => !ids || ids.includes(a.id)), j = new TextEncoder().encode(JSON.stringify({app: 'carpeta-terreno', formato: 2, tipo: ids ? 'envio' : 'respaldo', origen: aj.origen, fecha: new Date().toISOString(), cats, areas: env, docs: lista}));
    items.push({nombre: 'carpeta.json', blob: new Blob([j]), crc: crc32(j)});
    if (items.reduce((a, x) => a + x.blob.size, 0) > 3.9e9) throw new Error('Supera los 4 GB. Envía menos áreas.');
    const f = new File([armarZip(items)], seguro(ids ? (env.length < 3 ? env.map(a => a.nombre).join(' y ') : env.length + ' áreas') + ' ' + hoy() : 'Respaldo carpeta de terreno ' + hoy()) + '.zip', {type: 'application/zip'});
    delete hoja.dataset.fija; const cl = env.some(a => a.clave);
    abrirHoja(el('h2', {}, ids ? 'Envío listo' : 'Respaldo listo'), el('p.sec', {}, `${n_docs(lista.length)}, ${peso(f.size)}. ` + (ids ? 'Mándalo por WhatsApp, correo o tu nube. Quien lo reciba lo carga desde el botón Cargar.' : 'Guárdalo en el computador o en tu nube.')), cl && el('p.sec', {}, 'Las áreas con clave van cifradas: solo las abre quien tenga la clave.'),
      el('div.pila', {}, el('button.btn.pri', {onclick: async () => { if (await entregar(f)) { if (!ids) await ajustar('respaldo', Date.now()); cerrarHoja(); pintar(); } }}, ids ? 'Guardar envío' : 'Guardar respaldo'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
  } catch (e) { delete hoja.dataset.fija; abrirHoja(el('h2', {}, 'No se pudo crear el archivo'), el('p', {}, e.message || 'Falta espacio en el teléfono.'), el('div.pila', {}, el('button.btn', {onclick: cerrarHoja}, 'Cerrar'))); }
}
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function entregar(f, compartir = esIOS) {
  if (compartir && navigator.canShare?.({files: [f]})) { try { await navigator.share({files: [f]}); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const u = URL.createObjectURL(f), a = el('a', {href: u, download: f.name}); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4);
  avisar('Guardado en Descargas: ' + f.name); return true;
}
async function compartirDoc(d) {
  const b = await leerArchivo(d), e = ext(d.archivo);
  await entregar(new File([b], d.titulo.replace(/[\\/:*?"<>|]/g, '-') + (e ? '.' + e : ''), {type: b.type}), true);
}

/* ---------- ajustes ---------- */
const aj = {tema: await leer('ajustes', 'tema') || 'auto', respaldo: await leer('ajustes', 'respaldo') || 0, origen: await leer('ajustes', 'origen')};
const ajustar = (k, v) => { aj[k] = v; return escribir([['ajustes', v, k]]); };
const ponerTema = () => aj.tema === 'auto' ? delete document.documentElement.dataset.tema : document.documentElement.dataset.tema = aj.tema;
ponerTema();

/* ---------- búsqueda ---------- */
function buscar(q) {
  const w = norm(q).split(/\s+/).filter(Boolean); if (!w.length) return [];
  const res = [];
  for (const d of docs) {
    const t = norm(d.titulo), m = norm([area(d.area)?.nombre, cat(d.cat).nombre, d.mina, d.lugar, d.notas, d.version && 'rev ' + d.version, d.archivo].join(' ')), pg = d._n ??= (textos.get(d.id)?.paginas || []).map(norm);
    let p = 0, ok = true;
    for (const x of w) { if (t.includes(x)) p += 10; else if (m.includes(x)) p += 5; else if (pg.some(s => s.includes(x))) p += 1; else { ok = false; break; } }
    if (!ok) continue;
    let mejor = -1, mx = 0; const junto = w.join(' ');
    pg.forEach((s, i) => { const n = w.filter(x => s.includes(x)).length + (w.length > 1 && s.includes(junto) ? 5 : 0); if (n > mx) { mx = n; mejor = i; } });
    res.push({d, p: p + (d.fav ? 1 : 0) + mx / 100, pag: mejor, w});
  }
  return res.sort((a, b) => b.p - a.p || b.d.visto - a.d.visto);
}
function resaltar(txt, w) {
  const n = norm(txt), out = []; let i = 0;
  while (i < txt.length) { let k = -1, l = 0; for (const x of w) { const j = n.indexOf(x, i); if (j >= 0 && (k < 0 || j < k)) { k = j; l = x.length; } } if (k < 0) break; out.push(txt.slice(i, k), el('mark', {}, txt.slice(k, k + l))); i = k + l; }
  out.push(txt.slice(i)); return out;
}
function fragmento(r) {
  if (r.pag < 0) return null;
  const s = textos.get(r.d.id).paginas[r.pag].normalize('NFC'), n = norm(s); let k = n.indexOf(r.w.join(' ')); if (k < 0) k = Math.min(...r.w.map(x => n.indexOf(x)).filter(x => x >= 0));
  const a = Math.max(0, k - 40), t = (a ? '…' : '') + s.slice(a, k + 100).replace(/\s+/g, ' ') + '…';
  return el('span.frag', {}, r.d.tipo === 'pdf' ? `Pág. ${r.pag + 1}: ` : '', resaltar(t, r.w));
}

/* ---------- piezas ---------- */
const mini = d => el('span.mini', {style: tono(area(d.area))}, d.mini ? el('img', {src: d.mini, alt: '', loading: 'lazy'}) : sello(d));
const vencido = d => d.vence && d.vence < hoy();
function filaDoc(d, r, conArea) {
  const fav = el('button.ico.fav', {'aria-label': 'Dejar a mano', 'aria-pressed': String(d.fav), onclick: async () => { d.fav = !d.fav; fav.setAttribute('aria-pressed', String(d.fav)); await guardar(d); avisar(d.fav ? 'Quedó a mano en el inicio' : 'Ya no está a mano'); }}, ico('estrella'));
  return el('li', {}, el('a', {href: '#d/' + d.id + (r?.pag > 0 ? '/' + (r.pag + 1) : '')}, mini(d), el('span', {}, el('span.tit', {}, r ? resaltar(d.titulo, r.w) : d.titulo),
    el('span.datos', {}, el('span', {}, sello(d)), conArea && [el('span', {}, area(d.area)?.nombre || 'Sin área'), el('span', {}, cat(d.cat).nombre)], d.version && el('span', {}, 'Rev. ' + d.version), d.mina && el('span', {}, d.mina), d.lugar && el('span', {}, d.lugar), d.vence && el('span' + (vencido(d) ? '.mal' : ''), {}, (vencido(d) ? 'Vencido el ' : 'Vence el ') + fecha(d.vence))),
    r && fragmento(r))), fav);
}
const volver = () => history.state?.dentro ? history.back() : ir('');
const cabecera = (t, ...der) => el('div.cab', {}, boton('atras', 'Volver', volver), el('h1', {}, t), ...der);

/* ---------- vistas ---------- */
let q = '';
const logo = () => el('img.logo', {src: 'logo.png', alt: 'Worldfine Ingeniería y Geofísica', width: 605, height: 190});
function carpeta() { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 52 42'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M2 6a4 4 0 0 1 4-4h12.5a4 4 0 0 1 3 1.4L25 7.5h21a4 4 0 0 1 4 4V36a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z'); s.append(p); return s; }
function vInicio() {
  const cuerpo = el('div', {});
  const borrar = boton('cerrar', 'Borrar búsqueda', () => { q = entrada.value = ''; pinta(); entrada.focus(); });
  const entrada = el('input', {type: 'search', id: 'q', placeholder: 'Buscar en todos los documentos', 'aria-label': 'Buscar en todos los documentos', enterkeyhint: 'search', autocomplete: 'off', oninput: () => { q = entrada.value; pinta(); }, onkeydown: e => e.key === 'Enter' && entrada.blur()});
  entrada.value = q;
  const pinta = () => { borrar.hidden = !q; cuerpo.replaceChildren(...(q.trim().length > 1 ? resultados() : portada())); };
  const resultados = () => { const r = buscar(q); return r.length ? [el('h2', {}, n_docs(r.length)), el('ul.docs', {}, r.slice(0, 60).map(x => filaDoc(x.d, x, true)))] : [el('div.vacio', {}, el('h2', {}, 'Nada con esas palabras'), el('p', {}, 'Prueba con menos palabras o con el nombre de la labor.'), areas.some(a => sinBajar(a.id)) && el('p.sec', {}, 'Solo se busca en las áreas descargadas en este teléfono.'), areas.some(a => !abierta(a)) && el('p.sec', {}, 'Las áreas cerradas con clave no se incluyen.'), docs.some(d => d.sinTexto || d.tipo === 'img') && el('p.sec', {}, 'Las fotos y los PDF escaneados solo se encuentran por título, lugar o notas.'))]; };
  const portada = () => {
    const nuevos = docs.filter(d => d.nuevo).length, favs = docs.filter(d => d.fav).sort((a, b) => b.visto - a.visto), rec = docs.filter(d => d.visto && !d.fav).sort((a, b) => b.visto - a.visto).slice(0, 5), venc = docs.filter(vencido).length;
    return [
      !docs.length && puedeEditar() && el('div.vacio', {}, el('h2', {}, 'Carga tus primeros documentos'), el('p', {}, 'Elige varios a la vez: PDF, Word, Excel, fotos o un ZIP con carpetas. Se ordenan solos y quedan en el teléfono.'), el('button.btn.pri.todo', {onclick: hojaCargar}, 'Cargar documentos')),
      nuevos > 0 && el('a.linea', {href: '#revisar'}, `Revisar ${n_docs(nuevos)} por ordenar`, ico('sigue')),
      venc > 0 && el('a.linea.mal', {href: '#vencidos'}, `${n_docs(venc)} con fecha vencida`, ico('sigue')),
      favs.length > 0 && [el('h2', {}, 'A mano'), el('div.mano', {}, favs.map(d => el('a', {href: '#d/' + d.id}, mini(d), el('span', {}, d.titulo))))],
      el('h2', {}, 'Áreas'), el('div.seps', {}, areas.map(a => { const l = docs.filter(d => d.area === a.id).sort((x, y) => (y.mod || 0) - (x.mod || 0)), ab = abierta(a), falta = sinBajar(a.id);
        const n = falta ? falta.n : l.length;
        return el('button.sep' + (!ab || falta ? '.fuera' : n ? '' : '.nada'), {style: tono(a), onclick: () => ir('a/' + a.id)}, el('span.carp', {}, carpeta(), ab ? n > 0 && el('b', {}, String(n)) : ico('candado')), el('span.ceja', {}, a.nombre, (a.restringida || a.clave) && ab && ico('candado')), ico('sigue'), el('span.cuerpo', {}, !ab ? 'Se abre con clave' : falta ? `Sin descargar (${peso(falta.bytes)})` : l.length ? l[0].titulo : a.id === 'comunes' ? 'Tránsito, evacuación y lo que usan todos' : 'Sin documentos')); })),
      rec.length > 0 && [el('h2', {}, 'Abiertos hace poco'), el('ul.docs', {}, rec.map(d => filaDoc(d, null, true)))]
    ].flat(9).filter(Boolean);
  };
  vista.append(el('header.tope', {}, el('div.marca', {}, logo()), el('div.azul', {}, el('h1', {}, 'Carpeta de terreno'), el('div.busca', {}, ico('lupa'), entrada, borrar), CON && lineaSinc())), cuerpo); pinta();
}
let filtroCat = '';
function vArea(id) {
  const a = area(id); if (!a) return ir('', true);
  if (!abierta(a)) {
    const i = el('input', {type: 'password', id: 'clave', autocomplete: 'off', required: true}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri.todo', {type: 'submit'}, 'Abrir área');
    vista.append(el('div.banda', {style: tono(a)}, cabecera(a.nombre)), el('form', {onsubmit: async e => { e.preventDefault(); if (b.disabled) return; b.disabled = true; b.textContent = 'Abriendo…'; m.textContent = '';
      try { await abrirArea(a, i.value); aviso.hidden = true; if (ruta()[1] === id) pintar(); } catch { llaves.delete(a.id); m.textContent = 'La clave no es correcta.'; b.disabled = false; b.textContent = 'Abrir área'; i.select(); } }},
      el('p', {}, 'Esta área se abre con clave. Pídela a quien la administra.'), el('label.c', {}, 'Clave', i), m, b)); return;
  }
  const l = docs.filter(d => d.area === id), grupos = cats.map(c => [c, l.filter(d => d.cat === c.id || (c.id === 'otros' && !cats.some(x => x.id === d.cat))).sort((x, y) => x.titulo.localeCompare(y.titulo, 'es', {numeric: true}))]).filter(g => g[1].length);
  if (!grupos.some(g => g[0].id === filtroCat)) filtroCat = '';
  const fila = el('div.chips', {}), cuerpo = el('div', {});
  const pinta = () => {
    fila.replaceChildren(...[['', 'Todos', l.length], ...grupos.map(([c, x]) => [c.id, c.nombre, x.length])].map(([k, n, x]) => el('button.chip', {'aria-pressed': String(filtroCat === k), onclick: () => { filtroCat = k; const s = fila.scrollLeft; pinta(); fila.scrollLeft = s; }}, `${n} ${x}`)));
    cuerpo.replaceChildren(...grupos.filter(g => !filtroCat || g[0].id === filtroCat).flatMap(([c, x]) => [el('h2', {}, c.nombre), el('ul.docs', {}, x.map(d => filaDoc(d)))]));
  };
  vista.append(el('div.banda', {style: tono(a)}, cabecera(a.nombre, a.clave && boton('candado', 'Cerrar área con clave', () => { cerrarArea(a); ir('', true); avisar(a.nombre + ' quedó cerrada'); }), puedeEditar() && boton('mas', 'Opciones del área', () => hojaArea(a))), grupos.length > 1 && fila));
  const falta = sinBajar(id);
  if (l.length) { pinta(); vista.append(cuerpo); }
  else if (falta) vista.append(el('div.vacio', {}, el('h2', {}, 'No está en este teléfono'), el('p', {}, `Tiene ${n_docs(falta.n)}. Al descargarla la verás sin señal y se mantendrá al día.`), el('button.btn.pri.todo', {onclick: () => bajarArea(id)}, `Descargar ${peso(falta.bytes)}`)), lineaSinc());
  else vista.append(el('div.vacio', {}, el('h2', {}, 'Esta área está vacía'), el('p', {}, !puedeEditar() ? 'Cuando se publiquen documentos aparecerán aquí.' : a.id === 'comunes' ? 'Sube aquí lo que usan todas las áreas: planes de tránsito, cartilla de evacuación, teléfonos de emergencia.' : 'Lo que cargues desde aquí queda en esta área.'), puedeEditar() && el('button.btn.pri.todo', {onclick: hojaCargar}, 'Cargar aquí')));
}
function vVencidos() { const l = docs.filter(vencido).sort((a, b) => a.vence.localeCompare(b.vence)); vista.append(cabecera('Fecha vencida'), l.length ? el('ul.docs', {}, l.map(d => filaDoc(d, null, true))) : el('p.sec', {}, 'No hay documentos vencidos.')); }
const opArea = sel => [!area(sel) && el('option', {value: '', selected: true}, 'Elige un área'), areas.map(a => el('option', {value: a.id, selected: a.id === sel, disabled: !abierta(a)}, a.nombre + (abierta(a) ? '' : ' (con clave)')))];
const opciones = sel => cats.map(c => el('option', {value: c.id, selected: c.id === sel}, c.nombre));
function vRevisar() {
  const l = docs.filter(d => d.nuevo);
  if (!l.length) return ir('', true);
  const selArea = [], filas = l.map(d => {
    const t = el('input.campo', {value: d.titulo, 'aria-label': 'Título', onchange: () => { d.titulo = t.value.trim() || d.titulo; guardar(d, true); }});
    const s = el('select.campo', {'aria-label': 'Tipo de documento', onchange: () => { d.cat = s.value; guardar(d, true); }}, opciones(d.cat));
    const ar = el('select.campo', {'aria-label': 'Área'}, opArea(d.area)); selArea.push(ar); d._ar = ar;
    const prev = docs.find(o => o.id === d.reemplaza), ck = prev && el('input', {type: 'checkbox'});
    if (ck) d._ck = ck;
    return el('div.rev', {}, mini(d), el('div', {}, t, ar, s, prev && el('label.ck', {}, ck, `Es la versión nueva de «${prev.titulo}»${prev.version ? ' (Rev. ' + prev.version + ')' : ''}. Quitar la anterior.`),
      d.fallo && el('p.chico.mal', {}, 'No se pudo leer por dentro. Queda guardado, pero puede estar dañado o tener clave.'), d.sinTexto && el('p.chico.sec', {}, 'Es un PDF escaneado: se busca solo por título.')));
  });
  const todosA = l.length > 1 && el('select', {onchange: () => { if (todosA.value) for (const x of selArea) x.value = todosA.value; }}, el('option', {value: ''}, 'Elegir uno por uno'), opArea('').slice(1));
  vista.append(cabecera('Revisa el orden'), el('p.sec', {}, 'Así quedaron clasificados. Corrige lo que no calce.'), todosA && el('label.c', {}, 'Poner todos en el área', todosA), ...filas,
    el('button.btn.pri.todo', {style: {'margin-top': '20px'}, onclick: async e => {
      const falta = selArea.filter(x => !x.value); selArea.forEach(x => x.toggleAttribute('data-falta', !x.value));
      if (falta.length) { falta[0].scrollIntoView({block: 'center'}); return avisar(falta.length === 1 ? 'Falta elegir el área de un documento' : `Falta elegir el área de ${falta.length} documentos`); }
      e.currentTarget.disabled = true;
      for (const d of l) {
        const ck = d._ck?.checked, o = ck && docs.find(x => x.id === d.reemplaza), id = d._ar.value; delete d._ck; delete d._ar; delete d.reemplaza; d.nuevo = false;
        if (o) { d.fav = o.fav; d.notas ||= o.notas; d.mina ||= o.mina; d.lugar ||= o.lugar; }
        await mover(d, id);
        if (o) await quitarDoc(o);
      }
      ir('', true); avisar('Listo, quedaron ordenados');
    }}, 'Confirmar orden'));
}
const contexto = () => { const [v, id] = ruta(), a = v === 'a' && area(id); return a && abierta(a) ? a : null; };
function hojaCargar() {
  const a = contexto(); destino = a?.id || '';
  abrirHoja(el('h2', {}, 'Cargar documentos'), el('p.sec', {}, 'PDF, Word, Excel, fotos o un ZIP. También sirve para abrir un respaldo o un envío que te mandaron.'), a && el('p', {}, `Quedarán en ${a.nombre}.`),
    el('div.pila', {}, el('button.btn.pri', {onclick: () => { cerrarHoja(); $('#in-archivos').click(); }}, 'Elegir archivos'), el('button.btn', {onclick: () => { cerrarHoja(); $('#in-foto').click(); }}, 'Tomar foto de un papel')));
}
function hojaDoc(d) {
  if (!puedeEditar()) return abrirHoja(el('h2', {}, d.titulo), el('dl.ficha', {}, [['Área', area(d.area)?.nombre], ['Tipo', cat(d.cat).nombre], ['Revisión', d.version], ['Mina', d.mina], ['Labor o nivel', d.lugar], ['Vence el', fecha(d.vence)], ['Notas', d.notas]].filter(x => x[1]).map(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])),
    el('div.pila', {}, el('button.btn', {onclick: () => { cerrarHoja(); compartirDoc(d); }}, 'Compartir o abrir con otra app'), el('button.btn', {onclick: cerrarHoja}, 'Cerrar')));
  const c = {}, campo = (k, nombre, at = {}) => el('label.c', {}, nombre, c[k] = el('input', {type: 'text', value: d[k] || '', autocomplete: 'off', ...at}));
  const usados = [...new Set(['Mina Santos', 'Candelaria Norte', 'Candelaria Sur', ...docs.map(x => x.mina).filter(Boolean)])];
  c.cat = el('select', {}, opciones(d.cat)); const ar = el('select', {}, opArea(d.area)); c.notas = el('textarea', {rows: 3}); c.notas.value = d.notas || '';
  abrirHoja(el('h2', {}, 'Datos del documento'), campo('titulo', 'Título'), el('label.c', {}, 'Área', ar), el('label.c', {}, 'Tipo de documento', c.cat),
    el('div.dos', {}, campo('mina', 'Mina', {list: 'minas'}), campo('lugar', 'Labor o nivel'), campo('version', 'Revisión'), campo('vence', 'Vence el', {type: 'date'})), el('datalist', {id: 'minas'}, usados.map(m => el('option', {value: m}))),
    el('label.c', {}, 'Notas', c.notas), el('p.chico.sec', {style: {'margin-top': '12px'}}, `${d.archivo}, ${peso(d.tam)}. Cargado el ${new Date(d.creado).toLocaleDateString('es-CL')}.`),
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { for (const k in c) d[k] = c[k].value.trim(); d.titulo ||= titulo(d.archivo); delete d._n; await mover(d, ar.value); cerrarHoja(); pintar(); avisar('Datos guardados'); }}, 'Guardar datos'),
      el('button.btn', {onclick: () => { cerrarHoja(); compartirDoc(d); }}, 'Compartir o abrir con otra app'), el('button.btn', {onclick: () => { cerrarHoja(); const i = $('#in-reemplazo'); i.dataset.id = d.id; i.click(); }}, 'Reemplazar por versión nueva'), el('button.btn.mal', {onclick: () => eliminar(d)}, 'Eliminar')));
}
let destino = ''; // área desde la que se cargó
let pendiente = null; // borrado con opción de deshacer
async function eliminar(d) {
  await pendiente?.(); cerrarHoja(); docs = docs.filter(x => x !== d);
  let hecho = false; pendiente = async () => { if (hecho) return; hecho = true; pendiente = null; await quitarDoc(d); estadoSinc(); };
  const t = setTimeout(() => pendiente?.(), 7000); volver();
  avisar('Documento eliminado', 'Deshacer', () => { clearTimeout(t); hecho = true; pendiente = null; docs.push(d); pintar(); }, 6500);
}
document.addEventListener('visibilitychange', () => document.hidden && pendiente?.());
async function reemplazar(id, f) {
  const d = docs.find(x => x.id === id); if (!d || !f) return;
  avisar('Leyendo la versión nueva…', null, null, 0);
  try {
    const {hash, crc, blob} = await preparar(f, f.name), t = tipo(f.name, blob.type); let x = {paginas: [], tam: null, mini: null}, fallo = false;
    try { x = await extraer(blob, t); } catch { fallo = true; }
    const texto = x.paginas.join('\n'), tx = {id, paginas: x.paginas, medidas: x.tam}, y = {...d, titulo: d.titulo === titulo(d.archivo) ? titulo(f.name) : d.titulo, archivo: f.name, tipo: t, tam: blob.size, hash, crc, mini: x.mini, version: deducir(titulo(f.name), texto).version || '', vence: '', creado: Date.now(), mod: Date.now(), pend: !!CON, paginas: t === 'pdf' ? x.tam?.length || 0 : 0, sinTexto: t === 'pdf' && !fallo && texto.trim().length < 20, fallo};
    delete y._n; await escribir(await ops(y, blob, tx));
    delete d._n; Object.assign(d, y); textos.set(id, tx); pintar(); avisar('Versión reemplazada. Revisa los datos.', 'Ver datos', () => hojaDoc(d), 6000);
  } catch { avisar('No se pudo reemplazar. Se mantiene la versión anterior.'); }
}

/* ---------- ajustes ---------- */
let instalar = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (ruta()[0] === 'ajustes') pintar(); });
const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function vAjustes() {
  const estado = el('p', {}, 'Revisando…'), uso = el('p.sec', {}, n_docs(docs.length));
  listaSinSenal().then(ok => { estado.textContent = ok ? 'Lista para usar sin señal.' : 'Todavía no está completa para usarse sin señal. Ábrela una vez con internet.'; estado.className = ok ? '' : 'mal'; });
  navigator.storage?.estimate?.().then(async e => { const p = await navigator.storage.persisted?.(); uso.textContent = `${n_docs(docs.length)}, ${peso(docs.reduce((a, d) => a + d.tam, 0))} usados y ${peso(Math.max(0, e.quota - e.usage))} disponibles.` + (p === false && docs.length ? ' El teléfono podría borrar los datos si queda sin espacio: mantén un respaldo.' : ''); });
  const dias = aj.respaldo ? Math.floor((Date.now() - aj.respaldo) / 864e5) : -1;
  vista.append(...[el('h1', {}, 'Ajustes'), CON && seccionCuenta(),
    el('h2', {}, 'En este teléfono'), estado, uso,
    !instalada && (instalar ? el('button.btn.pri.todo', {onclick: async () => { instalar.prompt(); await instalar.userChoice; instalar = null; pintar(); }}, 'Instalar en el teléfono') : el('p.sec', {}, esIOS ? 'Para instalarla: en Safari toca Compartir y luego «Agregar a inicio». Carga los documentos desde la app ya instalada.' : 'Para instalarla: en el menú de Chrome toca «Instalar app» o «Agregar a pantalla principal».')),
    puedeEditar() && [el('h2', {}, 'Respaldo'), el('p' + (docs.length && (dias < 0 || dias > 30) ? '.mal' : '.sec'), {}, dias < 0 ? 'Aún no has guardado un respaldo. Si se pierde el teléfono, se pierden los documentos.' : dias === 0 ? 'Último respaldo: hoy.' : `Último respaldo: hace ${dias} día${dias > 1 ? 's' : ''}.`),
    el('div.pila', {}, el('button.btn.pri', {onclick: () => empaquetar()}, 'Crear respaldo'), el('button.btn', {onclick: () => { destino = ''; $('#in-archivos').click(); }}, 'Abrir un respaldo o envío')),
    !CON && [el('h2', {}, 'Compartir áreas'), el('p.sec', {}, 'Crea un archivo solo con las áreas que elijas. Si después mandas otro, se actualiza lo que cambió y se retira lo que eliminaste.'), el('button.btn.todo', {onclick: () => hojaEnviar([])}, 'Enviar áreas a otra persona')],
    el('h2', {}, 'Áreas'), listaOrden('areas', areas, a => abierta(a) ? hojaArea(a) : ir('a/' + a.id)), el('button.btn.todo', {style: {'margin-top': '14px'}, onclick: () => hojaArea(null)}, 'Agregar área'),
    el('h2', {}, 'Tipos de documento'), el('p.sec', {}, 'Sus palabras clave deciden cómo se clasifica cada documento al cargarlo.'), listaOrden('cats', cats, hojaCat), el('button.btn.todo', {style: {'margin-top': '14px'}, onclick: () => hojaCat(null)}, 'Agregar tipo')],
    el('h2', {}, 'Pantalla'), el('div.fila', {}, [['auto', 'Según el teléfono'], ['claro', 'Clara'], ['oscuro', 'Oscura']].map(([k, n]) => el('button.chip', {'aria-pressed': String(aj.tema === k), onclick: async () => { await ajustar('tema', k); ponerTema(); const y = scrollY; pintar(); scrollTo(0, y); }}, n)))].flat(9).filter(Boolean));
}
const quieto = () => { const y = scrollY; pintar(); scrollTo(0, y); };
const listaOrden = (st, l, abrir) => el('ul.lista', {}, l.map((c, i) => el('li', {}, st === 'areas' && el('span.punto', {style: tono(c)}), el('button.t', {onclick: () => abrir(c)}, c.nombre), (c.clave || c.restringida) && el('span.sec', {role: 'img', 'aria-label': 'Acceso restringido', style: {display: 'flex'}}, ico('candado')),
  i > 0 && boton('sube', 'Subir ' + c.nombre, async () => { [l[i - 1], l[i]] = [l[i], l[i - 1]]; l.forEach((x, j) => { if (x.orden !== j) { x.orden = j; if (CON) x.pend = true; } }); await escribir(l.map(x => [st, x])); quieto(); }))));
function hojaCat(c) {
  const nueva = !c; c ||= {id: 'c' + uid(), nombre: '', claves: '', area: '', orden: cats.length};
  const n = el('input', {type: 'text', value: c.nombre, autocomplete: 'off'}), k = el('textarea', {rows: 3}); k.value = c.claves;
  const ar = el('select', {}, el('option', {value: ''}, 'Ninguna'), areas.map(a => el('option', {value: a.id, selected: a.id === c.area}, a.nombre)));
  const suyos = docs.filter(d => d.cat === c.id);
  abrirHoja(el('h2', {}, nueva ? 'Tipo de documento nuevo' : 'Editar tipo de documento'), el('label.c', {}, 'Nombre', n), c.id !== 'otros' && [el('label.c', {}, 'Palabras clave, separadas por coma', k), el('label.c', {}, 'Área sugerida al cargar', ar)],
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { if (!n.value.trim()) return n.focus(); Object.assign(c, {nombre: n.value.trim(), claves: k.value, area: ar.value, pend: !!CON}); if (nueva) cats.push(c); await escribir([['cats', c]]); cerrarHoja(); quieto(); }}, 'Guardar tipo'),
      !nueva && c.id !== 'otros' && el('button.btn.mal', {onclick: async () => { for (const d of suyos) { d.cat = 'otros'; await guardar(d, true); } cats = cats.filter(x => x !== c); await escribir([['cats', null, c.id]]); if (c.srv) await ajustar('borradosT', [...(aj.borradosT || []), c.id]); cerrarHoja(); quieto(); }}, suyos.length ? `Eliminar y pasar ${n_docs(suyos.length)} a Sin clasificar` : 'Eliminar tipo')));
}
function hojaArea(a) {
  const nueva = !a; a ||= {id: 'a' + uid(), nombre: '', color: COLORES[11], clave: null, orden: areas.length}; let color = a.color;
  const n = el('input', {type: 'text', value: a.nombre, autocomplete: 'off'}), suyos = docs.filter(d => d.area === a.id);
  const solo = CON && esJef() && a.id !== 'comunes' && el('input', {type: 'checkbox', checked: !!a.restringida});
  const cs = el('div.colores', {role: 'group', 'aria-label': 'Color'}, COLORES.map((x, i) => el('button', {type: 'button', style: {'--c': visto(x)}, 'aria-label': 'Color ' + (i + 1), 'aria-pressed': String(x === color), onclick: e => { color = x; for (const b of cs.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); }})));
  abrirHoja(el('h2', {}, nueva ? 'Área nueva' : 'Editar área'), el('label.c', {}, 'Nombre', n), el('label.c', {}, 'Color'), cs, solo && el('label.op', {}, solo, el('span', {}, 'Solo jefatura', el('span.sec', {}, 'La ven solo las personas con permiso de jefatura'))),
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { if (!n.value.trim()) return n.focus(); Object.assign(a, {nombre: n.value.trim(), color, pend: !!CON, ...(solo && {restringida: solo.checked})}); if (nueva) areas.push(a); await escribir([['areas', a]]); cerrarHoja(); quieto(); avisar(nueva ? 'Área creada' : 'Área guardada', nueva && !CON && 'Ponerle clave', () => hojaClave(a), 6000); }}, 'Guardar área'),
      !nueva && [!(CON && !a.clave) && a.id !== 'comunes' && (a.clave ? [el('button.btn', {onclick: () => hojaClave(a)}, 'Cambiar clave'), el('button.btn', {onclick: () => hojaQuitar(a)}, 'Quitar clave')] : el('button.btn', {onclick: () => hojaClave(a)}, 'Poner clave de acceso')),
        !CON && el('button.btn', {onclick: () => hojaEnviar([a.id])}, 'Enviar a otra persona'), a.id !== 'comunes' && el('button.btn.mal', {onclick: () => hojaBorrarArea(a, suyos)}, 'Eliminar área')]));
}
function trabajando(t) { hoja.dataset.fija = 1; abrirHoja(el('h2', {}, t), el('p.sec', {}, 'No cierres la app.'), el('progress', {})); ocupado = true; }
function listo(t) { ocupado = false; delete hoja.dataset.fija; cerrarHoja(); quieto(); avisar(t); }
function hojaClave(a) {
  const cambia = !!a.clave, v = cambia && el('input', {type: 'password', autocomplete: 'off'}), x = el('input', {type: 'password', autocomplete: 'new-password'}), y = el('input', {type: 'password', autocomplete: 'new-password'}), m = el('p.mal', {role: 'alert'});
  abrirHoja(el('h2', {}, (cambia ? 'Cambiar clave de ' : 'Clave para ') + a.nombre), el('p.sec', {}, 'Dásela solo a quienes deban entrar. Si se olvida, nadie puede recuperar esos documentos.'),
    el('form', {onsubmit: async e => { e.preventDefault();
      if (x.value.length < 8) { m.textContent = 'Usa al menos 8 caracteres.'; return x.focus(); }
      if (x.value !== y.value) { m.textContent = 'Las dos claves no coinciden.'; return y.focus(); }
      let ma; if (cambia) try { ma = await maestra(a, v.value); } catch { m.textContent = 'La clave actual no es correcta.'; return v.focus(); }
      const nueva = x.value; trabajando('Protegiendo ' + a.nombre);
      try { if (cambia) { a.clave = await envolver(nueva, ma, a.clave.kid); await escribir([['areas', a]]); } else await ponerClave(a, nueva); listo(cambia ? 'Clave cambiada' : `${a.nombre} ahora se abre con clave`); } catch (e) { console.error(e); listo('No se pudo completar. Vuelve a abrir el área con su clave.'); } }},
      cambia && el('label.c', {}, 'Clave actual', v), el('label.c', {}, 'Clave nueva', x), el('label.c', {}, 'Repite la clave', y), m, el('div.pila', {}, el('button.btn.pri', {type: 'submit'}, 'Guardar clave'), el('button.btn', {type: 'button', onclick: cerrarHoja}, 'Cancelar'))));
}
function hojaQuitar(a) { abrirHoja(el('h2', {}, 'Quitar la clave de ' + a.nombre), el('p', {}, 'Cualquiera que use este teléfono podrá abrir sus documentos.'), el('div.pila', {}, el('button.btn.mal', {onclick: async () => { trabajando('Quitando la clave'); try { await quitarClave(a); listo('Clave quitada'); } catch (e) { console.error(e); listo('No se pudo quitar la clave'); } }}, 'Quitar clave'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar'))); }
function hojaBorrarArea(a, suyos) {
  const s = el('select', {}, areas.filter(x => x !== a && abierta(x)).map(x => el('option', {value: x.id}, 'Pasarlos a ' + x.nombre)), el('option', {value: 'borrar'}, 'Eliminarlos también'));
  abrirHoja(el('h2', {}, 'Eliminar ' + a.nombre), suyos.length ? el('label.c', {}, `Tiene ${n_docs(suyos.length)}. ¿Qué hacemos con ellos?`, s) : el('p.sec', {}, 'No tiene documentos.'),
    el('div.pila', {}, el('button.btn.mal', {onclick: async () => {
      const v = s.value; trabajando('Eliminando ' + a.nombre);
      try { for (const d of suyos) if (v === 'borrar') await quitarDoc(d); else await mover(d, v);
        areas = areas.filter(x => x !== a); llaves.delete(a.id); const cc = cats.filter(c => c.area === a.id); cc.forEach(c => { c.area = ''; c.pend = !!CON; }); if (a.srv) await ajustar('borradosA', [...(aj.borradosA || []), a.id]); await escribir([['areas', null, a.id], ...cc.map(c => ['cats', c])]); if (ruta()[0] === 'a') history.replaceState(history.state, '', '#'); listo('Área eliminada'); } catch (e) { console.error(e); listo('No se pudo eliminar el área'); }
    }}, 'Eliminar área'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function hojaEnviar(sel) {
  const n = {}; for (const d of await todos('docs')) n[d.area] = (n[d.area] || 0) + 1;
  const l = areas.filter(a => n[a.id]), ck = l.map(a => el('input', {type: 'checkbox', checked: sel.includes(a.id), value: a.id})), m = el('p.mal', {role: 'alert'});
  if (!l.length) return avisar('Aún no hay documentos para enviar');
  abrirHoja(el('h2', {}, 'Enviar áreas'), el('p.sec', {}, 'Elige qué áreas recibe esa persona.'), l.map((a, i) => el('label.op', {}, ck[i], el('span', {}, a.nombre, el('span.sec', {}, a.clave ? 'Va cifrada, se abre con la clave' : n_docs(n[a.id]))))), m,
    el('div.pila', {}, el('button.btn.pri', {onclick: () => { const ids = ck.filter(c => c.checked).map(c => c.value); if (!ids.length) { m.textContent = 'Elige al menos un área.'; return; } empaquetar(ids); }}, 'Crear envío'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}

/* ---------- visor ---------- */
let cerrarVisor = null, pantalla = null;
class Hojas { // páginas con zoom de dos dedos y dibujo solo de lo visible
  constructor(rollo, medidas, dibujar, alCambiar) {
    Object.assign(this, {rollo, medidas, dibujar, alCambiar, z: 1, vivas: new Map(), pag: 1});
    this.caja = el('div.hojas', {}); this.nodos = medidas.map(() => el('div.hj', {})); this.caja.append(...this.nodos); rollo.append(this.caja);
    this.obs = new IntersectionObserver(es => { for (const e of es) { const i = this.nodos.indexOf(e.target); e.isIntersecting ? this.pinta(i) : this.suelta(i); } }, {root: rollo, rootMargin: '60% 0px'});
    this.medir(); this.nodos.forEach(n => this.obs.observe(n));
    rollo.addEventListener('scroll', () => this.actual(), {passive: true}); this.gestos();
    this.ro = new ResizeObserver(() => { if (Math.abs(rollo.clientWidth - this.an) > 1) { const p = this.pag; this.medir(); this.redibuja(); this.a(p); } }); this.ro.observe(rollo);
  }
  medir() { this.an = this.rollo.clientWidth; const b = Math.min(this.an, 1100) * this.z; this.caja.style.width = b + 'px'; this.medidas.forEach(([w, h], i) => { const s = this.nodos[i].style; s.width = b + 'px'; s.height = b * h / w + 'px'; }); }
  async pinta(i, otra) {
    if (this.vivas.has(i) && !otra) return; this.vivas.get(i)?.cancelar?.(); const v = {}; this.vivas.set(i, v);
    try { const n = await this.dibujar(i, this.nodos[i].clientWidth, v); if (this.vivas.get(i) === v && n) this.nodos[i].replaceChildren(...n); } catch (e) { if (e?.name !== 'RenderingCancelledException') console.warn(e); }
  }
  suelta(i) { const v = this.vivas.get(i); if (!v) return; v.cancelar?.(); this.vivas.delete(i); for (const c of this.nodos[i].querySelectorAll('canvas')) c.width = c.height = 0; this.nodos[i].replaceChildren(); }
  redibuja() { clearTimeout(this.t); this.t = setTimeout(() => { for (const i of [...this.vivas.keys()]) this.pinta(i, true); }, 120); }
  zoom(z, cx = this.rollo.clientWidth / 2, cy = this.rollo.clientHeight / 2) {
    z = Math.min(6, Math.max(1, z)); const r = this.rollo, k = z / this.z; if (k === 1) return;
    const g = 8, i = Math.max(0, this.nodos.findLastIndex(n => n.offsetTop <= r.scrollTop + cy)), n = this.nodos[i], fy = (r.scrollTop + cy - n.offsetTop) / n.offsetHeight, fx = (r.scrollLeft + cx - this.caja.offsetLeft) / this.caja.offsetWidth;
    this.z = z; this.medir(); r.scrollTop = n.offsetTop + fy * n.offsetHeight - cy; r.scrollLeft = this.caja.offsetLeft + fx * this.caja.offsetWidth - cx; this.redibuja();
  }
  a(p) { const n = this.nodos[Math.min(Math.max(p, 1), this.nodos.length) - 1]; this.rollo.scrollTop = n.offsetTop - 8; this.actual(); }
  actual() { const m = this.rollo.scrollTop + this.rollo.clientHeight * .4, p = Math.max(0, this.nodos.findLastIndex(n => n.offsetTop <= m)) + 1; if (p !== this.pag) { this.pag = p; this.alCambiar(p); } }
  gestos() {
    const r = this.rollo; let g = null, toque = 0, tx, ty;
    const d = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    r.addEventListener('touchstart', e => { if (e.touches.length === 2) { const b = r.getBoundingClientRect(); g = {d: d(e), k: 1, dx: 0, dy: 0, sl: r.scrollLeft, st: r.scrollTop, x: (e.touches[0].clientX + e.touches[1].clientX) / 2 - b.left, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 - b.top}; this.caja.style.transformOrigin = `${r.scrollLeft + g.x - this.caja.offsetLeft}px ${r.scrollTop + g.y - this.caja.offsetTop}px`; } }, {passive: true});
    r.addEventListener('touchmove', e => { if (g && e.touches.length === 2) { e.preventDefault(); g.k = Math.min(6 / this.z, Math.max(1 / this.z, d(e) / g.d)); const b = r.getBoundingClientRect(); g.dx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - b.left - g.x; g.dy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - b.top - g.y; r.scrollLeft = g.sl; r.scrollTop = g.st; this.caja.style.transform = `translate(${g.dx}px,${g.dy}px) scale(${g.k})`; } }, {passive: false});
    const fin = e => {
      if (g && e.touches.length < 2) { const x = g; g = null; toque = 0; this.caja.style.transform = ''; r.scrollLeft = x.sl; r.scrollTop = x.st; this.zoom(this.z * x.k, x.x, x.y); r.scrollLeft -= x.dx; r.scrollTop -= x.dy; return; }
      if (e.type === 'touchend' && e.changedTouches.length === 1 && !e.touches.length) { const t = e.changedTouches[0], b = r.getBoundingClientRect(); if (Date.now() - toque < 300 && Math.hypot(t.clientX - tx, t.clientY - ty) < 30) { this.zoom(this.z > 1.2 ? 1 : 2.4, t.clientX - b.left, t.clientY - b.top); toque = 0; } else { toque = Date.now(); tx = t.clientX; ty = t.clientY; } }
    };
    r.addEventListener('touchend', fin, {passive: true}); r.addEventListener('touchcancel', fin, {passive: true});
    r.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); const b = r.getBoundingClientRect(); this.zoom(this.z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX - b.left, e.clientY - b.top); } }, {passive: false});
  }
  fin() { this.obs.disconnect(); this.ro.disconnect(); clearTimeout(this.t); for (const i of [...this.vivas.keys()]) this.suelta(i); }
}
async function vDoc(id, pag) {
  const d = docs.find(x => x.id === id); if (!d) return ir('', true);
  const limpiar = []; let vivo = true; cerrarVisor = () => { vivo = false; limpiar.forEach(f => f()); pantalla?.release?.().catch(() => {}); pantalla = null; };
  document.body.classList.add('visor');
  const sup = el('div.vb.sup', {}), cuerpo = el('div.rollo', {tabindex: 0}), inf = el('div.vb.inf', {}), v = el('div', {id: 'visor'}, sup, cuerpo, inf);
  const fav = el('button.ico.fav', {'aria-label': 'Dejar a mano', 'aria-pressed': String(d.fav), onclick: async () => { d.fav = !d.fav; fav.setAttribute('aria-pressed', String(d.fav)); await guardar(d); avisar(d.fav ? 'Quedó a mano en el inicio' : 'Ya no está a mano'); }}, ico('estrella'));
  const normal = () => sup.replaceChildren(boton('atras', 'Volver', volver), el('h1', {}, d.titulo), fav, boton('mas', 'Datos y opciones', () => hojaDoc(d)));
  normal(); inf.hidden = true; vista.append(v);
  d.visto = Date.now(); guardar(d);
  navigator.wakeLock?.request('screen').then(l => vivo ? pantalla = l : l.release()).catch(() => {});
  const blob = await leerArchivo(d); if (!vivo) return;
  const sinVista = m => { const x = el('div.texto', {}, el('h2', {style: {'margin-top': 0}}, m), el('p', {}, `Está guardado en el teléfono (${peso(d.tam)}). Ábrelo con la app que uses para este tipo de archivo.`), el('button.btn.pri.todo', {onclick: () => compartirDoc(d)}, 'Abrir con otra app')); cuerpo.replaceWith(x); inf.hidden = true; };
  try {
    if (d.tipo === 'pdf') {
      const [p, pdf] = [await pdfjs(), await abrirPdf(blob)]; if (!vivo) return pdf.loadingTask.destroy(); limpiar.push(() => pdf.loadingTask.destroy());
      const tx = textos.get(id); let medidas = tx?.medidas;
      if (medidas?.length !== pdf.numPages) { medidas = []; for (let i = 1; i <= pdf.numPages; i++) { const w = (await pdf.getPage(i)).getViewport({scale: 1}); medidas.push([w.width, w.height]); } if (!vivo) return; }
      let w = norm(q).split(/\s+/).filter(x => x.length > 1);
      const h = new Hojas(cuerpo, medidas, async (i, ancho, t) => {
        const pg = await pdf.getPage(i + 1); if (h.vivas.get(i) !== t) return;
        const b = pg.getViewport({scale: 1}); let e = ancho / b.width * Math.min(devicePixelRatio || 1, 2.5); e = Math.min(e, Math.sqrt(14e6 / (b.width * b.height)), 4096 / Math.max(b.width, b.height) * 1.5);
        const vp = pg.getViewport({scale: e}), c = el('canvas', {}); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        const r = pg.render({canvasContext: c.getContext('2d'), viewport: vp}); t.cancelar = () => r.cancel(); await r.promise;
        const marcas = [];
        if (w.length) for (const it of (await pg.getTextContent()).items) {
          const s = norm(it.str); if (!s.trim()) continue; const m = p.Util.transform(b.transform, it.transform), al = Math.hypot(m[2], m[3]); if (Math.abs(m[1]) > .01 * al) continue;
          for (const x of w) for (let k = s.indexOf(x); k >= 0; k = s.indexOf(x, k + x.length)) marcas.push(el('i', {style: {left: (m[4] + it.width * k / s.length) / b.width * 100 + '%', top: (m[5] - al * .95) / b.height * 100 + '%', width: it.width * x.length / s.length / b.width * 100 + '%', height: al * 1.2 / b.height * 100 + '%'}}));
        }
        return [c, ...marcas];
      }, () => np.textContent = `${h.pag} de ${pdf.numPages}`);
      limpiar.push(() => h.fin());
      const np = el('button.pag', {'aria-label': 'Ir a una página', onclick: () => { const i = el('input', {type: 'number', inputmode: 'numeric', min: 1, max: pdf.numPages, value: h.pag}); const va = () => { cerrarHoja(); h.a(+i.value || 1); }; i.addEventListener('keydown', e => e.key === 'Enter' && va()); abrirHoja(el('h2', {}, 'Ir a la página'), el('label.c', {}, `De 1 a ${pdf.numPages}`, i), el('div.pila', {}, el('button.btn.pri', {onclick: va}, 'Ir'))); i.select(); }}, `1 de ${pdf.numPages}`);
      const pn = (tx?.paginas || []).map(norm);
      const abrirBusca = () => {
        const cuenta = el('span.chico', {style: {'white-space': 'nowrap'}}), i = el('input', {type: 'search', 'aria-label': 'Buscar en este documento', placeholder: 'Buscar en este documento', enterkeyhint: 'search', value: w.join(' ')}); let ps = [], k = 0;
        const calc = () => { w = norm(i.value).split(/\s+/).filter(x => x.length > 1); ps = w.length ? pn.map((s, j) => w.every(x => s.includes(x)) ? j + 1 : 0).filter(Boolean) : []; k = Math.max(0, ps.findIndex(x => x >= h.pag)); cuenta.textContent = !w.length ? '' : ps.length ? `${k + 1}/${ps.length} pág.` : 'Sin resultados'; h.redibuja(); };
        const mueve = s => { if (!ps.length) return; k = (k + s + ps.length) % ps.length; cuenta.textContent = `${k + 1}/${ps.length} pág.`; h.a(ps[k]); };
        i.addEventListener('input', calc); i.addEventListener('keydown', e => { if (e.key === 'Enter') { i.blur(); mueve(0); } });
        sup.replaceChildren(boton('atras', 'Cerrar búsqueda', () => { w = []; h.redibuja(); normal(); }), i, cuenta, boton('sube', 'Anterior', () => mueve(-1)), boton('baja', 'Siguiente', () => mueve(1))); calc(); i.focus();
      };
      inf.replaceChildren(boton('lupa', 'Buscar en este documento', () => d.sinTexto ? avisar('Es un PDF escaneado: no tiene texto para buscar') : abrirBusca()), np, el('div.fila', {style: {gap: 0}}, boton('menos', 'Alejar', () => h.zoom(h.z / 1.5)), boton('suma', 'Acercar', () => h.zoom(h.z * 1.5)))); inf.hidden = false;
      requestAnimationFrame(() => { h.medir(); if (pag > 1) h.a(pag); });
    } else if (d.tipo === 'img') {
      const u = URL.createObjectURL(blob); limpiar.push(() => URL.revokeObjectURL(u)); const im = el('img', {src: u, alt: d.titulo}); await im.decode(); if (!vivo) return;
      const h = new Hojas(cuerpo, [[im.naturalWidth, im.naturalHeight]], async () => [im], () => {}); limpiar.push(() => h.fin());
      inf.replaceChildren(el('span'), el('div.fila', {style: {gap: 0}}, boton('menos', 'Alejar', () => h.zoom(h.z / 1.5)), boton('suma', 'Acercar', () => h.zoom(h.z * 1.5)))); inf.hidden = false;
    } else if (d.tipo === 'docx') {
      await cargarScript('jszip.min.js'); await cargarScript('docx-preview.min.js'); const x = el('div.texto', {}); cuerpo.replaceWith(x);
      await docx.renderAsync(blob, x, null, {ignoreWidth: true, ignoreHeight: true, breakPages: false, renderAltChunks: false, experimental: false}); if (!x.innerText.trim() && !x.querySelector('img')) { x.replaceWith(cuerpo); throw new Error('vacío'); }
    } else if (d.tipo === 'xlsx') {
      const hs = await leerXlsx(blob); if (!vivo) return; const x = el('div.xl', {}), tabs = el('div.hojasxl', {});
      const ver = k => {
        const h = hs[k], tapa = new Set(), span = new Map(); for (const [[a, b], [c, e] = [a, b]] of h.unidas) { span.set(a + ',' + b, [c - a + 1, e - b + 1]); for (let i = a; i <= c && i < h.filas; i++) for (let j = b; j <= e; j++) if (i !== a || j !== b) tapa.add(i + ',' + j); }
        const an = i => h.anchos[i] === 0 ? 0 : Math.max(34, Math.round((h.anchos[i] ?? 10) * 7.6)), tot = Array.from({length: h.cols}, (_, i) => an(i));
        const t = el('table', {style: {width: tot.reduce((a, b) => a + b, 0) + 'px'}}, el('colgroup', {}, tot.map(w => el('col', {style: {width: w + 'px'}}))));
        for (let i = 0; i < h.filas; i++) { const tr = el('tr', {}); for (let j = 0; j < h.cols; j++) { const id = i + ',' + j; if (tapa.has(id)) continue; const c = h.celdas.get(id), s = span.get(id), lum = c?.f ? parseInt(c.f.slice(1, 3), 16) * .3 + parseInt(c.f.slice(3, 5), 16) * .59 + parseInt(c.f.slice(5, 7), 16) * .11 : 255; tr.append(el('td', {rowSpan: s?.[0] || 1, colSpan: Math.min(s?.[1] || 1, h.cols - j), style: {...(c?.b && {'font-weight': 600}), ...(c?.f && {background: c.f}), ...(lum < 130 && {color: '#fff'})}}, c?.v || '')); } t.append(tr); }
        x.replaceChildren(...(h.filas ? [t] : [el('p', {style: {padding: '16px'}}, 'Esta hoja está vacía.')]), h.cortada ? el('p', {style: {padding: '12px'}}, 'La hoja es muy grande: se muestra solo una parte.') : ''); x.scrollTo(0, 0); [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
      };
      tabs.append(...hs.map((h, k) => el('button.chip', {onclick: () => ver(k)}, h.nombre))); cuerpo.replaceWith(x); if (hs.length > 1) x.after(tabs); ver(0);
    } else if (d.tipo === 'txt') cuerpo.replaceWith(el('div.texto', {}, el('pre', {}, await leerTexto(blob))));
    else sinVista(`No hay vista previa para ${sello(d)}`);
  } catch (e) { console.warn(e); if (vivo) { const t = v.querySelector('.texto,.xl'); if (t) t.replaceWith(cuerpo); sinVista('No se pudo mostrar este documento'); } }
}

/* ---------- conexión con Supabase: cuentas, descarga y publicación ---------- */
const CON = (() => { const c = window.CONEXION || {}, url = (c.url || '').trim().replace(/\/+$/, ''), clave = (c.clave || '').trim(); return url && clave ? {url, clave} : null; })();
const claveSecreta = CON && (/^sb_secret_/.test(CON.clave) || (() => { try { return JSON.parse(atob(CON.clave.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch { return false; } })());
let ses = CON ? await leer('ajustes', 'sesion') || null : null, ultimoIntento = 0, renovando = null;
for (const k of ['borrados', 'borradosA', 'borradosT', 'sincronizado', 'sigo', 'nube']) aj[k] = await leer('ajustes', k);
const sinc = {va: false, texto: '', hecho: 0, total: 0, espera: null, error: ''};
const puedeEditar = () => !CON || !!(ses?.perfil?.activo && ses.perfil.editor), esJef = () => !!ses?.perfil?.jefatura, esAdmin = () => !!(ses?.perfil?.activo && ses.perfil.admin);
const guardarSes = () => escribir([['ajustes', ses, 'sesion']]);
class ErrApi extends Error { constructor(m, estado) { super(m); this.estado = estado; } }
const sinRed = e => e instanceof TypeError;
async function auth(ruta, cuerpo, metodo = 'POST', token) {
  const r = await fetch(CON.url + '/auth/v1/' + ruta, {method: metodo, headers: {apikey: CON.clave, 'Content-Type': 'application/json', ...(token && {Authorization: 'Bearer ' + token})}, body: cuerpo && JSON.stringify(cuerpo)});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new ErrApi(j.msg || j.error_description || j.message || 'Error ' + r.status, r.status), {codigo: j.error_code || j.error}); return j;
}
const tomar = j => ({acceso: j.access_token, renovar: j.refresh_token, vence: Date.now() + (j.expires_in || 3600) * 1000});
function renovar() {
  return renovando ??= (async () => {
    try { const j = await auth('token?grant_type=refresh_token', {refresh_token: ses.renovar}); Object.assign(ses, tomar(j)); delete ses.muerta; await guardarSes(); }
    catch (e) { if (e instanceof ErrApi && [400, 401, 403].includes(e.estado)) { ses.muerta ||= Date.now(); await guardarSes(); } throw e; }
    finally { renovando = null; }
  })();
}
async function pedir(ruta, o = {}) {
  if (ses.vence - Date.now() < 6e4) await renovar();
  const ir = () => fetch(CON.url + ruta, {method: o.metodo || 'GET', cache: 'no-store', headers: {apikey: CON.clave, Authorization: 'Bearer ' + ses.acceso, ...(o.json !== undefined && {'Content-Type': 'application/json'}), ...o.cab}, body: o.json !== undefined ? JSON.stringify(o.json) : o.cuerpo});
  let r = await ir(); if (r.status === 401) { await renovar(); r = await ir(); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new ErrApi(j.message || j.error || 'Error ' + r.status, r.status); }
  if (o.blob) return r.blob(); const t = await r.text(); return t ? JSON.parse(t) : null;
}
async function todasLasFilas(tabla, orden) { const out = []; for (let i = 0; ; i += 500) { const f = await pedir(`/rest/v1/${tabla}?select=*&order=${orden}&limit=500&offset=${i}`); out.push(...f); if (f.length < 500) return out; } }
const enSerie = u => u.split('/').map(encodeURIComponent).join('/');

async function quitarDoc(d) { // borra del teléfono y, si estaba publicado, lo deja anotado para retirarlo al publicar
  docs = docs.filter(x => x !== d); textos.delete(d.id); await escribir(['docs', 'archivos', 'textos'].map(s => [s, null, d.id]));
  if (CON && d.srvMod) await ajustar('borrados', [...(aj.borrados || []), {id: d.id, titulo: d.titulo, rutas: [d.srvArch?.archivo, d.srvArch?.indice].filter(Boolean)}]);
}
async function borrarDelTelefono(todo) { // documentos que vinieron de la nube
  for (const c of await todos('docs')) if (todo || c.srvMod) await escribir(['docs', 'archivos', 'textos'].map(s => [s, null, c.id]));
  docs = todo ? [] : docs.filter(d => !d.srvMod); const ids = new Set(docs.map(d => d.id)); for (const k of textos.keys()) if (!ids.has(k)) textos.delete(k);
}
const META = {titulo: '', archivo: '', cat: 'otros', version: '', mina: '', lugar: '', vence: '', notas: '', paginas: 0, sinTexto: false, fallo: false, crc: 0, creado: 0};
const leerMeta = m => Object.fromEntries(Object.entries(META).map(([k, v]) => [k, typeof m?.[k] === typeof v ? m[k] : v]));
const datosDe = f => { const m = leerMeta(f.meta); return {...m, titulo: m.titulo || titulo(m.archivo), tipo: tipo(m.archivo), area: f.area, hash: f.hash, tam: +f.tam || 0, srvMod: f.mod, srvArch: {archivo: f.archivo, indice: f.indice, hash: f.hash, area: f.area}, mod: Date.parse(f.mod) || 0, pend: false, nuevo: false}; };

async function sincronizar(manual) {
  if (sinc.va) { if (manual) sinc.manual = true; return; }
  if (!CON || claveSecreta || !ses || !ses.perfil || ocupado) return;
  if (!navigator.onLine) { if (manual) avisar('Sin internet. Ves lo último que descargaste.'); return; }
  ultimoIntento = Date.now(); Object.assign(sinc, {va: true, manual: !!manual, texto: 'Buscando cambios', hecho: 0, total: 0, error: '', espera: null}); estadoSinc();
  let cambios = 0, repintar = false;
  try {
    const [pf] = await pedir('/rest/v1/perfiles?select=*&id=eq.' + ses.id), antes = JSON.stringify(ses.perfil);
    ses.perfil = pf || {...ses.perfil, activo: false}; await guardarSes(); repintar = JSON.stringify(ses.perfil) !== antes;
    if (!ses.perfil.activo) { await borrarDelTelefono(); repintar = true; return; }
    const [sa, st, sd] = await Promise.all([todasLasFilas('areas', 'orden,id'), todasLasFilas('tipos', 'orden,id'), todasLasFilas('documentos', 'id')]);
    // 1. retirar lo que ya no está publicado o ya no puede ver
    const vivos = new Set(sd.map(f => f.id));
    for (const c of await todos('docs')) if (c.srvMod && !vivos.has(c.id)) { await escribir(['docs', 'archivos', 'textos'].map(s => [s, null, c.id])); docs = docs.filter(d => d.id !== c.id); textos.delete(c.id); cambios++; }
    // 2. áreas y tipos
    const fuera = new Set([...(aj.borradosA || []), ...(aj.borradosT || [])]), mezclar = async (st, l, filas, campos, vacio) => {
      for (const f of filas) { if (fuera.has(f.id)) continue; let x = l.find(x => x.id === f.id); if (x?.pend) { x.srv = true; continue; } const n = campos(f); if (x && x.srv && Object.keys(n).every(k => x[k] === n[k])) continue; if (!x) l.push(x = {id: f.id}); Object.assign(x, n, {srv: true}); await escribir([[st, x]]); cambios++; }
      for (const x of [...l]) if (!x.pend && !filas.some(f => f.id === x.id)) {
        if (puedeEditar() && !x.srv && !vacio(x)) { x.pend = true; await escribir([[st, x]]); continue; } // creado antes de conectar la app
        if (st === 'areas' && !vacio(x) || x.id === 'otros') continue;
        l.splice(l.indexOf(x), 1); await escribir([[st, null, x.id]]); cambios++; }
      l.sort((a, b) => a.orden - b.orden);
    };
    const ocupadas = new Set((await todos('docs')).map(d => d.area));
    await mezclar('areas', areas, sa, f => ({nombre: String(f.nombre), color: COLORES.includes(f.color) ? f.color : COLORES[6], orden: f.orden, restringida: !!f.restringida}), x => !ocupadas.has(x.id));
    await mezclar('cats', cats, st, f => ({nombre: String(f.nombre), claves: String(f.claves), area: String(f.area), orden: f.orden}), x => x.srv || !x.id.startsWith('c') || x.id === 'checklist');
    // Cada persona descarga solo las áreas que eligió. Comunes baja siempre.
    const nube = {}; for (const f of sd) { const x = nube[f.area] ??= {n: 0, bytes: 0}; x.n++; x.bytes += +f.tam || 0; }
    if (JSON.stringify(nube) !== JSON.stringify(aj.nube)) { await ajustar('nube', nube); cambios++; }
    // 3. documentos: primero los cambios de datos, después los archivos
    const crudos = new Map((await todos('docs')).map(d => [d.id, d])), borr = new Set((aj.borrados || []).map(b => b.id)), bajar = [];
    for (const f of sd) {
      const c = crudos.get(f.id), a = area(f.area), d = docs.find(x => x.id === f.id); if (borr.has(f.id) || !a || !abierta(a) || c?.pend || c?.srvMod === f.mod) continue;
      if (d && d.hash === f.hash && d.area === f.area) { Object.assign(d, datosDe(f)); delete d._n; await escribir(await ops(d)); cambios++; } else if (aj.sigo && (d || c || sigue(f.area))) bajar.push(f);
    }
    const bytes = bajar.reduce((a, f) => a + (+f.tam || 0), 0);
    if (bajar.length && bytes > 2e7 && !sinc.manual) { sinc.espera = {n: bajar.length, bytes}; return; }
    sinc.total = bajar.length; navigator.storage?.persist?.(); let falla = null;
    const uno = async () => { while (bajar.length && !falla) { const f = bajar.shift(); try { await bajarDoc(f); cambios++; } catch (e) { if (sinRed(e) || e.name === 'QuotaExceededError') falla = e; else { console.warn(e); sinc.fallidos = (sinc.fallidos || 0) + 1; } } sinc.hecho++; sinc.texto = `Descargando ${Math.min(sinc.hecho + 1, sinc.total)} de ${sinc.total}`; estadoSinc(); } };
    sinc.fallidos = 0; sinc.texto = `Descargando 1 de ${sinc.total}`; if (sinc.total) estadoSinc(); await Promise.all([uno(), uno(), uno()]);
    if (falla) throw falla;
    if (sinc.fallidos) throw new ErrApi(`No se pudieron descargar ${n_docs(sinc.fallidos)}`);
    await ajustar('sincronizado', Date.now()); if (sinc.manual) avisar(cambios ? 'Documentos al día' : 'Ya tenías todo al día');
  } catch (e) {
    console.warn(e); sinc.error = ses?.muerta ? '' : e.name === 'QuotaExceededError' ? 'El teléfono no tiene espacio para todos los documentos.' : sinRed(e) ? sinc.total ? 'Se cortó la conexión. Sigue donde quedó al volver a intentar.' : sinc.manual ? 'No hay conexión. Ves lo último que descargaste.' : '' : e instanceof ErrApi && !e.estado ? e.message : 'No se pudo actualizar. Ves lo último que descargaste.';
    if (sinc.manual) avisar(sinc.error || 'Vuelve a entrar para recibir cambios');
  } finally {
    sinc.va = false; const v = ruta()[0];
    if (repintar || (cambios && !hoja.open && !q && !['d', 'revisar', 'personas'].includes(v))) quieto(); else estadoSinc();
    primerosPasos();
  }
}
const sigue = id => id === 'comunes' || !!aj.sigo?.includes(id);
const sinBajar = id => CON && !sigue(id) && aj.nube?.[id]?.n > 0 && !docs.some(d => d.area === id) ? aj.nube[id] : null;
function primerosPasos() {
  if (!ses?.perfil?.activo || ses.muerta || hoja.open || sinc.va || ruta()[0] === 'd') return;
  if (ses.perfil.cambiar_clave && !ses.luego) hojaMiClave(true); else if (!aj.sigo && aj.nube) hojaElegir();
}
function hojaElegir() {
  const ck = areas.map(a => el('input', {type: 'checkbox', value: a.id, checked: sigue(a.id), disabled: a.id === 'comunes', onchange: () => pinta()})), b = el('button.btn.pri', {onclick: async () => {
    const ids = ck.filter(c => c.checked).map(c => c.value), fuera = areas.filter(a => !ids.includes(a.id)).map(a => a.id);
    for (const c of await todos('docs')) if (c.srvMod && !c.pend && fuera.includes(c.area)) { await escribir(['docs', 'archivos', 'textos'].map(s => [s, null, c.id])); docs = docs.filter(d => d.id !== c.id); textos.delete(c.id); }
    await ajustar('sigo', ids); cerrarHoja(); quieto(); sincronizar(true);
  }}), pinta = () => { const f = ck.filter(c => c.checked).map(c => c.value).filter(id => !docs.some(d => d.area === id && d.srvMod)).reduce((t, id) => t + (aj.nube?.[id]?.bytes || 0), 0); b.textContent = f ? `Guardar y descargar ${peso(f)}` : 'Guardar'; };
  pinta(); abrirHoja(el('h2', {}, 'Áreas en este teléfono'), el('p.sec', {}, 'Elige las que quieres tener sin señal. Las demás las puedes descargar cuando las necesites.'),
    areas.map((a, i) => el('label.op', {}, ck[i], el('span', {}, a.nombre, el('span.sec', {}, a.id === 'comunes' ? 'Siempre se descarga' : aj.nube?.[a.id] ? `${n_docs(aj.nube[a.id].n)}, ${peso(aj.nube[a.id].bytes)}` : 'Sin documentos')))), el('div.pila', {}, b, aj.sigo && el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function bajarArea(id) { if (!navigator.onLine) return avisar('Necesitas internet para descargar esta área'); await ajustar('sigo', [...new Set([...(aj.sigo || []), id])]); pintar(); sincronizar(true); }
async function bajarDoc(f) {
  const [b, i] = await Promise.all([f.archivo, f.indice].map(r => pedir('/storage/v1/object/authenticated/documentos/' + enSerie(r), {blob: true}))), n = datosDe(f);
  const {hash, blob} = await preparar(new Blob([b], {type: MIME[ext(n.archivo)] || 'application/octet-stream'}), n.archivo); if (hash !== f.hash) throw new Error('Archivo incompleto');
  const x = JSON.parse(await i.text()), prev = docs.find(d => d.id === f.id);
  const d = {id: f.id, fav: false, visto: 0, ...prev, ...n, mini: /^data:image\/jpeg;base64,[\w+/=]*$/.test(x.mini || '') ? x.mini : null}, tx = {id: f.id, paginas: (x.paginas || []).map(String), medidas: x.medidas || null}; delete d._n;
  await escribir(await ops(d, blob, tx)); docs = docs.filter(y => y.id !== d.id); docs.push(d); textos.set(d.id, tx);
}

const porPublicar = () => { const l = docs.filter(d => (d.pend || !d.srvMod) && !d.nuevo && d.area), n = l.length + (aj.borrados || []).length + areas.filter(a => a.pend).length + cats.filter(c => c.pend).length + (aj.borradosA || []).length + (aj.borradosT || []).length; return {l, n}; };
function hojaPublicar() {
  const {l, n} = porPublicar(), b = aj.borrados || [], otros = n - l.length - b.length, lista = (t, x) => x.length > 0 && [el('h3', {}, t), el('ul.res', {}, x.slice(0, 15).map(d => el('li', {}, d.titulo, d.area && el('span.sec', {}, ' ' + area(d.area)?.nombre))), x.length > 15 && el('li.sec', {}, `y ${x.length - 15} más`))];
  abrirHoja(el('h2', {}, 'Publicar cambios'), el('p.sec', {}, 'Los verán las personas con acceso a cada área la próxima vez que abran la app con internet.'), lista('Nuevos o modificados', l), lista('Se retiran', b), otros > 0 && el('p', {}, `También ${otros} cambio${otros > 1 ? 's' : ''} en áreas o tipos de documento.`),
    el('div.pila', {}, el('button.btn.pri', {onclick: publicar}, 'Publicar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function publicar() {
  if (!navigator.onLine) { cerrarHoja(); return avisar('Necesitas internet para publicar. Tus cambios siguen guardados aquí.'); }
  if (sinc.va) return avisar('Espera a que termine la descarga');
  const {l} = porPublicar(), que = el('p.sec', {style: {'overflow-wrap': 'anywhere'}}, 'Preparando'), barra = el('progress', {max: l.length || 1, value: 0}), malos = []; ocupado = true; hoja.dataset.fija = 1; abrirHoja(el('h2', {}, 'Publicando'), que, barra);
  const subirFila = (t, j) => pedir(`/rest/v1/${t}?on_conflict=id`, {metodo: 'POST', json: j, cab: {Prefer: 'resolution=merge-duplicates,return=representation'}}), motivo = e => e.estado === 403 || /row-level|policy/i.test(e.message) ? 'no tienes permiso en esa área' : e.estado === 413 || /size/i.test(e.message) ? 'pesa más de 50 MB' : e.message;
  const borrarArch = async r => { if (r.length) await pedir('/storage/v1/object/documentos', {metodo: 'DELETE', json: {prefixes: r}}).catch(console.warn); };
  let corte = null;
  try {
    const intento = async (nombre, fn) => { try { await fn(); return true; } catch (e) { if (sinRed(e) || ses.muerta) throw e; console.warn(e); malos.push(`${nombre}: ${motivo(e)}`); return false; } };
    for (const a of areas.filter(a => a.pend)) await intento(a.nombre, async () => { await subirFila('areas', {id: a.id, nombre: a.nombre, color: a.color, orden: a.orden, restringida: !!a.restringida}); a.pend = false; a.srv = true; await escribir([['areas', a]]); });
    for (const c of cats.filter(c => c.pend)) await intento(c.nombre, async () => { await subirFila('tipos', {id: c.id, nombre: c.nombre, claves: c.claves || '', area: c.area || '', orden: c.orden}); c.pend = false; c.srv = true; await escribir([['cats', c]]); });
    for (const [i, d] of l.entries()) {
      que.textContent = `${i + 1} de ${l.length}: ${d.titulo}`; barra.value = i;
      await intento(d.titulo, async () => {
        let s = d.srvArch, viejo = null;
        if (!s || s.hash !== d.hash || s.area !== d.area) {
          const blob = await leerArchivo(d); if (blob.size > 52428800) throw new ErrApi('pesa más de 50 MB');
          const base = `${d.area}/${d.id}/${uid()}`, e = ext(d.archivo).replace(/[^a-z0-9]/g, ''), t = textos.get(d.id), n = {archivo: base + (e ? '.' + e : ''), indice: base + '.json', hash: d.hash, area: d.area};
          const subir = (r, b, tipo) => pedir('/storage/v1/object/documentos/' + enSerie(r), {metodo: 'POST', cuerpo: b, cab: {'Content-Type': tipo}});
          await subir(n.archivo, blob, blob.type || 'application/octet-stream'); await subir(n.indice, new Blob([JSON.stringify({paginas: t?.paginas || [], medidas: t?.medidas || null, mini: d.mini || null})]), 'application/json'); viejo = s; s = n;
        }
        let f; try { [f] = await subirFila('documentos', {id: d.id, area: d.area, hash: d.hash, tam: d.tam, archivo: s.archivo, indice: s.indice, meta: Object.fromEntries(Object.keys(META).map(k => [k, d[k] ?? META[k]]))}); }
        catch (e) { if (s !== d.srvArch) await borrarArch([s.archivo, s.indice]); throw e; }
        Object.assign(d, {srvMod: f.mod, srvArch: s, pend: false}); await guardar(d); if (viejo) await borrarArch([viejo.archivo, viejo.indice]);
      });
    }
    for (const b of [...(aj.borrados || [])]) if (await intento(b.titulo, async () => { await pedir('/rest/v1/documentos?id=eq.' + encodeURIComponent(b.id), {metodo: 'DELETE'}); await borrarArch(b.rutas); })) await ajustar('borrados', aj.borrados.filter(x => x !== b));
    for (const [k, t] of [['borradosA', 'areas'], ['borradosT', 'tipos']]) for (const id of [...(aj[k] || [])]) if (await intento('Área o tipo eliminado', () => pedir(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`, {metodo: 'DELETE'}))) await ajustar(k, aj[k].filter(x => x !== id));
  } catch (e) { console.warn(e); corte = ses.muerta ? 'Tu sesión terminó. Vuelve a entrar y publica de nuevo.' : 'Se cortó la conexión. Lo que falta quedó pendiente: vuelve a publicar.'; }
  ocupado = false; delete hoja.dataset.fija; cerrarHoja(); quieto();
  if (corte || malos.length) abrirHoja(el('h2', {}, 'Quedaron cambios sin publicar'), corte && el('p', {}, corte), malos.map(m => el('p', {}, m)), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido'))); else avisar('Publicado');
  sincronizar();
}

/* estado de la conexión en pantalla */
const cuando = t => { const d = new Date(t), h = d.toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit', hour12: false}); return d.toDateString() === new Date().toDateString() ? 'hoy a las ' + h : `el ${d.toLocaleDateString('es-CL')} a las ${h}`; };
const lineaSinc = () => { const n = el('div.sinc', {'aria-live': 'polite'}); llenarSinc(n); return n; };
function llenarSinc(n) {
  const p = puedeEditar() ? porPublicar().n : 0;
  n.replaceChildren(...[
    sinc.va ? el('div.estado', {}, el('span', {}, sinc.texto), sinc.total > 0 && el('progress', {max: sinc.total, value: sinc.hecho}))
      : ses?.muerta ? el('button.linea.mal', {onclick: () => { ses.salir = true; pintar(); }}, 'Vuelve a entrar para recibir cambios', ico('sigue'))
      : sinc.espera ? el('button.linea', {onclick: () => sincronizar(true)}, `Descargar ${n_docs(sinc.espera.n)} (${peso(sinc.espera.bytes)})`, ico('baja'))
      : sinc.error ? el('button.linea', {onclick: () => sincronizar(true)}, el('span', {}, sinc.error, el('span.sec', {style: {display: 'block', 'font-weight': 400}}, 'Toca para reintentar')))
      : el('p.estado.sec', {}, aj.sincronizado ? 'Actualizado ' + cuando(aj.sincronizado) : 'Aún no se descargan documentos'),
    p > 0 && el('button.linea.pub', {onclick: hojaPublicar}, `Publicar ${p} cambio${p > 1 ? 's' : ''}`, ico('sigue'))
  ].filter(Boolean));
}
const estadoSinc = () => document.querySelectorAll('.sinc').forEach(llenarSinc);

/* cuentas */
function sinAcceso() { // devuelve la pantalla a mostrar cuando no puede entrar
  if (claveSecreta) return () => vista.append(el('h1', {}, 'Clave equivocada'), el('p', {}, 'En config.js está la clave secreta de Supabase. Cámbiala por la «publishable» y genera una secreta nueva, porque esta quedó expuesta.'));
  if (!ses?.perfil || ses.salir || (ses.muerta && Date.now() - ses.muerta > 15 * 864e5)) return vEntrar;
  return ses.perfil.activo ? null : vEspera;
}
function vEntrar() {
  const c = el('input', {type: 'email', id: 'correo', autocomplete: 'username', required: true, inputmode: 'email', value: ses?.correo || ''}), k = el('input', {type: 'password', id: 'pass', autocomplete: 'current-password', required: true}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri.todo', {type: 'submit'}, 'Entrar');
  vista.append(el('div.marca.grande', {}, logo()), el('h1', {}, 'Carpeta de terreno'), el('p.sec', {style: {'margin-top': '8px'}}, 'Entra con el correo y la contraseña que te dieron. Solo necesitas internet esta vez y para recibir cambios.'),
    el('form', {onsubmit: async e => { e.preventDefault(); if (b.disabled) return; b.disabled = true; b.textContent = 'Entrando…'; m.textContent = '';
      try { await entrar(c.value.trim(), k.value); } catch (e) { console.warn(e); m.textContent = sinRed(e) ? 'No hay conexión con el servidor. Revisa tu internet.' : e.codigo === 'invalid_credentials' || e.codigo === 'invalid_grant' ? 'Correo o contraseña incorrectos.' : e.estado === 429 ? 'Demasiados intentos. Espera unos minutos.' : 'No se pudo entrar: ' + e.message; b.disabled = false; b.textContent = 'Entrar'; } }},
      el('label.c', {}, 'Correo', c), el('label.c', {}, 'Contraseña', k), m, b, ses?.salir && el('button.btn.todo', {type: 'button', onclick: () => { delete ses.salir; pintar(); }}, 'Ahora no')));
}
async function entrar(correo, pass) {
  const j = await auth('token?grant_type=password', {email: correo, password: pass}), previo = await leer('ajustes', 'ultimo');
  if (previo && previo !== j.user.id) { await borrarDelTelefono(true); await ajustar('sigo', undefined); await ajustar('nube', undefined); } // otra persona en el mismo teléfono
  ses = {...tomar(j), id: j.user.id, correo: j.user.email, perfil: null};
  const [pf] = await pedir('/rest/v1/perfiles?select=*&id=eq.' + ses.id); ses.perfil = pf || {activo: false};
  await ajustar('ultimo', ses.id); await guardarSes(); history.replaceState(history.state, '', '#'); pintar(); sincronizar();
}
function vEspera() {
  vista.append(el('div.marca.grande', {}, logo()), el('h1', {}, 'Tu acceso no está activo'), el('p', {style: {'margin-top': '12px'}}, `Pide a quien administra la carpeta que active tu cuenta: ${ses.correo}`),
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { await sincronizar(); if (ses && !ses.perfil?.activo) avisar('Todavía no está activo'); }}, 'Revisar de nuevo'), el('button.btn', {onclick: salir}, 'Entrar con otra cuenta')));
}
async function salir() {
  const t = ses?.acceso; if (t && navigator.onLine) auth('logout?scope=local', undefined, 'POST', t).catch(() => {});
  await borrarDelTelefono(); ses = null; await escribir([['ajustes', null, 'sesion'], ['ajustes', null, 'sincronizado'], ['ajustes', null, 'sigo'], ['ajustes', null, 'nube']]); aj.sincronizado = 0; aj.sigo = aj.nube = undefined; q = ''; cerrarHoja(); pintar();
}
function hojaSalir() { const p = puedeEditar() ? porPublicar().n : 0; abrirHoja(el('h2', {}, 'Cerrar sesión'), el('p', {}, 'Se borran de este teléfono los documentos descargados. Para verlos de nuevo tendrás que entrar con internet.'), p > 0 && el('p.mal', {}, `Tienes ${p} cambio${p > 1 ? 's' : ''} sin publicar.`), el('div.pila', {}, el('button.btn.mal', {onclick: salir}, 'Cerrar sesión'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar'))); }
function hojaMiClave(primera) {
  const x = el('input', {type: 'password', autocomplete: 'new-password'}), y = el('input', {type: 'password', autocomplete: 'new-password'}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri', {type: 'submit'}, 'Guardar contraseña');
  abrirHoja(el('h2', {}, primera ? 'Crea tu propia contraseña' : 'Cambiar contraseña'), primera && el('p.sec', {}, 'Reemplaza la que te entregaron.'), el('form', {onsubmit: async e => { e.preventDefault();
    if (x.value.length < 8) { m.textContent = 'Usa al menos 8 caracteres.'; return; } if (x.value !== y.value) { m.textContent = 'Las dos no coinciden.'; return; }
    b.disabled = true; try { if (ses.vence - Date.now() < 6e4) await renovar(); await auth('user', {password: x.value}, 'PUT', ses.acceso); await pedir('/rest/v1/rpc/clave_cambiada', {metodo: 'POST', json: {}}); ses.perfil.cambiar_clave = false; await guardarSes(); cerrarHoja(); avisar('Contraseña guardada'); primerosPasos(); }
    catch (e) { b.disabled = false; m.textContent = sinRed(e) ? 'Necesitas internet para cambiarla.' : e.codigo === 'same_password' ? 'Elige una distinta a la actual.' : e.codigo === 'weak_password' ? 'Es muy fácil de adivinar. Prueba con otra.' : 'No se pudo cambiar: ' + e.message; } }},
    el('label.c', {}, 'Contraseña nueva', x), el('label.c', {}, 'Repítela', y), m, el('div.pila', {}, b, el('button.btn', {type: 'button', onclick: () => { cerrarHoja(); if (primera) { ses.luego = true; primerosPasos(); } }}, primera ? 'Más tarde' : 'Cancelar'))));
}
const seccionCuenta = () => [el('h2', {}, 'Tu cuenta'), el('p', {}, ses.perfil.nombre || ses.correo, el('span.sec', {style: {display: 'block'}}, [esAdmin() && 'Administra personas', puedeEditar() && 'Sube documentos', esJef() && 'Ve Jefatura'].filter(Boolean).join(', ') || 'Lectura')), lineaSinc(),
  el('div.pila', {}, el('button.btn.pri', {onclick: () => sincronizar(true)}, 'Actualizar ahora'), aj.nube && el('button.btn', {onclick: hojaElegir}, 'Elegir áreas en este teléfono'), esAdmin() && el('a.btn', {href: '#personas'}, 'Personas y permisos'), el('button.btn', {onclick: () => hojaMiClave()}, 'Cambiar contraseña'), el('button.btn.mal', {onclick: hojaSalir}, 'Cerrar sesión'))];
async function vPersonas() {
  if (!esAdmin()) return ir('', true);
  const cuerpo = el('div', {}, el('p.sec', {}, 'Cargando…')); vista.append(cabecera('Personas'), el('p.sec', {}, 'Las cuentas se crean en Supabase. Aquí decides quién entra y qué puede hacer.'), cuerpo);
  let l; try { l = await todasLasFilas('perfiles', 'activo,correo'); } catch { cuerpo.replaceChildren(el('p.mal', {}, 'No se pudo cargar la lista. Revisa tu internet y vuelve a abrirla.')); return; }
  const permiso = (p, k, n) => { const b = el('button.chip', {'aria-pressed': String(p[k]), disabled: p.id === ses.id && k !== 'jefatura' && k !== 'editor', onclick: async () => { b.disabled = true; try { const [r] = await pedir('/rest/v1/perfiles?id=eq.' + p.id, {metodo: 'PATCH', json: {[k]: !p[k]}, cab: {Prefer: 'return=representation'}}); if (!r) throw new Error('sin permiso'); p[k] = r[k]; if (k === 'activo') return pinta(); b.setAttribute('aria-pressed', String(p[k])); } catch (e) { console.warn(e); avisar('No se guardó el cambio. Revisa tu internet.'); } b.disabled = false; }}, n); return b; };
  const persona = p => { const n = el('input.campo', {value: p.nombre, placeholder: 'Nombre', 'aria-label': 'Nombre de ' + p.correo, onchange: async () => { try { await pedir('/rest/v1/perfiles?id=eq.' + p.id, {metodo: 'PATCH', json: {nombre: n.value.trim()}, cab: {Prefer: 'return=representation'}}); p.nombre = n.value.trim(); } catch { avisar('No se guardó el nombre'); } }});
    return el('div.persona', {}, n, el('p.sec.chico', {}, p.correo), el('div.fila', {}, permiso(p, 'activo', p.activo ? 'Activo' : 'Activar'), p.activo && [permiso(p, 'editor', 'Sube documentos'), permiso(p, 'jefatura', 'Jefatura'), permiso(p, 'admin', 'Administra')])); };
  const pinta = () => { const e = l.filter(p => !p.activo), a = l.filter(p => p.activo).sort((x, y) => (x.nombre || x.correo).localeCompare(y.nombre || y.correo, 'es')); cuerpo.replaceChildren(...[e.length > 0 && [el('h2', {}, `Sin acceso (${e.length})`), e.map(persona)], el('h2', {}, `Con acceso (${a.length})`), a.map(persona)].flat(9).filter(Boolean)); };
  pinta();
}

/* ---------- navegación ---------- */
const ruta = () => decodeURIComponent(location.hash.slice(1)).split('/');
const scrolls = {}; let previa = null, saltos = 0;
function ir(r, cambiar) { if (cambiar) { history.replaceState(history.state, '', '#' + r); pintar(); } else location.hash = r; }
const oscuro = matchMedia('(prefers-color-scheme: dark)');
const colorBarra = v => { const o = aj.tema === 'oscuro' || (aj.tema === 'auto' && oscuro.matches); document.querySelector('meta[name=theme-color]').content = v === 'a' ? (o ? '#0b2d57' : '#003068') : o ? '#0d1824' : '#ffffff'; };
oscuro.addEventListener('change', () => colorBarra(ruta()[0]));
function pintar() {
  const [a, b, c] = ruta(), clave = location.hash;
  cerrarVisor?.(); cerrarVisor = null; document.body.classList.remove('visor'); vista.replaceChildren();
  const fuera = CON && sinAcceso(); $('#nav').hidden = !!fuera; if (fuera) { fuera(); colorBarra(''); previa = clave; return; }
  $('#nav-cargar').lastChild.textContent = puedeEditar() ? 'Cargar' : 'Actualizar'; $('#nav-cargar svg path').setAttribute('d', puedeEditar() ? 'M12 5v14M5 12h14' : 'M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6');
  ({'': vInicio, a: () => vArea(b), d: () => vDoc(b, +c || 1), revisar: vRevisar, vencidos: vVencidos, ajustes: vAjustes, personas: vPersonas}[a] || vInicio)();
  $('#nav-inicio').toggleAttribute('aria-current', a !== 'ajustes'); $('#nav-ajustes').toggleAttribute('aria-current', a === 'ajustes');
  colorBarra(a); scrollTo(0, scrolls[clave] || 0); previa = clave;
}
addEventListener('scroll', () => { if (previa === location.hash && !document.body.classList.contains('visor')) scrolls[previa] = scrollY; }, {passive: true});
addEventListener('hashchange', () => { if (hoja.open && !hoja.dataset.fija) hoja.close(); if (!history.state) { history.replaceState({dentro: true}, ''); delete scrolls[location.hash]; } pintar(); });
$('#nav-inicio').addEventListener('click', () => { q = ''; if (ruta()[0] === '') pintar(); });
$('#nav-cargar').addEventListener('click', () => puedeEditar() ? hojaCargar() : sincronizar(true));
$('#in-archivos').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; cargar(f, {area: destino}); });
$('#in-reemplazo').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; reemplazar(e.target.dataset.id, f); });
$('#in-foto').addEventListener('change', async e => {
  let f = e.target.files[0]; e.target.value = ''; if (!f) return; const h = new Date(), t = `Foto ${fecha(hoy())} ${String(h.getHours()).padStart(2, '0')}.${String(h.getMinutes()).padStart(2, '0')}`;
  try { const b = await createImageBitmap(f), k = Math.min(1, 2800 / Math.max(b.width, b.height)), c = el('canvas', {}); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); const j = await new Promise(r => c.toBlob(r, 'image/jpeg', .86)); if (j) f = j; } catch { /* se guarda la original */ }
  cargar([new File([f], t + '.jpg', {type: f.type || 'image/jpeg'})], {titulo: t, area: destino});
});
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); cargar(e.dataTransfer.files, {area: contexto()?.id}); });

/* ---------- sin señal ---------- */
async function listaSinSenal() {
  const w = (await navigator.serviceWorker?.getRegistration())?.active; if (!w) return false;
  return new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data.ok); w.postMessage('verificar', [c.port2]); setTimeout(() => ok(false), 15000); });
}
if ('serviceWorker' in navigator) {
  const habia = !!navigator.serviceWorker.controller; let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargando) { recargando = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(r => {
    const hay = w => w && avisar('Hay una versión nueva de la app', 'Actualizar', () => w.postMessage('activar'), 0);
    if (r.waiting && habia) hay(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => w.state === 'installed' && navigator.serviceWorker.controller && hay(w)); });
    navigator.serviceWorker.ready.then(() => listaSinSenal()); // repone lo que falte
  }).catch(e => console.warn('Sin modo offline:', e));
}
async function recibirCompartidos() {
  const c = await caches.open('carpeta-terreno-compartido'), fs = [];
  for (const k of await c.keys()) { const r = await c.match(k); fs.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-nombre') || 'Archivo'), {type: r.headers.get('content-type') || ''})); }
  if (fs.length && !(CON && sinAcceso())) { await cargar(fs); for (const k of await c.keys()) await c.delete(k); }
}
const compartido = new URLSearchParams(location.search).has('compartido');
if (compartido) history.replaceState(null, '', location.pathname);
if (!history.state) history.replaceState({inicio: true}, '');
pintar();
if (window.caches) recibirCompartidos().catch(console.warn);
if (CON) { sincronizar(); addEventListener('online', () => sincronizar()); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ultimoIntento > 6e4) sincronizar(); }); }

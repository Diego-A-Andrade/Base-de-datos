// Control Documental WF: documentos guardados en el teléfono (IndexedDB), sin servidor.
const $ = s => document.querySelector(s);
if (self !== top) { document.documentElement.replaceChildren(); throw new Error('Esta app no se abre dentro de otra página'); }
const vista = $('#vista'), hoja = $('#hoja'), aviso = $('#aviso');
vista.append = (...x) => Element.prototype.append.apply(vista, x.flat(9).filter(v => v != null && v !== false)); // permite condiciones sueltas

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
  mina: 'M2.500 20.500h19M4 20.500V12a8 8 0 0 1 16 0v8.500M9 20.500V13a3 3 0 0 1 6 0v7.500', gira: 'M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6', pc: 'M3 4.500h18v11.500H3zM8.500 20h7M12 16v4', celular: 'M7 2.500h10v19H7zM11 18.500h2', camioneta: 'M2.500 16.500V12h9V7h5l3.500 5 1.500.500v4h-2M9 16.500h6M2.500 16.500h1.500M6.500 19a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600M17.300 19a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600', menos: 'M5 12h14', suma: 'M12 5v14M5 12h14', sube: 'M6 15l6-6 6 6', baja: 'M6 9l6 6 6-6', sigue: 'M9 5l7 7-7 7', candado: 'M8 11V8a4 4 0 0 1 8 0v3M5 11h14v9H5z', camara: 'M4 7h4l1.500-2.500h5L16 7h4v12H4zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7', radio: 'M7 9h10v12H7zM9.500 9V3M10 13h4M10 17h.01M14 17h.01', listo: 'M5 12.500l4.500 4.500L19 7.500', telefono: 'M6 3.500h3.500l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500V18a2.500 2.500 0 0 1-2.500 2.500A15.500 15.500 0 0 1 3.500 6 2.500 2.500 0 0 1 6 3.500', nube: 'M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.600a4.200 4.200 0 0 1-.5 8.400M12 11v8M9 16.500l3 3 3-3'
};
function ico(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICO[n]);
  if (n === 'mas') s.style.strokeWidth = 4;
  s.append(p); return s;
}
const ICO_TIPO = {
  procedimientos: 'M9 3h6v4H9zM8 5H5v16h14V5h-3M8.500 12h7M8.500 16h4.500', checklist: 'M3.500 6l2 2 3.500-3.500M3.500 13l2 2 3.500-3.500M13 6.500h7.500M13 13.500h7.500M5 20h15.500',
  fortificacion: 'M6 21v-7a6 6 0 0 1 12 0v7zM12 8V3M7.500 9.800L4 6.300M16.500 9.800L20 6.300M6 15H2M18 15h4', transito: 'M2.500 6h11v10.500h-11zM13.500 10h4l4 3.500v3h-8M7 19.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 19.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  emergencia: 'M12 3.500l9.500 17h-19zM12 10v5M12 17.800v.01', planos: 'M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500zM9 4v13.500M15 6.500V20', seguridad: 'M12 3l8 3v6c0 4.800-3.400 7.800-8 9-4.600-1.200-8-4.200-8-9V6zM8.500 12l2.500 2.500 4.500-4.500',
  informes: 'M4 20.500h16M7 17v-5M12 17V5M17 17V9', manuales: 'M5 4h14v17H8a3 3 0 0 1-3-3zM5 18a3 3 0 0 1 3-3h11', otros: 'M6 3h8l4 4v14H6zM14 3v4h4'
};
for (const k in ICO_TIPO) ICO['t_' + k] = ICO_TIPO[k];
const icoTipo = id => ico(ICO['t_' + id] ? 't_' + id : 't_otros');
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
let desdeFuera = false, escrito = false; // dónde empezó el toque y si hay algo escrito en la ventana
function abrirHoja(...c) { hoja.oncancel = null; desdeFuera = escrito = false; hoja.replaceChildren(el('div.int', {}, ...c)); if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; }
const cerrarHoja = () => hoja.open && hoja.close();
// Tocar afuera cierra, pero no al soltar ahí una selección de texto que empezó adentro, ni si se perdería algo escrito
hoja.addEventListener('pointerdown', e => { desdeFuera = e.target === hoja; });
hoja.addEventListener('input', () => { escrito = true; });
hoja.addEventListener('click', e => { if (e.target === hoja && desdeFuera && !escrito && !hoja.dataset.fija) cerrarHoja(); });
hoja.addEventListener('cancel', e => { if (hoja.dataset.fija) e.preventDefault(); });
const cargarScript = src => cargarScript[src] ??= new Promise((ok, mal) => document.head.append(el('script', {src, onload: ok, onerror: () => { delete cargarScript[src]; mal(new Error('No cargó ' + src)); }})));

/* ---------- base de datos ---------- */
const bd = await new Promise((ok, mal) => {
  const r = indexedDB.open('carpeta-terreno', 3);
  r.onupgradeneeded = () => { const hay = r.result.objectStoreNames;
    for (const s of ['docs', 'textos', 'cats', 'areas', 'salidas']) if (!hay.contains(s)) r.result.createObjectStore(s, {keyPath: 'id'});
    for (const s of ['archivos', 'ajustes', 'fotos']) if (!hay.contains(s)) r.result.createObjectStore(s); };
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
const tono = c => ({'--c': visto(cima(c)?.color), '--t': '#fff'}); // los departamentos usan el color de su área
let areas = await todos('areas');
/* Un área puede tener departamentos: son áreas con «padre». Los documentos quedan en el departamento o, si sirven a todos, en el área. */
const area = id => areas.find(a => a.id === id);
const cima = a => a?.padre && area(a.padre) || a, esDepto = a => cima(a) !== a, hijos = id => areas.filter(a => a.padre === id && a.id !== id), idsDe = id => [id, ...hijos(id).map(a => a.id)], altas = () => areas.filter(a => !esDepto(a));
const nombreLargo = id => { const a = area(id); return a && (esDepto(a) ? `${cima(a).nombre} / ${a.nombre}` : a.nombre) || (id === 'jefatura' ? 'Jefatura' : undefined); };
function ordenarAreas() { const k = a => a.id === 'comunes' ? -1 : a.orden; areas.sort((a, b) => { const x = cima(a), y = cima(b); return x === y ? esDepto(a) - esDepto(b) || a.orden - b.orden : k(x) - k(y) || (x.id < y.id ? -1 : 1); }); }
const primeraVez = !areas.length;
if (primeraVez) {
  areas = [['comunes', 'Comunes y transversales', 2], ['jefatura', 'Jefatura', 4], ['geotecnia', 'Geotecnia', 5], ['geotecnia-op', 'Geotecnia OP', 5, 'geotecnia'], ['geotecnia-ug', 'Geotecnia UG', 5, 'geotecnia'], ['hidrogeologia', 'Hidrogeología', 5, 'geotecnia'], ['geologia', 'Geología', 1], ['oc-op', 'Ore Control OP', 1, 'geologia'], ['oc-ug', 'Ore Control UG', 1, 'geologia'], ['modelamiento', 'Modelamiento', 1, 'geologia'], ['topografia', 'Topografía', 0], ['topografia-ug', 'Topografía UG', 0, 'topografia'], ['administrativos', 'Administrativos', 6]].map(([id, nombre, c, padre], orden) => ({id, nombre, color: COLORES[c], orden, clave: null, padre: padre || ''}));
  await escribir(areas.map(a => ['areas', a]));
}
ordenarAreas();
const BASE = [
  ['procedimientos', 'Procedimientos', 'procedimiento, instructivo, pts, pets, paso a paso, estandar'],
  ['checklist', 'Check list', 'check list, checklist, lista de verificacion, lista de chequeo, pauta de inspeccion, inspeccion'],
  ['fortificacion', 'Notas de fortificación', 'nota de fortificacion, notas de fortificacion, nota fortificacion, nota geotecnica, fortificacion, pernos, shotcrete, malla'],
  ['transito', 'Planes de tránsito', 'plan de transito, planes de transito, reglamento de transito, transito, vialidad', 'comunes'],
  ['emergencia', 'Evacuación y emergencia', 'cartilla de evacuacion, plan de emergencia, evacuacion, emergencia, refugio', 'comunes'],
  ['riesgos', 'Riesgos geotécnicos', 'riesgo geotecnico, riesgos geotecnicos, alerta geotecnica, restriccion geotecnica'],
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
async function leerArchivo(d) { if (d.suelto) return d.blob; const x = await leer('archivos', d.id); return x?.sec ? new Blob([await descifrar(llaves.get(d.area), new Uint8Array(await x.sec.arrayBuffer()))], {type: MIME[ext(d.archivo)] || 'application/octet-stream'}) : x; }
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
  const ok = areas.filter(abierta).sort((a, b) => esDepto(b) - esDepto(a) || b.nombre.length - a.nombre.length); // primero el departamento, que es más preciso
  for (const [t, dentro] of [[enTexto(ruta)], [enTexto(nombre)], [enTexto(texto.slice(0, 600)), true]]) { const a = ok.find(a => a.id !== 'comunes' && !(dentro && hijos(a.id).length) && t.includes(enTexto(a.nombre))); if (a) return a.id; }
  if (/ (comunes|transversales) /.test(enTexto(ruta))) return 'comunes';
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
  const lab = /\b(XC|GA|RP|CX|AC|SN|FW|HW|TR|OP|DP)[\s\-]?(\d{1,4}[A-Z]?)\b/.exec(n.toUpperCase());
  r.lugar = [l && 'Nivel ' + l[1], lab && lab[1] + '-' + lab[2]].filter(Boolean).join(' ');
  const co = /\b(?!(?:NV|XC|GA|RP|CX|AC|UG|OP)-)([A-Z]{2,4}(?:-[A-Z]{2,5}){1,2}-\d{2,4}|[A-Z]{2,4}-\d{3,4})\b/; r.codigo = (co.exec(n.toUpperCase()) || co.exec(texto.slice(0, 1500)))?.[1] || '';
  r.emitido = fechaEn(n) || fechaEn(texto.slice(0, 1500));
  return r;
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function fechaEn(t) { // primera fecha razonable: 15-12-2026, 2026-12-15 o 15 de diciembre de 2026
  const x = norm(t); let m, y, k, d; if ((m = /\b(20\d\d)[-/. ](\d{1,2})[-/. ](\d{1,2})\b/.exec(x))) [, y, k, d] = m; else if ((m = /\b(\d{1,2})([-/. ])(\d{1,2})\2(20\d\d)\b/.exec(x) || /\b(\d{1,2})([-/.])(\d{1,2})\2(\d\d)\b/.exec(x))) { [, d, , k, y] = m; if (y.length === 2) y = '20' + y; } else if ((m = /\b(\d{1,2}) de ([a-z]+)(?: de| del)? (20\d\d)\b/.exec(x)) && MESES.includes(m[2])) { d = m[1]; k = MESES.indexOf(m[2]) + 1; y = m[3]; } else return '';
  return +k >= 1 && +k <= 12 && +d >= 1 && +d <= 31 && +y >= 2010 && +y <= +hoy().slice(0, 4) + 1 ? `${y}-${String(k).padStart(2, '0')}-${String(d).padStart(2, '0')}` : '';
}
/* origen: lo de Worldfine lleva código y aprobación; lo del mandante llega aprobado y rige por un plazo */
const MANDANTE = ['fortificacion', 'transito', 'emergencia', 'riesgos'];
const esTipoExterno = id => { const c = cats.find(c => c.id === id); return c?.externo ?? MANDANTE.includes(id); }, diasTipo = id => { const c = cats.find(c => c.id === id); return c?.dias ?? (id === 'fortificacion' ? 7 : 0); };
const esExterno = d => d.origen ? d.origen === 'externo' : esTipoExterno(d.cat);
function ponerOrigen(d) { d.origen = esTipoExterno(d.cat) ? 'externo' : 'interno'; if (d.origen === 'externo') { d.codigo = ''; d.emitido ||= hoy(); const n = diasTipo(d.cat); d.vence = n ? enDias(d.emitido, n) : ''; } else d.vence = ''; }
const titulo = n => n.replace(/\.[a-z0-9]{1,5}$/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim() || 'Documento';
const raiz = s => norm(s).replace(/\b20\d\d([-/. _])\d{1,2}\1\d{1,2}\b/g, ' ').replace(/\b\d{1,2}([-/. _])\d{1,2}\1(?:20)\d\d\b/g, ' ').replace(/\b\d{1,2}([-/.])\d{1,2}\1\d\d\b|\bsemana \d{1,2}\b/g, ' ').replace(/\(\d+\)|\bcopia\b/g, ' ').replace(/(?:^|[\s\-(.])(?:rev(?:ision)?|version|ver|v)[\s.:°\-]*(?:\d+(?:\.\d+)?|[a-z]\b)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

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
/* lector de texto para escaneados: se baja la primera vez que se usa (6 MB), solo en el equipo de quien carga */
let _ocr = null;
async function leerImagenes(d, paso) {
  await cargarScript('ocr.min.js'); const base = new URL('./', location.href).href;
  _ocr ??= Tesseract.createWorker('spa', 1, {workerPath: base + 'ocr-worker.min.js', corePath: base, langPath: base, workerBlobURL: false, cacheMethod: 'none', logger: () => {}}).catch(e => { _ocr = null; throw e; });
  const w = await _ocr, blob = await leerArchivo(d), pags = [], dibuja = async (an, al, fn) => { const k = Math.min(3, 2200 / Math.max(an, al)), c = el('canvas', {}); c.width = an * k; c.height = al * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await fn(g, k); const {data} = await w.recognize(c); c.width = 0; return data.confidence > 35 ? data.text.replace(/\s+/g, ' ').trim() : ''; };
  if (d.tipo === 'pdf') {
    const pdf = await abrirPdf(blob);
    try { for (let i = 1; i <= pdf.numPages; i++) { paso(i, pdf.numPages); const p = await pdf.getPage(i), v = p.getViewport({scale: 1}); pags.push(await dibuja(v.width, v.height, (g, k) => p.render({canvasContext: g, viewport: p.getViewport({scale: k})}).promise)); p.cleanup(); } } finally { pdf.loadingTask.destroy(); }
  } else { paso(1, 1); const b = await createImageBitmap(blob); pags.push(await dibuja(b.width, b.height, (g, k) => g.drawImage(b, 0, 0, b.width * k, b.height * k))); b.close(); }
  return pags;
}
const porLeerTexto = () => docs.filter(d => (d.sinTexto || (d.tipo === 'img' && !textos.get(d.id)?.paginas?.length)) && !d.ocr && !d.fallo);
let leyendo = false;
async function ocrPendientes(lista, estado) { // no bloquea: se puede seguir usando la app
  if (leyendo) return; leyendo = true; let n = 0, bloqueo = null; try { bloqueo = await navigator.wakeLock?.request('screen'); } catch { /* opcional */ }
  try {
    for (const [i, d] of lista.entries()) {
      if (!docs.includes(d)) continue;
      const p = await leerImagenes(d, (a, b) => estado(`Leyendo escaneados: ${i + 1} de ${lista.length}, página ${a} de ${b}`)); if (!docs.includes(d)) continue;
      const tx = {...(textos.get(d.id) || {id: d.id, medidas: null}), paginas: p}, hay = p.join('').length > 10; d.ocr = true; d.sinTexto = !hay && d.tipo === 'pdf'; delete d._n; d.reindice = true; if (CON) d.pend = true;
      if (d.nuevo && hay) { const t = p.join('\n'), v = deducir(titulo(d.archivo), t); if (d.cat === 'otros') d.cat = clasificar(d.archivo, t); d.version ||= v.version || ''; d.mina ||= v.mina; }
      await escribir(await ops(d, null, tx)); textos.set(d.id, tx); if (hay) n++; estado(null, d);
    }
    estado(n ? `Listo: se leyó el texto de ${n_docs(n)}` : 'No se encontró texto legible', null, true);
  } catch (e) { console.warn(e); estado(navigator.onLine ? 'No se pudo leer el texto de los escaneados' : 'La primera vez se necesita internet para leer escaneados', null, true); }
  finally { leyendo = false; bloqueo?.release?.().catch(() => {}); if (_ocr) { const w = _ocr; _ocr = null; w.then(x => x.terminate()).catch(() => {}); } }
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
  const d = {id: uid(), titulo: ti, archivo: nombre, tipo: t, tam: blob.size, hash, crc, cat: clasificar(nombre, texto, carpeta), version: ded.version || '', mina: ded.mina, lugar: ded.lugar, codigo: ded.codigo, emitido: ded.emitido, responsable: '', motivo: '', vence: '', notas: '', fav: false,
    creado: Date.now(), visto: 0, mini: x.mini, nuevo: true, paginas: t === 'pdf' ? x.tam?.length || 0 : 0, sinTexto: t === 'pdf' && !fallo && texto.trim().length < 20, fallo, orig: extra?.orig || ''};
  ponerOrigen(d); d.area = sugerirArea(ruta, ti, texto, d.cat, extra?.area); d.mod = d.creado; if (CON) d.pend = true;
  const r = raiz(ti), previo = r.length > 5 && docs.find(o => raiz(o.titulo) === r && (!d.area || !o.area || o.area === d.area)); if (previo) { d.reemplaza = previo.id; if (!d.area && previo.area && abierta(area(previo.area) || {})) d.area = previo.area; if (d.cat === 'otros') { d.cat = previo.cat; ponerOrigen(d); } }
  const tx = {id: d.id, paginas: x.paginas, medidas: x.tam};
  await escribir(await ops(d, blob, tx));
  docs.push(d); textos.set(d.id, tx); return {nuevo: d};
}
/* todo se guarda como PDF */
const conversor = () => import('./conversor.js'), conZip = async () => { await cargarScript('jszip.min.js'); return JSZip; };
const huella = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
const convertible = d => !d.nuevo && !d.suelto && d.tipo !== 'pdf' && /\.(docx?|docm|rtf|odt|xlsx?|xlsm|xlsb|ods|pptx?|pptm|ppsx?|odp|txt|jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(d.archivo);
const motivoConv = e => /clave|password|encrypt/i.test(e.message) ? 'tiene clave' : /^(Recarga|Este navegador|tardó|Falta un archivo)/.test(e.message) ? e.message : e.motor ? (navigator.onLine ? 'no se pudo iniciar el conversor en este equipo' : 'falta internet para descargar el conversor') : 'está dañado o tiene un formato que no se pudo leer';
async function permisoConversor(otra = 'Cargar sin convertir') { // 'si', 'no' o null si se arrepiente
  if (await (await conversor()).motorListo()) return 'si';
  return new Promise(ok => {
    const fija = hoja.dataset.fija; delete hoja.dataset.fija; const fin = v => { hoja.removeEventListener('close', nada); if (fija) hoja.dataset.fija = fija; ok(v); }, nada = () => { if (!hoja.open) fin(null); };
    abrirHoja(el('h2', {}, 'Convertir a PDF'), el('p', {}, 'La primera vez hay que descargar el conversor (67 MB). Queda guardado en este equipo y después funciona sin internet.'), el('p.sec', {}, 'Los documentos se convierten aquí mismo, no se envían a otro servicio. Conviene hacerlo desde un computador o con wifi.'),
      el('div.pila', {}, el('button.btn.pri', {onclick: () => fin('si')}, 'Descargar y convertir'), otra && el('button.btn', {onclick: () => fin('no')}, otra), el('button.btn', {onclick: () => cerrarHoja()}, 'Cancelar')));
    hoja.addEventListener('close', nada);
  });
}
const pasoConv = que => p => { que(p < 1 ? `Descargando el conversor: ${Math.round(p * 100)} %` : 'Preparando el conversor…'); };
async function recargarAislada(archivos, area) { // el conversor necesita que la página venga del modo sin señal: se guarda la selección y se recarga una vez
  if (self.crossOriginIsolated || !navigator.serviceWorker?.controller || sessionStorage.getItem('aislada')) return false;
  const c = await caches.open('carpeta-terreno-compartido'); let i = 0;
  for (const f of archivos) await c.put(new URL('compartido/' + Date.now() + '-' + i++, location.href).href, new Response(f, {headers: {'x-nombre': encodeURIComponent(f.name), 'content-type': f.type || 'application/octet-stream'}}));
  sessionStorage.setItem('aislada', '1'); if (area) sessionStorage.setItem('cargaArea', area); location.reload(); return true;
}
async function pasarAPdf(lista) { // cambia por su PDF lo que ya estaba guardado en otro formato
  if (ocupado || !lista.length) return; const {aPdf, clase} = await conversor();
  if (lista.some(d => clase(d.archivo) === 'office')) { const v = await permisoConversor(''); if (v !== 'si') return; }
  ocupado = true; hoja.dataset.fija = 1; const que = el('p.sec', {style: {'overflow-wrap': 'anywhere'}}, 'Preparando'), barra = el('progress', {max: lista.length, value: 0}), malos = []; let bien = 0;
  abrirHoja(el('h2', {}, 'Convirtiendo a PDF'), que, barra);
  try {
    for (const [i, d] of lista.entries()) {
      const base = `${i + 1} de ${lista.length}: ${d.titulo}`; que.textContent = base; barra.value = i;
      try {
        const b0 = await leerArchivo(d); if (!b0) throw new Error('sin archivo'); const f = await aPdf(b0, d.archivo, {JSZip: conZip, paso: pasoConv(t => { que.textContent = t; })}); que.textContent = base;
        const {hash, crc, blob} = await preparar(f, f.name), x = await extraer(blob, 'pdf'), viejo = textos.get(d.id)?.paginas || [], vacio = x.paginas.join('').trim().length < 20, tx = {id: d.id, paginas: vacio && viejo.join('').trim() ? viejo : x.paginas, medidas: x.tam};
        const y = {...d, archivo: f.name, tipo: 'pdf', tam: blob.size, orig: d.hash, hash, crc, mini: x.mini, paginas: x.tam?.length || 0, sinTexto: vacio && !viejo.join('').trim(), fallo: false, motivo: 'Mismo contenido, en PDF', mod: Date.now(), pend: !!CON}; delete y._n; delete y.reindice;
        await escribir(await ops(y, blob, tx)); delete d._n; delete d.reindice; Object.assign(d, y); textos.set(d.id, tx); bien++;
      } catch (e) { if (e?.name === 'QuotaExceededError') throw e; console.warn(e); malos.push(`${d.titulo}: ${motivoConv(e)}`); if (e.motor) break; }
    }
  } catch (e) { console.error(e); malos.push('Falta espacio en este equipo para guardar el resto.'); }
  ocupado = false; delete hoja.dataset.fija; cerrarHoja(); pintar();
  if (malos.length) abrirHoja(el('h2', {}, 'Algunos quedaron como estaban'), malos.map(m => el('p', {}, m)), el('p.sec', {}, 'Ábrelos en Word, Excel o PowerPoint, usa «Guardar como PDF» y cárgalos con «Reemplazar por versión nueva».'), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido')));
  else avisar(bien === 1 ? 'Convertido a PDF' : `${bien} documentos convertidos a PDF`, null, null, 5000);
}
async function cargar(archivos, extra) {
  if (!puedeEditar()) return avisar('Solo quien sube documentos puede cargar archivos');
  archivos = [...archivos]; if (!archivos.length || ocupado) return;
  ocupado = true; hoja.dataset.fija = 1;
  const que = el('p.sec', {style: {'overflow-wrap': 'anywhere'}}, 'Leyendo…'), barra = el('progress', {max: 1, value: 0});
  abrirHoja(el('h2', {}, 'Guardando en el teléfono'), que, barra);
  navigator.storage?.persist?.();
  const nuevos = [], repetidos = [], malos = [], sinConv = []; let respaldo = null, lleno = false, conv = 'no', X = null;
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
    if (!extra?.tal && cola.length) {
      X = await conversor(); conv = 'si';
      if (cola.some(c => X.clase(c.nombre) === 'office')) {
        if (respaldo === null && await recargarAislada(archivos, extra?.area)) return;
        conv = await permisoConversor(); if (conv === null) { ocupado = false; delete hoja.dataset.fija; cerrarHoja(); return pintar(); }
        abrirHoja(el('h2', {}, conv === 'si' ? 'Convirtiendo a PDF y guardando' : 'Guardando en el teléfono'), que, barra);
      }
    }
    for (const [i, c] of cola.entries()) {
      const base = `${i + 1} de ${cola.length}: ${c.nombre}`; que.textContent = base; barra.max = cola.length; barra.value = i;
      try { let a = await c.leer(), nombre = c.nombre, orig = ''; const cl = X?.clase(nombre);
        if (cl && (cl === 'foto' || conv === 'si')) {
          orig = await huella(a); const ya = docs.find(d => d.orig === orig || d.hash === orig); if (ya) { repetidos.push(ya); continue; }
          try { a = await X.aPdf(a, nombre, {JSZip: conZip, paso: pasoConv(t => { que.textContent = t; })}); nombre = a.name; que.textContent = base; }
          catch (e) { console.warn(e); sinConv.push({a, nombre, motivo: motivoConv(e)}); if (e.motor) conv = 'no'; continue; }
        } else if (cl && sinConv.length && !extra?.tal) { sinConv.push({a, nombre, motivo: ''}); continue; }
        const r = await guardarNuevo(a, nombre, c.carpeta, {...extra, orig}, (p, n) => { que.textContent = `${base} (página ${p} de ${n})`; barra.value = i + p / n; }, c.ruta); r.nuevo ? nuevos.push(r.nuevo) : repetidos.push(r.repetido); }
      catch (e) { if (e?.name === 'QuotaExceededError') throw e; malos.push(c.nombre + ': no se pudo leer'); }
    }
  } catch (e) { console.error(e); lleno = true; }
  ocupado = false; delete hoja.dataset.fija; cerrarHoja();
  if (lleno) malos.push('El teléfono no tiene espacio para guardar más. Libera espacio y vuelve a cargar lo que falta.');
  if (malos.length) abrirHoja(el('h2', {}, 'Algunos archivos no se guardaron'), malos.map(m => el('p', {}, m)), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido')));
  if (sinConv.length) setTimeout(() => abrirHoja(el('h2', {}, sinConv.length === 1 ? 'Un archivo no se pudo convertir' : `${sinConv.length} archivos no se pudieron convertir`), el('ul.res', {}, sinConv.slice(0, 15).map(x => el('li', {}, x.nombre, x.motivo && el('span.sec', {}, ' ' + x.motivo)))), el('p.sec', {}, 'Lo mejor es abrirlos en su programa, usar «Guardar como PDF» y cargar ese PDF.'),
    el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Los guardaré como PDF'), el('button.btn', {onclick: () => { cerrarHoja(); cargar(sinConv.map(x => x.a instanceof File && x.a.name === x.nombre ? x.a : new File([x.a], x.nombre, {type: x.a.type})), {...extra, tal: true}); }}, 'Cargarlos sin convertir'))), nuevos.length ? 450 : 0);
  if (nuevos.length) { if (ruta()[0] === 'revisar') pintar(); else ir('revisar'); if (repetidos.length) avisar(`${n_docs(repetidos.length)} ya estaba${repetidos.length > 1 ? 'n' : ''} en la carpeta`); }
  else { pintar(); if (respaldo !== null) avisar(respaldo, null, null, 7000); else if (repetidos.length) avisar('Ya estaba en la carpeta', 'Ver', () => ir('d/' + repetidos[0].id)); }
}
async function restaurar(z, idx, paso) {
  const b = JSON.parse(await (await idx.leer()).text()), txt = v => String(v ?? ''), cuenta = {n: 0, act: 0, ret: 0}, mapa = {}, tocadas = new Set();
  for (const c of b.cats || []) if (!cats.some(x => x.id === c.id)) { const x = {id: txt(c.id), nombre: txt(c.nombre), claves: txt(c.claves), area: txt(c.area), orden: cats.length, pend: !!CON}; cats.push(x); await escribir([['cats', x]]); }
  let crudos = new Map((await todos('docs')).map(d => [d.id, d]));
  for (const a of [...(b.areas || [])].sort((x, y) => !!x.padre - !!y.padre)) {
    const cl = a.clave && {kid: txt(a.clave.kid), salt: txt(a.clave.salt), iter: Math.min(Math.max(+a.clave.iter || 0, 1e5), 5e6), dek: txt(a.clave.dek), mod: +a.clave.mod || 0};
    const nueva = async (id, nombre) => { const x = {id, nombre, color: COLORES.includes(a.color) ? a.color : COLORES[6], orden: areas.length, clave: cl || null, padre: area(mapa[a.padre] || a.padre) ? mapa[a.padre] || a.padre : '', pend: !!CON}; areas.push(x); ordenarAreas(); await escribir([['areas', x]]); return id; };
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
      const {fav, visto, rec, nuevo, reemplaza, srvMod, srvArch, pend, nov, ...m} = d, meta = ids ? m : d;
      if (d.sec) {
        const ruta = `Con clave/${d.id}.bin`, rutaTexto = `Con clave/${d.id}.texto.bin`, t = await leer('textos', d.id);
        items.push({nombre: ruta, blob: x.sec, crc: crc32(new Uint8Array(await x.sec.arrayBuffer()))}); if (t?.sec) items.push({nombre: rutaTexto, blob: new Blob([t.sec]), crc: crc32(t.sec)});
        lista.push({...meta, sec: b64(d.sec), ruta, rutaTexto}); continue;
      }
      if (a?.clave) throw new Error(`Abre primero «${a.nombre}» con su clave y vuelve a intentarlo.`);
      const e = ext(d.archivo), base = [...(a ? [esDepto(a) && cima(a).nombre, a.nombre].filter(Boolean) : ['Sin área']), cat(d.cat).nombre, d.titulo].map(seguro).join('/'); let ruta = base + (e ? '.' + e : ''), i = 2;
      while (usados.has(norm(ruta))) ruta = `${base} (${i++})${e ? '.' + e : ''}`;
      const t = textos.get(d.id); usados.add(norm(ruta)); items.push({nombre: ruta, blob: x, crc: d.crc}); lista.push({...meta, ruta, texto: t && {paginas: t.paginas, medidas: t.medidas}});
    }
    if (!aj.origen) await ajustar('origen', uid());
    const env = areas.filter(a => !ids || ids.includes(a.id)), j = new TextEncoder().encode(JSON.stringify({app: 'carpeta-terreno', formato: 2, tipo: ids ? 'envio' : 'respaldo', origen: aj.origen, fecha: new Date().toISOString(), cats, areas: env, docs: lista}));
    items.push({nombre: 'carpeta.json', blob: new Blob([j]), crc: crc32(j)});
    if (items.reduce((a, x) => a + x.blob.size, 0) > 3.9e9) throw new Error('Supera los 4 GB. Envía menos áreas.');
    const f = new File([armarZip(items)], seguro(ids ? (env.length < 3 ? env.map(a => a.nombre).join(' y ') : env.length + ' áreas') + ' ' + hoy() : 'Respaldo Control Documental WF ' + hoy()) + '.zip', {type: 'application/zip'});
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
const marcaDe = d => [d.sol ? 'BORRADOR SIN APROBAR' : 'COPIA NO CONTROLADA', d.codigo, d.version && 'Rev. ' + d.version, d.vence && 'Vence ' + fecha(d.vence), `Obtenida el ${new Date().toLocaleString('es-CL', {dateStyle: 'short', timeStyle: 'short', hour12: false})}${miNombre() ? ' por ' + miNombre() : ''}`];
async function conSello(b, partes, fuerte) { await cargarScript('pdf-lib.min.js'); const {sellar} = await import('./reportes.js'); return sellar(b, partes, fuerte); }
async function compartirDoc(d) {
  let b = await leerArchivo(d), sin = d.tipo !== 'pdf'; const e = ext(d.archivo);
  if (d.tipo === 'pdf') try { b = await conSello(b, marcaDe(d), d.sol ? 'BORRADOR' : ''); } catch (x) { console.warn(x); sin = true; }
  const f = new File([b], nombreSeguro(d.titulo) + (e ? '.' + e : ''), {type: b.type});
  if (sin) return abrirHoja(el('h2', {}, 'Sale sin sello'), el('p', {}, d.tipo === 'pdf' ? 'Este PDF está protegido y no se le puede poner «Copia no controlada».' : 'El sello «Copia no controlada» solo se pone en archivos PDF.'), el('div.pila', {}, el('button.btn.pri', {onclick: () => { cerrarHoja(); entregar(f, true); }}, 'Compartir igual'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
  // El sello toma un momento y el teléfono exige un toque nuevo para abrir el menú de compartir
  abrirHoja(el('h2', {}, 'Copia lista'), el('p.sec', {}, 'Lleva al pie: ' + marcaDe(d).filter(Boolean).join(', ') + '.'), el('div.pila', {}, el('button.btn.pri', {onclick: () => { cerrarHoja(); entregar(f, true); }}, 'Compartir o guardar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}

/* ---------- ajustes ---------- */
const aj = {tema: await leer('ajustes', 'tema') || 'auto', modo: await leer('ajustes', 'modo') || 'auto', respaldo: await leer('ajustes', 'respaldo') || 0, origen: await leer('ajustes', 'origen')};
const ajustar = (k, v) => { aj[k] = v; return escribir([['ajustes', v, k]]); };
const ponerTema = () => aj.tema === 'auto' ? delete document.documentElement.dataset.tema : document.documentElement.dataset.tema = aj.tema;
ponerTema();

/* ---------- vista de celular o de computador ---------- */
// Los datos y las pantallas son los mismos; cambia cómo ocupan el espacio. En automático depende del ancho de la ventana.
const metaVista = $('meta[name=viewport]'), VISTA_NORMAL = metaVista.content, ANCHO_PC = 960;
const enPc = () => document.documentElement.dataset.modo === 'pc';
const cabePc = () => (metaVista.content === VISTA_NORMAL ? innerWidth : screen.width) >= ANCHO_PC && Math.min(screen.width, screen.height) >= 600; // un celular acostado sigue siendo celular
function ponerModo() {
  const cabe = cabePc(), pc = aj.modo === 'pc' || (aj.modo === 'auto' && cabe);
  metaVista.content = pc && screen.width < ANCHO_PC ? 'width=1180,viewport-fit=cover' : VISTA_NORMAL; // en un celular se ve completa, reducida, y se puede acercar
  document.documentElement.dataset.modo = pc ? 'pc' : 'celular';
}
ponerModo();
async function cambiarModo(m) { // sin indicar cuál, pasa a la otra
  const cabe = cabePc(); m ||= enPc() ? 'celular' : 'pc'; await ajustar('modo', m); ponerModo(); repintarModo();
  if (m === 'pc' && !cabe) avisar('Vista de computador. Acerca con dos dedos si se ve pequeña.', null, null, 6000);
}
function repintarModo() { if (ruta()[0] === 'd' && ruta()[1]) { anotarPaso([...pila.slice(0, -1), `d/${ruta()[1]}/${pagActual || 1}`]); pedida = location.hash; } pintar(); }
addEventListener('resize', () => { if (aj.modo !== 'auto') return; const antes = enPc(); ponerModo(); if (enPc() !== antes) repintarModo(); });

/* ---------- búsqueda ---------- */
function buscar(q) {
  const w = norm(q).split(/\s+/).filter(Boolean); if (!w.length) return [];
  const res = [];
  for (const d of docs) {
    const t = norm(d.titulo), m = norm([nombreLargo(d.area), cat(d.cat).nombre, d.mina, d.lugar, d.notas, d.version && 'rev ' + d.version, d.archivo].join(' ')), pg = d._n ??= (textos.get(d.id)?.paginas || []).map(norm);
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
function botonFav(d) {
  const fav = el('button.ico.fav', {'aria-label': 'Dejar a mano', 'aria-pressed': String(d.fav), onclick: async () => { d.fav = !d.fav; fav.setAttribute('aria-pressed', String(d.fav)); await guardar(d); avisar(d.fav ? 'Quedó a mano en el inicio' : 'Ya no está a mano'); }}, ico('estrella'));
  return fav;
}
function filaDoc(d, r, conArea) {
  const fav = botonFav(d);
  return el('li', {}, el('a', {href: '#d/' + d.id + (r?.pag > 0 ? '/' + (r.pag + 1) : '')}, mini(d), el('span', {}, el('span.tit', {}, r ? resaltar(d.titulo, r.w) : d.titulo),
    el('span.datos', {}, d.sol && el('span.nov' + (d.sol === 'rechazado' ? '.pl' : '.rv'), {}, d.sol === 'rechazado' ? 'Rechazado' : 'En revisión'), faltaLeer(d) && el('span.nov.pl', {}, 'Por leer'), d.nov && el('span.nov', {}, d.nov), d.codigo && !norm(d.titulo).includes(norm(d.codigo)) && el('span', {}, d.codigo), el('span', {}, sello(d)), conArea && [el('span', {}, area(d.area)?.nombre || 'Sin área'), el('span', {}, cat(d.cat).nombre)], d.version && el('span', {}, 'Rev. ' + d.version), d.mina && el('span', {}, d.mina), d.lugar && el('span', {}, d.lugar), d.vence && el('span' + (vencido(d) ? '.mal' : ''), {}, (esExterno(d) ? vencido(d) ? 'Rigió hasta el ' : 'Rige hasta el ' : vencido(d) ? 'Vencido el ' : 'Vence el ') + fecha(d.vence))),
    r && fragmento(r))), fav);
}
const estadoVence = d => vencido(d) ? el('span.luz.roja', {}, esExterno(d) ? 'Ya no rige' : 'Vencido') : d.vence && estadoDe(d.vence, d.sol, esExterno(d) ? diasTipo(d.cat) : 0) === 'Por vencer' ? luz('Por vencer') : null;
function tabla(clase, cols, filas) { // filas: {titulo} separa grupos; {celdas, ir | alTocar, clase}
  const c = f => f.ir ? el('a', {href: f.ir}, f.celdas[0]) : f.alTocar ? el('button', {onclick: f.alTocar}, f.celdas[0]) : f.celdas[0];
  return el('div.tablon', {}, el('table.' + clase, {}, el('thead', {}, el('tr', {}, cols.map(t => el('th', {scope: 'col'}, t)))), el('tbody', {}, filas.map(f => f.titulo ? el('tr.grupo', {}, el('th', {colspan: cols.length, scope: 'colgroup'}, f.titulo)) :
    el('tr' + (f.ir || f.alTocar ? '.toca' : '') + (f.clase ? '.' + f.clase : ''), {onclick: f.ir || f.alTocar ? e => { if (!e.target.closest('a,button') && !getSelection().toString()) e.currentTarget.querySelector('td a,td button').click(); } : null}, f.celdas.map((x, i) => el('td', {}, i ? x : c(f))))))));
}
function tablaDocs(grupos) {
  const l = grupos.flatMap(g => g[1]), hay = k => l.some(d => d[k]), cols = [['Documento'], ['Código', 'codigo'], ['Rev.', 'version'], ['Mina', 'mina'], ['Labor', 'lugar'], ['Formato'], ['Vence', 'vence'], ['']].filter(c => !c[1] || hay(c[1]));
  return tabla('t-docs', cols.map(c => c[0]), grupos.flatMap(([t, x]) => [grupos.length > 1 && {titulo: `${t} (${x.length})`}, ...x.map(d => ({ir: '#d/' + d.id, celdas: cols.map(([n, k]) => n === 'Documento' ? [mini(d), el('span', {}, el('b', {}, d.titulo), el('span.datos', {}, d.sol && el('span.nov' + (d.sol === 'rechazado' ? '.pl' : '.rv'), {}, d.sol === 'rechazado' ? 'Rechazado' : 'En revisión'), faltaLeer(d) && el('span.nov.pl', {}, 'Por leer'), d.nov && el('span.nov', {}, d.nov)))] : n === 'Formato' ? sello(d) : k === 'vence' ? d.vence ? [fecha(d.vence), ' ', estadoVence(d)] : '' : k ? d[k] || '' : botonFav(d))}))]).filter(Boolean));
}
const listaDocs = (grupos, conArea) => enPc() ? [tablaDocs(grupos)] : grupos.flatMap(([t, x]) => [el('h2', {}, t), el('ul.docs', {}, x.map(d => filaDoc(d, null, conArea)))]);
const volver = () => { if (pila.length > 1) { propio = true; history.back(); } else ir('', true); }; // sube un nivel
const cabecera = (t, ...der) => el('div.cab', {}, boton('atras', 'Volver', volver), el('h1', {}, t), ...der);

/* ---------- vistas ---------- */
let q = '';
const logo = () => el('img.logo', {src: 'logo.png', alt: 'Worldfine Ingeniería y Geofísica', width: 605, height: 190});
// La onda del logo: en reposo es la firma del encabezado, al descargar es la barra de avance
function traza() {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), y = [0, 0, 0, 1, -1, 2, -3, 2, -6, 9, -14, 11, -5, 15, -17, 12, -8, 5, -10, 13, -7, 4, -3, 5, -4, 2, -1, 1, 0, 0, 0], d = 'M0 20' + y.map((v, i) => `L${100 + i * 5.4} ${20 + v}`).join('') + 'L400 20';
  s.setAttribute('viewBox', '0 0 400 40'); s.setAttribute('class', 'traza' + (primeraVista ? ' dibuja' : '')); s.setAttribute('aria-hidden', 'true');
  for (const c of ['base', 'luz']) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', 100); p.setAttribute('class', c); s.append(p); }
  return s;
}
let primeraVista = true;
const saludo = () => { const h = new Date().getHours(), n = (CON && ses?.perfil?.nombre || '').trim().split(/\s+/)[0]; return n ? `${h < 6 || h >= 20 ? 'Buenas noches' : h < 12 ? 'Buenos días' : 'Buenas tardes'}, ${n}` : 'Control Documental WF'; };
function fichaArea(a) { // carpeta con tantas hojas como documentos tenga (hasta 3)
  const suyas = idsDe(a.id), l = docs.filter(d => suyas.includes(d.area)).sort((x, y) => (y.mod || 0) - (x.mod || 0)), ab = abierta(a), falta = sinBajar(a.id), n = ab && !falta ? l.length : 0, nov = l.filter(d => d.nov).length;
  return el('button.sep' + (!ab || falta ? '.fuera' : n ? '' : '.nada'), {style: tono(a), 'data-area': a.id, onclick: e => { if (ruta()[0] !== 'a') e.currentTarget.style.viewTransitionName = 'area'; ir('a/' + a.id); }},
    el('span.atras'), Array.from({length: Math.min(3, n)}, (_, i) => el('i', {style: {'--i': i}})),
    el('span.frente', {}, el('span.ceja', {}, a.nombre), el('span.pie', {}, !ab ? [ico('candado'), 'Con clave'] : falta ? [ico('nube'), 'Descargar ' + peso(falta.bytes)] : n ? [el('b', {}, String(n)), n === 1 ? 'documento' : 'documentos', a.restringida && ico('candado')] : 'Sin documentos')),
    nov > 0 && el('span.globo', {'aria-label': `${nov} por ver`}, String(nov)));
}
function accesos() {
  const orden = ['emergencia', 'checklist', 'fortificacion', 'procedimientos'], l = cats.filter(c => docs.some(d => d.cat === c.id && d.area)).sort((a, b) => (orden.indexOf(a.id) + 1 || 9) - (orden.indexOf(b.id) + 1 || 9));
  const ct = (cfg('contactos').length > 0 || puedeEditar()) && el('a', {href: '#contactos'}, el('span', {}, ico('radio')), 'Radio y contactos');
  const cd = CON && (controla() || supervisa()) && el('a', {href: '#control'}, el('span', {}, icoTipo('seguridad')), 'Control');
  const cm = conFlota() && (flota().length > 0 || gestionaFlota()) && el('a', {href: '#camionetas'}, el('span', {}, ico('camioneta')), 'Camionetas');
  return (l.length > 0 || ct || cm) && el('div.accesos', {}, l.map(c => { const x = docs.filter(d => d.cat === c.id && d.area); return el('a' + (c.id === 'emergencia' ? '.sos' : ''), {href: x.length === 1 ? '#d/' + x[0].id : '#t/' + c.id}, el('span', {}, icoTipo(c.id)), c.id === 'emergencia' ? 'Emergencia' : c.id === 'fortificacion' ? 'Fortificación' : c.id === 'transito' ? 'Tránsito' : c.nombre); }).reduce((a, x, i) => { a.push(x); if (i === (l[0]?.id === 'emergencia' ? 0 : -1)) a.push(ct, cm, cd); return a; }, l[0]?.id === 'emergencia' ? [] : [ct, cm, cd]));
}
function vTipo(id) {
  const c = cats.find(c => c.id === id), l = docs.filter(d => d.cat === id && d.area); if (!c || !l.length) return ir('', true);
  vista.append(el('div.banda', {}, cabecera(c.nombre)), ...listaDocs(areas.map(a => [nombreLargo(a.id), l.filter(d => d.area === a.id).sort((x, y) => x.titulo.localeCompare(y.titulo, 'es', {numeric: true}))]).filter(g => g[1].length)));
}
function vInicio() {
  const cuerpo = el('div', {});
  const borrar = boton('cerrar', 'Borrar búsqueda', () => { q = entrada.value = ''; pinta(); entrada.focus(); });
  const entrada = el('input', {type: 'search', id: 'q', placeholder: 'Buscar en todos los documentos', 'aria-label': 'Buscar en todos los documentos', enterkeyhint: 'search', autocomplete: 'off', oninput: () => { q = entrada.value; pinta(); }, onkeydown: e => e.key === 'Enter' && entrada.blur()});
  entrada.value = q;
  const pinta = () => { borrar.hidden = !q; cuerpo.replaceChildren(...(q.trim().length > 1 ? resultados() : portada())); };
  const resultados = () => { const r = buscar(q); return r.length ? [el('h2', {}, n_docs(r.length)), el('ul.docs', {}, r.slice(0, 60).map(x => filaDoc(x.d, x, true)))] : [el('div.vacio', {}, el('h2', {}, 'Nada con esas palabras'), el('p', {}, 'Prueba con menos palabras o con el nombre de la labor.'), areas.some(a => sinBajar(a.id)) && el('p.sec', {}, 'Solo se busca en las áreas descargadas en este teléfono.'), areas.some(a => !abierta(a)) && el('p.sec', {}, 'Las áreas cerradas con clave no se incluyen.'), docs.some(d => d.sinTexto || d.tipo === 'img') && el('p.sec', {}, 'Hay fotos o PDF escaneados sin texto reconocido: esos solo se encuentran por título, lugar o notas.'))]; };
  const portada = () => {
    const nuevos = docs.filter(d => d.nuevo).length, favs = docs.filter(d => d.fav).sort((a, b) => b.visto - a.visto), rec = docs.filter(d => d.visto && !d.fav).sort((a, b) => b.visto - a.visto).slice(0, 5), venc = docs.filter(vencido).length, novs = docs.filter(d => d.nov).sort((a, b) => (b.mod || 0) - (a.mod || 0));
    const seguimiento = [tarjetaMina(), tarjetaCam(), invitaAvisos(), tarjetaTerreno(), porConfirmar().length > 0 && el('a.linea.aten', {href: '#porleer'}, `Confirma la lectura de ${n_docs(porConfirmar().length)}`, ico('sigue'))], aMano = favs.length > 0 && [el('h2', {}, 'A mano'), el('div.mano', {}, favs.map(d => el('a', {href: '#d/' + d.id}, mini(d), el('span', {}, d.titulo))))], recientes = rec.length > 0 && [el('h2', {}, 'Abiertos hace poco'), el('ul.docs', {}, rec.map(d => filaDoc(d, null, true)))];
    const l = [
      CON && lineaSinc('botones'), avisosControl(),
      !docs.length && puedeEditar() && el('div.vacio', {}, el('h2', {}, 'Carga tus primeros documentos'), el('p', {}, 'Elige varios a la vez: PDF, Word, Excel, fotos o un ZIP con carpetas. Se ordenan solos y quedan en el teléfono.'), el('button.btn.pri.todo', {onclick: hojaCargar}, 'Cargar documentos')),
      nuevos > 0 && el('a.linea', {href: '#revisar'}, `Revisar ${n_docs(nuevos)} por ordenar`, ico('sigue')),
      venc > 0 && el('a.linea.mal', {href: '#vencidos'}, `${n_docs(venc)} con fecha vencida`, ico('sigue')),
      !enPc() && seguimiento, accesos(),
      novs.length > 0 && [el('div.titulo', {}, el('h2', {}, 'Novedades'), el('button', {onclick: async () => { for (const d of novs) { delete d.nov; await guardar(d); } pinta(); }}, 'Marcar como vistas')), el('ul.docs', {}, novs.slice(0, 4).map(d => filaDoc(d, null, true))), novs.length > 4 && el('p.sec.chico', {style: {'margin-top': '10px'}}, `y ${novs.length - 4} más en sus áreas`)],
      !enPc() && aMano,
      el('h2', {}, 'Para todos'), el('div.seps.una', {}, altas().filter(a => a.id === 'comunes').map(fichaArea)), el('h2', {}, 'Áreas'), el('div.seps', {}, altas().filter(a => a.id !== 'comunes').map(fichaArea)),
      !enPc() && recientes
    ].flat(9).filter(Boolean), lado = enPc() ? [seguimiento, aMano, recientes].flat(9).filter(Boolean) : [];
    return enPc() ? [el('div.dosc', {}, el('div', {}, l), el('aside', {'aria-label': 'Seguimiento'}, lado))] : l;
  };
  const caja = el('div.busca', {}, ico('lupa'), entrada, borrar), azul = el('div.azul', {}, el('div.hola', {}, el('h1', {}, saludo()), CON && lineaSinc('texto')), traza(), caja);
  vista.append(el('div.marca', {}, logo(), !enPc() && el('button.modo', {onclick: () => cambiarModo()}, ico('pc'), 'Vista PC')), azul, cuerpo); pinta(); azul.style.top = 10 - caja.offsetTop + 'px';
  if (primeraVista) { document.body.classList.add('llegada'); setTimeout(() => document.body.classList.remove('llegada'), 1400); primeraVista = false; }
  if (CON) estadoSinc();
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
  const deptos = hijos(id), l = docs.filter(d => d.area === id), grupos = cats.map(c => [c, l.filter(d => d.cat === c.id || (c.id === 'otros' && !cats.some(x => x.id === d.cat))).sort((x, y) => x.titulo.localeCompare(y.titulo, 'es', {numeric: true}))]).filter(g => g[1].length);
  if (!grupos.some(g => g[0].id === filtroCat)) filtroCat = '';
  const fila = el('div.chips', {}), cuerpo = el('div', {});
  const pinta = () => {
    fila.replaceChildren(...[['', 'Todos', l.length], ...grupos.map(([c, x]) => [c.id, c.nombre, x.length])].map(([k, n, x]) => el('button.chip', {'aria-pressed': String(filtroCat === k), onclick: () => { filtroCat = k; const s = fila.scrollLeft; pinta(); fila.scrollLeft = s; }}, `${n} ${x}`)));
    cuerpo.replaceChildren(...listaDocs(grupos.filter(g => !filtroCat || g[0].id === filtroCat).map(([c, x]) => [c.nombre, x])));
  };
  vista.append(el('div.banda', {style: tono(a)}, cabecera(a.nombre, a.clave && boton('candado', 'Cerrar área con clave', () => { cerrarArea(a); ir('', true); avisar(a.nombre + ' quedó cerrada'); }), puedeEditar() && boton('mas', 'Opciones del área', () => hojaArea(a))), esDepto(a) && el('a.arriba', {href: '#a/' + a.padre}, cima(a).nombre), !deptos.length && grupos.length > 1 && fila));
  if (CON || salidas.some(s => idsDe(id).includes(s.area))) vista.append(el('a.linea', {href: supervisa() ? '#registros/' + id : '#terreno'}, 'Registros de terreno', ico('sigue')));
  const falta = sinBajar(id);
  if (deptos.length) {
    vista.append(el('h2', {}, 'Departamentos'), el('div.seps', {}, deptos.map(fichaArea)));
    if (falta) return vista.append(el('div.vacio', {style: {'margin-top': '22px'}}, el('p', {}, `Tiene ${n_docs(falta.n)} que no están en este teléfono.`), el('button.btn.pri.todo', {onclick: () => bajarArea(id)}, `Descargar todo ${peso(falta.bytes)}`)), lineaSinc());
    if (l.length) { pinta(); vista.append(el('h2', {}, 'Para toda el área'), grupos.length > 1 && fila, cuerpo); }
    if (puedeEditar()) vista.append(el('button.btn.todo', {style: {'margin-top': '22px'}, onclick: hojaCargar}, 'Cargar algo para toda el área'));
    return;
  }
  if (l.length) { pinta(); vista.append(cuerpo); }
  else if (falta) vista.append(el('div.vacio', {}, el('h2', {}, 'No está en este teléfono'), el('p', {}, `Tiene ${n_docs(falta.n)}. Al descargarla la verás sin señal y se mantendrá al día.`), el('button.btn.pri.todo', {onclick: () => bajarArea(id)}, `Descargar ${peso(falta.bytes)}`)), lineaSinc());
  else vista.append(el('div.vacio', {}, el('h2', {}, 'Aún no hay documentos'), el('p', {}, !puedeEditar() ? 'Cuando se publiquen aparecerán aquí.' : a.id === 'comunes' ? 'Sube aquí lo que usan todas las áreas: planes de tránsito, cartilla de evacuación, teléfonos de emergencia.' : `Lo que cargues desde aquí queda en ${a.nombre}.`), puedeEditar() && el('button.btn.pri.todo', {onclick: hojaCargar}, 'Cargar aquí')));
}
function vVencidos() { const l = docs.filter(vencido).sort((a, b) => a.vence.localeCompare(b.vence)); vista.append(cabecera('Fecha vencida'), l.length ? el('ul.docs', {}, l.map(d => filaDoc(d, null, true))) : el('p.sec', {}, 'No hay documentos vencidos.')); }
const opArbol = (sel, toda = 'para toda el área', cierra) => altas().map(a => { const o = (x, t) => el('option', {value: x.id, selected: x.id === sel, disabled: cierra && !abierta(x)}, t + (cierra && !abierta(x) ? ' (con clave)' : '')), h = hijos(a.id); return h.length ? el('optgroup', {label: a.nombre}, h.map(x => o(x, x.nombre)), o(a, `${a.nombre}, ${toda}`)) : o(a, a.nombre); });
const opArea = sel => [!area(sel) && el('option', {value: '', selected: true}, 'Elige área o departamento'), opArbol(sel, undefined, true)];
const opciones = sel => cats.map(c => el('option', {value: c.id, selected: c.id === sel}, c.nombre));
const elegidas = new Map(); // área elegida mientras se revisa, por si abre un documento y vuelve
function vRevisar() {
  const l = docs.filter(d => d.nuevo);
  if (!l.length) return ir('', true);
  const selArea = [], filas = l.map(d => {
    const t = el('input.campo', {value: d.titulo, 'aria-label': 'Título', onchange: () => { d.titulo = t.value.trim() || d.titulo; guardar(d, true); }});
    const s = el('select.campo', {'aria-label': 'Tipo de documento', onchange: () => { d.cat = s.value; ponerOrigen(d); guardar(d, true); detalle(); }}, opciones(d.cat));
    const ar = el('select.campo', {'aria-label': 'Área', onchange: () => elegidas.set(d.id, ar.value)}, opArea(elegidas.get(d.id) || d.area)); selArea.push(ar); d._ar = ar;
    const prev = docs.find(o => o.id === d.reemplaza), ck = prev && el('input', {type: 'checkbox', checked: esExterno(d) && !!d.lugar && d.lugar === prev.lugar, onchange: () => detalle()}), mas = el('div', {});
    if (ck) d._ck = ck;
    const cp = (k, n, at = {}) => el('label.c', {}, n, (() => { const i = el('input', {type: 'text', value: d[k] || '', autocomplete: 'off', ...at, onchange: () => { d[k] = i.value.trim(); if (k === 'emitido' && esExterno(d) && diasTipo(d.cat) && d.emitido) { d.vence = enDias(d.emitido, diasTipo(d.cat)); detalle(); } guardar(d, true); }}); return i; })());
    const detalle = () => { const x = esExterno(d), o = el('select', {onchange: () => { d.origen = o.value; if (o.value === 'externo') d.emitido ||= hoy(); guardar(d, true); detalle(); }}, [['interno', 'Worldfine'], ['externo', 'Mandante']].map(([v, n]) => el('option', {value: v, selected: (v === 'externo') === x}, n)));
      mas.replaceChildren(el('div.dos.apr', {}, el('label.c', {}, 'Lo entrega', o), x ? cp('lugar', 'Labor o nivel') : cp('codigo', 'Código', {placeholder: 'PR-GEO-012'}), x ? [cp('emitido', 'Fecha', {type: 'date'}), cp('vence', 'Rige hasta', {type: 'date'})] : [cp('version', 'Revisión'), cp('emitido', 'Fecha', {type: 'date'})]), ck?.checked && !x ? cp('motivo', 'Qué cambió') : ''); }; detalle();
    return el('div.rev', {}, mini(d), el('div', {}, t, ar, s, prev && el('label.ck', {}, ck, `Es la versión nueva de «${prev.titulo}»${prev.version ? ' (Rev. ' + prev.version + ')' : ''}${prev.emitido ? ' del ' + fecha(prev.emitido) : ''}. La anterior queda obsoleta.`), mas,
      d.orig && el('p.chico.sec', {}, 'Convertido a PDF. ', el('button.enl', {type: 'button', onclick: () => ir('d/' + d.id)}, 'Ver cómo quedó')),
      d.fallo && el('p.chico.mal', {}, 'No se pudo leer por dentro. Queda guardado, pero puede estar dañado o tener clave.'), (d.sinTexto || d.tipo === 'img') && !d.ocr && el('p.chico.sec', {'data-ocr': d.id}, 'Es una imagen: se está leyendo su texto.')));
  });
  const todosA = l.length > 1 && el('select', {onchange: () => { if (todosA.value) for (const [i, x] of selArea.entries()) { x.value = todosA.value; elegidas.set(l[i].id, x.value); } }}, el('option', {value: ''}, 'Elegir uno por uno'), opArea('').slice(1));
  const pedir1 = el('input', {type: 'checkbox'}), avance = el('p.chico.sec', {role: 'status', style: {'margin-top': '10px'}});
  const im = l.filter(d => porLeerTexto().includes(d)); if (im.length) setTimeout(() => ocrPendientes(im, (t, d, fin) => { if (t) { avance.textContent = t; } if (d) { const n = document.querySelector(`[data-ocr="${d.id}"]`); if (n) { n.textContent = d.sinTexto || !textos.get(d.id)?.paginas?.join('') ? 'Sin texto reconocible: se busca solo por título.' : 'Texto reconocido: se puede buscar por dentro.'; const f = l.indexOf(d), s = filas[f]?.querySelector('select[aria-label="Tipo de documento"]'); if (s) s.value = d.cat; } } }), 60);
  vista.append(cabecera('Revisa el orden'), el('p.sec', {}, 'Así quedaron clasificados. Corrige lo que no calce.'), todosA && el('label.c', {}, 'Poner todos en el área', todosA), CON && el('label.op', {}, pedir1, el('span', {}, 'Pedir «Leí y entendí»', el('span.sec', {}, 'Cada persona deberá confirmar que los leyó'))), avance, ...filas,
    el('button.btn.pri.todo', {style: {'margin-top': '20px'}, onclick: async e => {
      const falta = selArea.filter(x => !x.value); selArea.forEach(x => x.toggleAttribute('data-falta', !x.value));
      if (falta.length) { falta[0].scrollIntoView({block: 'center'}); return avisar(falta.length === 1 ? 'Falta elegir el área de un documento' : `Falta elegir el área de ${falta.length} documentos`); }
      e.currentTarget.disabled = true;
      for (const d of l) {
        const ck = d._ck?.checked, o = ck && docs.find(x => x.id === d.reemplaza), id = d._ar.value; delete d._ck; delete d._ar; delete d.reemplaza; d.nuevo = false; if (pedir1.checked) d.confirmar = true;
        if (!o) { await mover(d, id); continue; }
        // Versión nueva: toma el lugar de la anterior para que el historial quede en un solo documento
        const {_n, ...v} = d, b = await leerArchivo(d), tx = {...(textos.get(d.id) || {paginas: [], medidas: null}), id: o.id};
        const y = {...v, id: o.id, area: id, fav: o.fav, srvMod: o.srvMod, srvArch: o.srvArch, confirmar: d.confirmar || !!o.confirmar, notas: d.notas || o.notas, mina: d.mina || o.mina, lugar: d.lugar || o.lugar, codigo: d.codigo || o.codigo || '', responsable: d.responsable || o.responsable || '', mod: Date.now(), pend: !!CON};
        await escribir(await ops(y, b, tx)); await escribir(['docs', 'archivos', 'textos'].map(s => [s, null, d.id])); docs = docs.filter(x => x !== o && x !== d); docs.push(y); textos.delete(d.id); textos.set(o.id, tx);
      }
      ir('', true); avisar('Listo, quedaron ordenados');
    }}, 'Confirmar orden'));
}
const contexto = () => { const [v, id] = ruta(), a = v === 'a' && area(id); return a && abierta(a) ? a : null; };
function hojaCargar() {
  const a = contexto(); destino = a?.id || '';
  abrirHoja(el('h2', {}, 'Cargar documentos'), el('p.sec', {}, 'PDF, Word, Excel, PowerPoint, fotos o un ZIP. Lo que no sea PDF se convierte a PDF al cargarlo. También sirve para abrir un respaldo o un envío que te mandaron.'), a && el('p', {}, `Quedarán en ${a.nombre}.`),
    el('div.pila', {}, el('button.btn.pri', {onclick: () => { cerrarHoja(); $('#in-archivos').click(); }}, 'Elegir archivos'), el('button.btn', {onclick: () => { cerrarHoja(); $('#in-foto').click(); }}, 'Tomar foto de un papel')));
}
function hojaDoc(d) {
  if (!puedeEditar()) return abrirHoja(el('h2', {}, d.titulo), el('dl.ficha', {}, [['Código', d.codigo], ['Área', nombreLargo(d.area)], ['Tipo', cat(d.cat).nombre], ['Lo entrega', esExterno(d) ? 'Empresa mandante' : 'Worldfine'], ['Revisión', d.version], ['Fecha', fecha(d.emitido)], ['Aprobó', d.aprob?.aprobo && `${d.aprob.aprobo}, ${momento(d.aprob.fecha)}`], ['Responsable', d.responsable], ['Mina', d.mina], ['Labor o nivel', d.lugar], ['Vence el', fecha(d.vence)], ['Notas', d.notas]].filter(x => x[1]).map(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])),
    el('div.pila', {}, CON && el('button.btn', {onclick: () => hojaObservar(d, pagActual)}, 'Reportar un problema'), esApr() && el('button.btn', {onclick: () => { cerrarHoja(); ir('historial/' + d.id); }}, 'Historial de versiones'), el('button.btn', {onclick: () => { cerrarHoja(); compartirDoc(d); }}, 'Compartir o abrir con otra app'), el('button.btn', {onclick: cerrarHoja}, 'Cerrar')));
  const c = {}, campo = (k, nombre, at = {}) => el('label.c', {}, nombre, c[k] = el('input', {type: 'text', value: d[k] || '', autocomplete: 'off', ...at}));
  const usados = [...new Set(['Mina Santos', 'Candelaria Norte', 'Candelaria Sur', ...docs.map(x => x.mina).filter(Boolean)])];
  c.cat = el('select', {}, opciones(d.cat)); const ar = el('select', {}, opArea(d.area)); c.notas = el('textarea', {rows: 3}); c.origen = el('select', {}, [['interno', 'Worldfine'], ['externo', 'Empresa mandante']].map(([v, n]) => el('option', {value: v, selected: (v === 'externo') === esExterno(d)}, n))); const cambio = d.pend && d.srvArch && d.srvArch.hash !== d.hash; const conf = el('input', {type: 'checkbox', checked: !!d.confirmar}); c.notas.value = d.notas || '';
  abrirHoja(el('h2', {}, 'Datos del documento'), d.sol === 'revision' && el('p.sec', {}, 'Está en revisión: los demás siguen viendo la versión vigente.'), d.sol === 'rechazado' && el('p.mal', {}, 'Devuelto por ' + (d.comentario || '')), cambio && campo('motivo', 'Qué cambió en esta versión'), campo('titulo', 'Título'), el('div.dos', {}, campo('codigo', 'Código'), el('label.c', {}, 'Lo entrega', c.origen)), el('label.c', {}, 'Área', ar), el('label.c', {}, 'Tipo de documento', c.cat),
    el('div.dos', {}, campo('mina', 'Mina', {list: 'minas'}), campo('lugar', 'Labor o nivel'), campo('version', 'Revisión'), campo('emitido', 'Fecha del documento', {type: 'date'}), campo('vence', 'Vence o rige hasta', {type: 'date'}), campo('responsable', 'Responsable')), el('datalist', {id: 'minas'}, usados.map(m => el('option', {value: m}))),
    el('label.c', {}, 'Notas', c.notas), CON && el('label.op', {}, conf, el('span', {}, 'Pedir «Leí y entendí»', el('span.sec', {}, 'Cada persona debe confirmar esta versión'))), el('p.chico.sec', {style: {'margin-top': '12px'}}, `${d.archivo}, ${peso(d.tam)}. Cargado el ${new Date(d.creado).toLocaleDateString('es-CL')}.`),
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { for (const k in c) d[k] = c[k].value.trim(); d.titulo ||= titulo(d.archivo); if (CON) d.confirmar = conf.checked; delete d._n; await mover(d, ar.value); cerrarHoja(); pintar(); avisar('Datos guardados'); }}, 'Guardar datos'),
      d.sol === 'rechazado' && el('button.btn', {onclick: async () => { cerrarHoja(); if (!d.srvArch) return eliminar(d); Object.assign(d, {srvMod: 'x', pend: false}); await guardar(d); avisar('Recuperando la versión vigente…'); sincronizar(true); }}, d.srvArch ? 'Volver a la versión vigente' : 'Descartar documento'), CON && el('button.btn', {onclick: () => hojaObservar(d, pagActual)}, 'Reportar un problema'), CON && (d.srvMod || d.sol) && el('button.btn', {onclick: () => { cerrarHoja(); ir('historial/' + d.id); }}, 'Historial de versiones'),
      CON && d.confirmar && d.srvMod && el('button.btn', {onclick: () => { cerrarHoja(); ir('lecturas/' + d.id); }}, 'Ver quién lo leyó'), porLeerTexto().includes(d) && el('button.btn', {onclick: () => { cerrarHoja(); avisar('Leyendo el texto…', null, null, 0); ocrPendientes([d], (t, _, fin) => fin ? (avisar(t), pintar()) : t && avisar(t, null, null, 0)); }}, 'Leer texto del escaneado'),
      el('button.btn', {onclick: () => { cerrarHoja(); compartirDoc(d); }}, 'Compartir o abrir con otra app'), el('button.btn', {onclick: () => { cerrarHoja(); const i = $('#in-reemplazo'); i.dataset.id = d.id; i.click(); }}, 'Reemplazar por versión nueva'), convertible(d) && d.sol !== 'revision' && el('button.btn', {onclick: () => { cerrarHoja(); pasarAPdf([d]); }}, 'Convertir a PDF'), el('button.btn.mal', {onclick: () => eliminar(d)}, 'Eliminar')));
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
  let orig = ''; const X = await conversor(), cl = X.clase(f.name), v = cl === 'office' ? await permisoConversor('Reemplazar sin convertir') : 'si'; if (hoja.open) cerrarHoja(); if (v === null) return;
  if (cl && v === 'si') { avisar('Convirtiendo a PDF…', null, null, 0); try { orig = await huella(f); f = await X.aPdf(f, f.name, {JSZip: conZip, paso: pasoConv(t => avisar(t, null, null, 0))}); } catch (e) { console.warn(e); return avisar(`No se pudo convertir: ${motivoConv(e)}. Se mantiene la versión anterior.`, null, null, 9000); } }
  avisar('Leyendo la versión nueva…', null, null, 0);
  try {
    const {hash, crc, blob} = await preparar(f, f.name), t = tipo(f.name, blob.type); let x = {paginas: [], tam: null, mini: null}, fallo = false;
    try { x = await extraer(blob, t); } catch { fallo = true; }
    const texto = x.paginas.join('\n'), tx = {id, paginas: x.paginas, medidas: x.tam}, y = {...d, titulo: d.titulo === titulo(d.archivo) ? titulo(f.name) : d.titulo, archivo: f.name, tipo: t, tam: blob.size, hash, crc, mini: x.mini, version: deducir(titulo(f.name), texto).version || '', vence: '', creado: Date.now(), mod: Date.now(), pend: !!CON, paginas: t === 'pdf' ? x.tam?.length || 0 : 0, sinTexto: t === 'pdf' && !fallo && texto.trim().length < 20, fallo, orig, motivo: '', emitido: deducir(titulo(f.name), texto).emitido || ''};
    if (esExterno(y)) { y.emitido ||= hoy(); const n = diasTipo(y.cat); y.vence = n ? enDias(y.emitido, n) : ''; } delete y._n; await escribir(await ops(y, blob, tx));
    delete d._n; delete y.ocr; delete d.ocr; Object.assign(d, y); textos.set(id, tx); const im = porLeerTexto().filter(x => x === d); if (im.length) ocrPendientes(im, (t, _, fin) => fin && avisar(t)); pintar(); avisar('Versión reemplazada. Completa qué cambió.'); hojaDoc(d);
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
  vista.append(...[el('h1', {}, 'Ajustes'), CON && seccionCuenta(), CON && seccionAvisos(),
    el('h2', {}, enPc() ? 'En este equipo' : 'En este teléfono'), estado, uso,
    !instalada && (instalar ? el('button.btn.pri.todo', {onclick: async () => { instalar.prompt(); await instalar.userChoice; instalar = null; pintar(); }}, 'Instalar en el teléfono') : el('p.sec', {}, esIOS ? 'Para instalarla: en Safari toca Compartir y luego «Agregar a inicio». Carga los documentos desde la app ya instalada.' : 'Para instalarla: en el menú de Chrome toca «Instalar app» o «Agregar a pantalla principal».')),
    puedeEditar() && [el('h2', {}, 'Respaldo'), el('p' + (docs.length && (dias < 0 || dias > 30) ? '.mal' : '.sec'), {}, dias < 0 ? 'Aún no has guardado un respaldo. Si se pierde el teléfono, se pierden los documentos.' : dias === 0 ? 'Último respaldo: hoy.' : `Último respaldo: hace ${dias} día${dias > 1 ? 's' : ''}.`),
    el('div.pila', {}, el('button.btn.pri', {onclick: () => empaquetar()}, 'Crear respaldo'), el('button.btn', {onclick: () => { destino = ''; $('#in-archivos').click(); }}, 'Abrir un respaldo o envío')),
    !CON && [el('h2', {}, 'Compartir áreas'), el('p.sec', {}, 'Crea un archivo solo con las áreas que elijas. Si después mandas otro, se actualiza lo que cambió y se retira lo que eliminaste.'), el('button.btn.todo', {onclick: () => hojaEnviar([])}, 'Enviar áreas a otra persona')],
    el('h2', {}, 'Áreas y departamentos'), listaAreas(), el('button.btn.todo', {style: {'margin-top': '14px'}, onclick: () => hojaArea(null)}, 'Agregar área o departamento'),
    porLeerTexto().length > 0 && [el('h2', {}, 'Escaneados'), el('p.sec', {}, `Hay ${n_docs(porLeerTexto().length)} sin texto reconocido. Al leerlos se pueden encontrar por su contenido.`), (() => { const b = el('button.btn.todo', {onclick: () => { b.disabled = true; ocrPendientes(porLeerTexto(), (t, _, fin) => { if (t) b.textContent = t; if (fin) setTimeout(quieto, 1500); }); }}, 'Leer su texto'); return b; })()],
    (() => { const l = docs.filter(d => convertible(d) && d.sol !== 'revision'); return l.length > 0 && [el('h2', {}, 'Documentos que no son PDF'), el('p.sec', {}, `Hay ${n_docs(l.length)} en Word, Excel, PowerPoint o foto. Al convertirlos se conservan su área, tipo y datos, y luego hay que publicarlos.` + (CON && aj.control?.aprobacion ? ' Los de Worldfine vuelven a pasar por aprobación.' : '') + (CON && l.some(d => d.confirmar) ? ' Los que piden «Leí y entendí» deberán confirmarse de nuevo.' : '')), el('button.btn.todo', {onclick: () => pasarAPdf(l)}, 'Convertir todos a PDF')]; })(),
    el('h2', {}, 'Documentos de terreno'), el('p.sec', {}, 'Los que cada equipo debe fotografiar antes de bajar.'), el('button.btn.todo', {onclick: hojaFormatos}, 'Editar la lista'),
    el('h2', {}, 'Tipos de documento'), el('p.sec', {}, 'Sus palabras clave deciden cómo se clasifica cada documento al cargarlo.'), listaOrden('cats', cats, hojaCat), el('button.btn.todo', {style: {'margin-top': '14px'}, onclick: () => hojaCat(null)}, 'Agregar tipo')],
    el('h2', {}, 'Vista'), el('p.sec', {}, 'Muestra los mismos datos con otra distribución. Se guarda solo en este equipo.'), el('div.fila', {}, [['auto', 'Automática'], ['celular', 'Celular'], ['pc', 'Computador']].map(([k, n]) => el('button.chip', {'aria-pressed': String(aj.modo === k), onclick: () => aj.modo !== k && cambiarModo(k)}, n))),
    el('h2', {}, 'Colores'), el('div.fila', {}, [['auto', enPc() ? 'Según el equipo' : 'Según el teléfono'], ['claro', 'Clara'], ['oscuro', 'Oscura']].map(([k, n]) => el('button.chip', {'aria-pressed': String(aj.tema === k), onclick: async () => { await ajustar('tema', k); ponerTema(); const y = scrollY; pintar(); scrollTo(0, y); }}, n)))].flat(9).filter(Boolean));
}
const quieto = () => { const y = scrollY; pintar(); scrollTo(0, y); };
const listaOrden = (st, l, abrir) => el('ul.lista', {}, l.map((c, i) => el('li', {}, el('button.t', {onclick: () => abrir(c)}, c.nombre),
  i > 0 && boton('sube', 'Subir ' + c.nombre, async () => { [l[i - 1], l[i]] = [l[i], l[i - 1]]; l.forEach((x, j) => { if (x.orden !== j) { x.orden = j; if (CON) x.pend = true; } }); await escribir(l.map(x => [st, x])); quieto(); }))));
function listaAreas() { // cada área con sus departamentos debajo; se ordenan entre sus iguales
  const fila = (a, l, i) => el('li' + (esDepto(a) ? '.sub' : ''), {}, el('span.punto', {style: tono(a)}), el('button.t', {onclick: () => abierta(a) ? hojaArea(a) : ir('a/' + a.id)}, a.nombre), (a.clave || a.restringida) && el('span.sec', {role: 'img', 'aria-label': 'Acceso restringido', style: {display: 'flex'}}, ico('candado')),
    i > 0 && l[i - 1].id !== 'comunes' && boton('sube', 'Subir ' + a.nombre, async () => { const n = [...l]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; const t = (esDepto(a) ? altas() : n).flatMap(x => [x, ...(x === cima(a) && esDepto(a) ? n : hijos(x.id))]); t.forEach((x, j) => { if (x.orden !== j) { x.orden = j; if (CON) x.pend = true; } }); ordenarAreas(); await escribir(areas.map(x => ['areas', x])); quieto(); }));
  return el('ul.lista', {}, altas().flatMap((a, i, l) => [fila(a, l, i), ...hijos(a.id).map((h, j, m) => fila(h, m, j))]));
}
function hojaCat(c) {
  const nueva = !c; c ||= {id: 'c' + uid(), nombre: '', claves: '', area: '', orden: cats.length};
  const n = el('input', {type: 'text', value: c.nombre, autocomplete: 'off'}), k = el('textarea', {rows: 3}); k.value = c.claves;
  const ar = el('select', {}, el('option', {value: ''}, 'Ninguna'), opArbol(c.area));
  const suyos = docs.filter(d => d.cat === c.id), ex = el('input', {type: 'checkbox', checked: esTipoExterno(c.id)}), di = el('input', {type: 'number', inputmode: 'numeric', min: 0, max: 3650, value: diasTipo(c.id)});
  abrirHoja(el('h2', {}, nueva ? 'Tipo de documento nuevo' : 'Editar tipo de documento'), el('label.c', {}, 'Nombre', n), c.id !== 'otros' && [el('label.c', {}, 'Palabras clave, separadas por coma', k), el('label.c', {}, 'Área sugerida al cargar', ar), el('label.op', {}, ex, el('span', {}, 'Lo entrega la empresa mandante', el('span.sec', {}, 'No lleva código ni aprobación interna'))), el('label.c', {}, 'Rige por cuántos días (0 = sin plazo)', di)],
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { if (!n.value.trim()) return n.focus(); Object.assign(c, {nombre: n.value.trim(), claves: k.value, area: ar.value, externo: ex.checked, dias: Math.max(0, Math.round(+di.value || 0)), pend: !!CON}); if (nueva) cats.push(c); await escribir([['cats', c]]); cerrarHoja(); quieto(); }}, 'Guardar tipo'),
      !nueva && c.id !== 'otros' && el('button.btn.mal', {onclick: async () => { for (const d of suyos) { d.cat = 'otros'; await guardar(d, true); } cats = cats.filter(x => x !== c); await escribir([['cats', null, c.id]]); if (c.srv) await ajustar('borradosT', [...(aj.borradosT || []), c.id]); cerrarHoja(); quieto(); }}, suyos.length ? `Eliminar y pasar ${n_docs(suyos.length)} a Sin clasificar` : 'Eliminar tipo')));
}
function hojaArea(a, en = '') {
  const nueva = !a; a ||= {id: 'a' + uid(), nombre: '', color: COLORES[11], clave: null, orden: areas.length, padre: en}; let color = a.color; const deptos = nueva ? [] : hijos(a.id), fija = a.id === 'comunes' || deptos.length > 0 || (CON && sin18());
  const pa = el('select', {disabled: fija, onchange: () => ver()}, el('option', {value: ''}, 'Ninguna: es un área'), altas().filter(x => x !== a && x.id !== 'comunes').map(x => el('option', {value: x.id, selected: x.id === a.padre}, x.nombre))), ver = () => { zona.hidden = !!pa.value; if (solo) solo.closest('label').hidden = !!pa.value; };
  const n = el('input', {type: 'text', value: a.nombre, autocomplete: 'off'}), suyos = docs.filter(d => d.area === a.id);
  const solo = CON && esJef() && a.id !== 'comunes' && el('input', {type: 'checkbox', checked: !!a.restringida});
  const cs = el('div.colores', {role: 'group', 'aria-label': 'Color'}, COLORES.map((x, i) => el('button', {type: 'button', style: {'--c': visto(x)}, 'aria-label': 'Color ' + (i + 1), 'aria-pressed': String(x === color), onclick: e => { color = x; for (const b of cs.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); }})));
  const zona = el('div', {}, el('label.c', {}, 'Color'), cs);
  abrirHoja(el('h2', {}, nueva ? 'Área o departamento nuevo' : 'Editar ' + (esDepto(a) ? 'departamento' : 'área')), el('label.c', {}, 'Nombre', n), a.id !== 'comunes' && el('label.c', {}, 'Es un departamento de', pa), a.id !== 'comunes' && deptos.length > 0 && el('p.sec', {}, `Tiene ${deptos.length} departamento${deptos.length > 1 ? 's' : ''}: ${deptos.map(x => x.nombre).join(', ')}.`), CON && sin18() && el('p.sec', {}, 'Para usar departamentos falta ejecutar supabase_v1.8.sql en Supabase.'), zona, solo && el('label.op', {}, solo, el('span', {}, 'Solo jefatura', el('span.sec', {}, 'La ven solo las personas con permiso de jefatura'))),
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { if (!n.value.trim()) return n.focus(); const p = area(pa.value); Object.assign(a, {nombre: n.value.trim(), color, padre: p?.id || '', pend: !!CON, ...(solo && {restringida: p ? !!p.restringida : solo.checked})}); if (p?.restringida) a.restringida = true; deptos.forEach(x => { x.restringida = !!a.restringida; }); if (nueva) areas.push(a); ordenarAreas(); await escribir([a, ...deptos].map(x => ['areas', x])); cerrarHoja(); quieto(); avisar(p ? 'Departamento guardado' : nueva ? 'Área creada' : 'Área guardada', nueva && !CON && 'Ponerle clave', () => hojaClave(a), 6000); }}, 'Guardar'), !nueva && !esDepto(a) && a.id !== 'comunes' && !(CON && sin18()) && el('button.btn', {onclick: () => hojaArea(null, a.id)}, 'Agregar un departamento'),
      !nueva && [!(CON && !a.clave) && a.id !== 'comunes' && (a.clave ? [el('button.btn', {onclick: () => hojaClave(a)}, 'Cambiar clave'), el('button.btn', {onclick: () => hojaQuitar(a)}, 'Quitar clave')] : el('button.btn', {onclick: () => hojaClave(a)}, 'Poner clave de acceso')),
        !CON && el('button.btn', {onclick: () => hojaEnviar([a.id])}, 'Enviar a otra persona'), a.id !== 'comunes' && el('button.btn.mal', {onclick: () => hojaBorrarArea(a, suyos)}, 'Eliminar ' + (esDepto(a) ? 'departamento' : 'área'))])); ver();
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
  if (hijos(a.id).length) return abrirHoja(el('h2', {}, `${a.nombre} tiene departamentos`), el('p', {}, 'Primero elimínalos o pásalos a otra área: abre cada uno y cambia «Es un departamento de».'), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido')));
  const s = el('select', {}, areas.filter(x => x !== a && abierta(x)).map(x => el('option', {value: x.id}, 'Pasarlos a ' + nombreLargo(x.id))), el('option', {value: 'borrar'}, 'Eliminarlos también'));
  abrirHoja(el('h2', {}, 'Eliminar ' + a.nombre), suyos.length ? el('label.c', {}, `Tiene ${n_docs(suyos.length)}. ¿Qué hacemos con ellos?`, s) : el('p.sec', {}, 'No tiene documentos.'),
    el('div.pila', {}, el('button.btn.mal', {onclick: async () => {
      const v = s.value; trabajando('Eliminando ' + a.nombre);
      try { for (const d of suyos) if (v === 'borrar') await quitarDoc(d); else await mover(d, v);
        areas = areas.filter(x => x !== a); llaves.delete(a.id); const cc = cats.filter(c => c.area === a.id); cc.forEach(c => { c.area = ''; c.pend = !!CON; }); if (a.srv) await ajustar('borradosA', [...(aj.borradosA || []), a.id]); await escribir([['areas', null, a.id], ...cc.map(c => ['cats', c])]); if (ruta()[0] === 'a') ir(a.padre && area(a.padre) ? 'a/' + a.padre : '', true); listo('Eliminado'); } catch (e) { console.error(e); listo('No se pudo eliminar el área'); }
    }}, 'Eliminar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function hojaEnviar(sel) {
  const n = {}; for (const d of await todos('docs')) n[d.area] = (n[d.area] || 0) + 1;
  const l = areas.filter(a => n[a.id]), ck = l.map(a => el('input', {type: 'checkbox', checked: sel.includes(a.id), value: a.id})), m = el('p.mal', {role: 'alert'});
  if (!l.length) return avisar('Aún no hay documentos para enviar');
  abrirHoja(el('h2', {}, 'Enviar áreas'), el('p.sec', {}, 'Elige qué áreas recibe esa persona.'), l.map((a, i) => el('label.op', {}, ck[i], el('span', {}, nombreLargo(a.id), el('span.sec', {}, a.clave ? 'Va cifrada, se abre con la clave' : n_docs(n[a.id]))))), m,
    el('div.pila', {}, el('button.btn.pri', {onclick: () => { const ids = ck.filter(c => c.checked).map(c => c.value); if (!ids.length) { m.textContent = 'Elige al menos un área.'; return; } empaquetar(ids); }}, 'Crear envío'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}

/* ---------- visor ---------- */
let cerrarVisor = null, pantalla = null, pagActual = 1;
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
/* ---------- Word como páginas ---------- */
// El lector de Word no trata bien varias cosas de los procedimientos reales. Aquí se ordena el archivo antes de dibujarlo:
// los saltos quedan siempre al final de un párrafo, cada sección lleva su encabezado y los números de página se calculan.
const N_PAG = '\uE001', N_TOT = '\uE002';
async function ordenarWord(blob) {
  const z = await leerZipOffice(blob), lee = async f => z.file(f) ? parseXml(await z.file(f).async('string')) : null, dom = await lee('word/document.xml'), W = dom.documentElement.namespaceURI, cuerpo = porTag(dom, 'body')[0];
  const at = (n, k) => n?.getAttributeNS(W, k) || n?.getAttribute('w:' + k) || '', hijo = (n, t) => [...(n?.children || [])].find(c => c.localName === t), vale = n => n && !/^(0|false|off)$/.test(at(n, 'val'));
  const crea = (t, a = {}, ...h) => { const n = dom.createElementNS(W, 'w:' + t); for (const k in a) n.setAttributeNS(W, 'w:' + k, a[k]); n.append(...h); return n; };
  const estilos = await lee('word/styles.xml'), ajustesW = await lee('word/settings.xml'), nums = await lee('word/numbering.xml'), paresImpares = ajustesW && vale(porTag(ajustesW, 'evenAndOddHeaders')[0]);
  const lista = estilos ? porTag(estilos, 'style').filter(x => at(x, 'type') === 'paragraph') : [], normal = at(lista.find(x => /^(1|true)$/.test(at(x, 'default'))), 'styleId'), conSalto = new Set();
  for (const x of lista) { const s = hijo(hijo(x, 'pPr'), 'pageBreakBefore'); if (s) { if (vale(s)) conSalto.add(at(x, 'styleId')); s.remove(); } }
  const pPr = p => { let x = hijo(p, 'pPr'); if (!x) { x = p.ownerDocument.createElementNS(W, 'w:pPr'); p.prepend(x); } return x; };
  const base = x => { if (normal) for (const p of porTag(x, 'p')) if (p.namespaceURI === W && !hijo(hijo(p, 'pPr'), 'pStyle')) { const e = x.createElementNS(W, 'w:pStyle'); e.setAttributeNS(W, 'w:val', normal); pPr(p).prepend(e); } };

  /* encabezados y pies: los que faltan son los de la sección anterior */
  const secs = porTag(dom, 'sectPr').filter(x => x.parentNode.localName !== 'sectPrChange'); let previas = {};
  for (const s of secs) {
    const mias = {}; for (const r of [...s.children].filter(x => /^(header|footer)Reference$/.test(x.localName))) { const k = r.localName + at(r, 'type'); if (at(r, 'type') === 'even' && !paresImpares) r.remove(); else mias[k] = r; }
    for (const k in previas) if (!mias[k]) { const r = previas[k].cloneNode(true); s.prepend(r); mias[k] = r; } previas = mias;
  }
  for (const f of Object.keys(z.files).filter(f => /^word\/(header|footer)\d*\.xml$/.test(f))) {
    const x = await lee(f); base(x);
    const pone = (ts, instr) => { const m = /^\s*(PAGE|NUMPAGES)\b/i.exec(instr); if (m) ts.forEach((t, i) => { t.textContent = i ? '' : m[1].toUpperCase() === 'PAGE' ? N_PAG : N_TOT; }); };
    for (const s of porTag(x, 'fldSimple')) pone(porTag(s, 't'), at(s, 'instr'));
    let c = null; for (const n of [...x.getElementsByTagName('*')]) if (n.localName === 'fldChar') { const t = at(n, 'fldCharType'); if (t === 'begin') c = {i: '', ts: [], r: false, sobre: c}; else if (c && t === 'separate') c.r = true; else if (c && t === 'end') { pone(c.ts, c.i); c = c.sobre; } } else if (c && n.localName === 'instrText' && !c.r) c.i += n.textContent; else if (c?.r && n.localName === 't') c.ts.push(n);
    z.file(f, new XMLSerializer().serializeToString(x));
  }

  /* saltos de página */
  for (let s; (s = hijo(cuerpo, 'sdt'));) s.replaceWith(...(hijo(s, 'sdtContent')?.children || []));
  base(dom); const CONT = new Set(['t', 'drawing', 'pict', 'object', 'sym', 'noBreakHyphen', 'footnoteReference']), esSalto = n => n.localName === 'lastRenderedPageBreak' || (n.localName === 'br' && at(n, 'type') === 'page');
  const tieneAlgo = n => [...n.getElementsByTagName('*')].some(x => CONT.has(x.localName)), br = () => crea('r', {}, crea('br', {type: 'page'})), secDe = p => hijo(hijo(p, 'pPr'), 'sectPr');
  const cortarAntes = n => { const a = n.previousElementSibling; if (!a) return; if (a.localName === 'p' && !secDe(a)) a.append(br()); else n.before(crea('p', {}, crea('pPr', {}, ...(normal ? [crea('pStyle', {val: normal})] : []), crea('spacing', {before: '0', after: '0', line: '20', lineRule: 'exact'})), br())); };
  const sangria = pr => { // la continuación de un paso numerado conserva la sangría, pero no repite el número
    let num = hijo(pr, 'numPr'); const propio = num; for (let id = at(hijo(pr, 'pStyle'), 'val'), v = 0; !num && id && v < 9; v++) { const e = lista.find(x => at(x, 'styleId') === id); num = hijo(hijo(e, 'pPr'), 'numPr'); id = at(hijo(e, 'basedOn'), 'val'); } if (!num) return;
    const id = at(hijo(num, 'numId'), 'val'), niv = at(hijo(num, 'ilvl'), 'val') || '0', abs = nums && at(hijo(porTag(nums, 'num').find(x => at(x, 'numId') === id), 'abstractNumId'), 'val'), lvl = nums && [...(porTag(nums, 'abstractNum').find(x => at(x, 'abstractNumId') === abs)?.children || [])].find(x => x.localName === 'lvl' && at(x, 'ilvl') === niv), ind = hijo(hijo(lvl, 'pPr'), 'ind'), izq = at(hijo(pr, 'ind'), 'left') || at(hijo(pr, 'ind'), 'start') || at(ind, 'left') || at(ind, 'start') || '0';
    propio?.remove(); hijo(pr, 'ind')?.remove(); pr.append(crea('numPr', {}, crea('ilvl', {val: '0'}), crea('numId', {val: '0'})), crea('ind', {left: izq, firstLine: '0'}));
  };
  let limpio = true, n = cuerpo.firstElementChild;
  while (n) {
    if (n.localName === 'tbl') {
      const filas = [...n.children].filter(x => x.localName === 'tr'), abre = f => { for (const x of f.getElementsByTagName('*')) { if (x.localName === 'lastRenderedPageBreak') return true; if (CONT.has(x.localName)) return false; } return false; };
      const k = filas.findIndex((f, i) => (i || !limpio) && abre(f) && !porTag(f, 'vMerge').some(v => at(v, 'val') !== 'restart')); for (const x of k >= 0 ? porTag(filas[k], 'lastRenderedPageBreak') : []) x.remove();
      if (k === 0) { cortarAntes(n); limpio = true; continue; }
      if (k > 0) { const t = n.cloneNode(false), tit = []; for (const f of filas.slice(0, k)) { if (!vale(hijo(hijo(f, 'trPr'), 'tblHeader'))) break; tit.push(f.cloneNode(true)); } if (tit.length < k) { t.append(...[...n.children].filter(x => /^tbl(Pr|Grid)$/.test(x.localName)).map(x => x.cloneNode(true)), ...tit, ...filas.slice(k)); n.after(t); cortarAntes(t); limpio = true; n = t; continue; } }
      limpio = false;
    } else if (n.localName === 'p') {
      const pr = pPr(n), directo = hijo(pr, 'pageBreakBefore'); if ((directo ? vale(directo) : conSalto.has(at(hijo(pr, 'pStyle'), 'val'))) && !limpio) { cortarAntes(n); limpio = true; } directo?.remove();
      let antes = false, corte = null; for (const x of n.getElementsByTagName('*')) { if (esSalto(x) && porTag(n, 'txbxContent').every(t => !t.contains(x))) { corte = x; break; } if (CONT.has(x.localName)) antes = true; }
      if (corte) {
        const fijo = corte.localName === 'br', run = corte.parentNode, directa = run.localName === 'r' && run.parentNode === n;
        if (!antes) { corte.remove(); if (!limpio) { cortarAntes(n); limpio = true; } if (fijo && !tieneAlgo(n) && !secDe(n) && ![...n.getElementsByTagName('*')].some(esSalto)) { const s = n.nextElementSibling; n.remove(); n = s; } continue; }
        if (!directa) { corte.remove(); continue; }
        const p2 = n.cloneNode(false), q2 = pr.cloneNode(true), r2 = run.cloneNode(false), rp = hijo(run, 'rPr'); if (rp) r2.append(rp.cloneNode(true)); while (corte.nextSibling) r2.append(corte.nextSibling); corte.remove(); p2.append(q2, r2); while (run.nextSibling) p2.append(run.nextSibling);
        hijo(pr, 'sectPr')?.remove(); const queda = tieneAlgo(p2) || secDe(p2); n.append(br()); limpio = true; if (queda) { sangria(q2); q2.append(crea('spacing', {before: '0', after: at(hijo(q2, 'spacing'), 'after') || '0', ...(at(hijo(q2, 'spacing'), 'line') && {line: at(hijo(q2, 'spacing'), 'line'), lineRule: at(hijo(q2, 'spacing'), 'lineRule') || 'auto'})})); [...q2.children].find(x => x.localName === 'spacing' && x !== q2.lastElementChild)?.remove(); n.after(p2); n = p2; continue; }
      } else if (tieneAlgo(n)) limpio = false;
      const s = secDe(n); if (s) { const sig = secs[secs.indexOf(s) + 1] || secs[secs.findIndex(x => x.isEqualNode(s)) + 1]; if (sig && at(hijo(sig, 'type'), 'val') !== 'continuous') { n.append(br()); limpio = true; } }
    }
    n = n.nextElementSibling;
  }
  /* párrafos seguidos del mismo estilo, sin espacio entre ellos cuando el estilo lo pide */
  const junto = p => { const pr = hijo(p, 'pPr'), d = hijo(pr, 'contextualSpacing'); if (d) return vale(d); for (let id = at(hijo(pr, 'pStyle'), 'val'), v = 0; id && v < 9; v++) { const e = lista.find(x => at(x, 'styleId') === id), c = hijo(hijo(e, 'pPr'), 'contextualSpacing'); if (c) return vale(c); id = at(hijo(e, 'basedOn'), 'val'); } return false; };
  const espacio = (p, k) => { const pr = pPr(p); let e = hijo(pr, 'spacing'); if (!e) pr.append(e = crea('spacing')); e.setAttributeNS(W, 'w:' + k, '0'); e.removeAttributeNS(W, k + 'Autospacing'); }, estiloDe = p => at(hijo(hijo(p, 'pPr'), 'pStyle'), 'val');
  for (const p of porTag(dom, 'p')) { const q1 = p.nextElementSibling; if (q1?.localName === 'p' && estiloDe(p) === estiloDe(q1)) { if (junto(p)) espacio(p, 'after'); if (junto(q1)) espacio(q1, 'before'); } }
  z.file('word/document.xml', new XMLSerializer().serializeToString(dom)); if (estilos) z.file('word/styles.xml', new XMLSerializer().serializeToString(estilos));
  return z.generateAsync({type: 'blob'});
}
function partirHoja(sec) { // lo que no cabe pasa a otra hoja con el mismo encabezado; un exceso pequeño se deja
  const out = [sec];
  for (let s = sec, v = 0; v < 300; v++) {
    const alto = parseFloat(getComputedStyle(s).minHeight) || 0, arts = [...s.children].filter(x => x.localName === 'article'); if (!alto || !arts.length || s.offsetHeight <= alto * 1.08) break;
    const y0 = s.getBoundingClientRect().top, fin = arts.at(-1).getBoundingClientRect().bottom - y0, lim = alto - (s.getBoundingClientRect().height - fin), bl = arts.flatMap(a => [...a.children]), abajo = x => x.getBoundingClientRect().bottom - y0;
    let i = bl.findIndex(x => abajo(x) > lim + 1); if (i < 0) break; let b = bl[i];
    if (b.localName === 'table') {
      const fs = [...b.rows]; let k = fs.findIndex(f => abajo(f) > lim + 1); while (k > 0 && fs.slice(0, k).some((f, j) => [...f.cells].some(c => j + c.rowSpan > k))) k--;
      if (k > 0) { const t = b.cloneNode(false); for (const c of b.children) if (c.localName === 'colgroup') t.append(c.cloneNode(true)); const tb = fs[k].parentNode === b ? t : t.appendChild(fs[k].parentNode.cloneNode(false)); tb.append(...fs.slice(k)); b.after(t); b = t; i++; } else if (!i) { b = bl[1]; i = 1; }
    } else if (!i) { b = bl[1]; i = 1; }
    if (!b) break; for (let k = bl.indexOf(b); k > 1 && /head|t[ií]?tulo/i.test(bl[k - 1].className); k--) b = bl[k - 1]; // un título no queda solo al final
    const nueva = s.cloneNode(false); for (const x of [...s.children]) { if (x.localName !== 'article') { nueva.append(x.cloneNode(true)); continue; } if (x.contains(b)) { const a = x.cloneNode(false); while (b.nextSibling) a.append(b.nextSibling); a.prepend(b); nueva.append(a); } else if (b.compareDocumentPosition(x) & 4 || nueva.querySelector('article')) nueva.append(x); }
    s.after(nueva); out.push(nueva); s = nueva;
  }
  return out;
}
async function hojasWord(blob, donde) {
  await cargarScript('jszip.min.js'); await cargarScript('docx-preview.min.js'); const x = el('div.word', {}), estilos = el('div', {hidden: true}); donde.append(estilos, x);
  const listo = await ordenarWord(blob).catch(e => { console.warn('Word sin ordenar', e); return blob; });
  await docx.renderAsync(listo, x, estilos, {ignoreLastRenderedPageBreak: false, renderAltChunks: false, experimental: false}); if (!x.textContent.trim() && !x.querySelector('img')) throw new Error('vacío');
  await Promise.all([document.fonts?.ready, ...[...x.querySelectorAll('img')].map(i => i.decode().catch(() => {}))]);
  const l = [...x.querySelectorAll('section.docx')].flatMap(partirHoja);
  l.forEach((s, i) => { const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (/[\uE001\uE002]/.test(w.currentNode.data)) w.currentNode.data = w.currentNode.data.replaceAll(N_PAG, i + 1).replaceAll(N_TOT, l.length); });
  return l;
}
let ladoDe = '', ladoTexto = '', ladoAlto = 0; // la lista conserva su filtro y su posición al pasar de un documento a otro
function listaAlLado(d) {
  const desde = decodeURIComponent(pila.at(-2) || ''), [v, k] = desde.split('/'), orden = (x, y) => x.titulo.localeCompare(y.titulo, 'es', {numeric: true}), hallados = !desde && q.trim().length > 1 ? buscar(q).slice(0, 60).map(r => r.d) : null;
  const [t, l] = hallados?.includes(d) ? ['Resultados', hallados] : v === 't' && d.cat === k ? [cat(k).nombre, docs.filter(x => x.cat === k && x.area).sort(orden)] : [nombreLargo(d.area) || 'Documentos', docs.filter(x => x.area === d.area).sort((x, y) => cats.findIndex(c => c.id === x.cat) - cats.findIndex(c => c.id === y.cat) || orden(x, y))], de = t + '|' + (hallados ? q : '');
  if (ladoDe !== de) { ladoDe = de; ladoTexto = ''; ladoAlto = 0; }
  const ul = el('ul', {onscroll: () => { ladoAlto = ul.scrollTop; }}), i = el('input.campo', {type: 'search', value: ladoTexto, placeholder: 'Filtrar esta lista', 'aria-label': 'Filtrar esta lista', oninput: () => { ladoTexto = i.value; ladoAlto = 0; pinta(); }});
  const pinta = () => { const w = norm(ladoTexto.trim()), x = l.filter(y => !w || norm([y.titulo, y.codigo, y.lugar].join(' ')).includes(w)); ul.replaceChildren(...(x.length ? x.map(y => el('li', {}, el('a', {href: '#d/' + y.id, 'aria-current': y === d ? 'true' : null}, mini(y), el('span', {}, el('b', {}, y.titulo), el('span.sec', {}, [cat(y.cat).nombre, y.version && 'Rev. ' + y.version].filter(Boolean).join(', ')), faltaLeer(y) && el('span.nov.pl', {}, 'Por leer'))))) : [el('li.sec', {}, 'Nada con ese texto.')])); };
  pinta(); requestAnimationFrame(() => { ul.scrollTop = ladoAlto; ul.querySelector('[aria-current]')?.scrollIntoView({block: 'nearest'}); });
  return el('aside', {id: 'lado', 'aria-label': 'Lista de documentos'}, el('h2', {}, t), l.length > 7 && i, ul);
}
async function vDoc(id, pag) {
  const d = docs.find(x => x.id === id) || (suelto?.id === id ? suelto : null); if (!d) return ir(id?.startsWith('r-') ? 'terreno' : '', true);
  const limpiar = []; let vivo = true; cerrarVisor = () => { vivo = false; limpiar.forEach(f => f()); pantalla?.release?.().catch(() => {}); pantalla = null; };
  document.body.classList.add('visor');
  const sup = el('div.vb.sup', {}), cuerpo = el('div.rollo', {tabindex: 0}), inf = el('div.vb.inf', {}), v = el('div', {id: 'visor'}, sup, cuerpo, inf);
  const fav = el('button.ico.fav', {'aria-label': 'Dejar a mano', 'aria-pressed': String(d.fav), onclick: async () => { d.fav = !d.fav; fav.setAttribute('aria-pressed', String(d.fav)); await guardar(d); avisar(d.fav ? 'Quedó a mano en el inicio' : 'Ya no está a mano'); }}, ico('estrella'));
  const normal = () => sup.replaceChildren(boton('atras', 'Volver', volver), el('h1', {}, d.titulo), ...(d.suelto ? [el('button.btn.mini1', {onclick: async () => { let b = d.blob; if (d.marca) try { b = await conSello(b, [d.marca, ...marcaDe({}).slice(4)], d.marca); } catch (x) { console.warn(x); return avisar('No se pudo sellar esta copia'); } entregar(new File([b], nombreSeguro(d.titulo + (d.marca ? ' ' + d.marca : '')) + '.pdf', {type: 'application/pdf'}), true); }}, 'Compartir')] : [fav, boton('mas', 'Datos y opciones', () => hojaDoc(d))]));
  normal(); inf.hidden = true; vista.append(v); pagActual = pag || 1; document.body.classList.toggle('con-lista', enPc() && !d.suelto); if (enPc() && !d.suelto) vista.prepend(listaAlLado(d));
  const tira = d.banda || (vencido(d) ? esExterno(d) ? `Regía hasta el ${fecha(d.vence)}. Confirma si hay una más nueva.` : `Venció el ${fecha(d.vence)}.` : d.sol === 'revision' ? 'En revisión: todavía no está aprobado' : ''); if (tira) sup.after(el('p.tira', {role: 'note'}, tira));
  if (!d.suelto) { d.visto = Date.now(); delete d.nov; guardar(d); }
  navigator.wakeLock?.request('screen').then(l => vivo ? pantalla = l : l.release()).catch(() => {});
  const barraLeer = faltaLeer(d) ? el('button.leer', {disabled: d.tipo === 'pdf' && d.paginas > 1, onclick: () => hojaLeido(d, () => barraLeer.remove())}, d.tipo === 'pdf' && d.paginas > 1 ? 'Llega al final para confirmar' : 'Leí y entendí') : null; if (barraLeer) inf.before(barraLeer);
  const alFinal = () => { if (barraLeer) { barraLeer.disabled = false; barraLeer.textContent = 'Leí y entendí'; } };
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
      }, () => { pagActual = h.pag; np.textContent = `${h.pag} de ${pdf.numPages}`; if (h.pag >= pdf.numPages) alFinal(); }); if (pdf.numPages < 2) alFinal(); cuerpo.addEventListener('scroll', () => { if (cuerpo.scrollTop + cuerpo.clientHeight > cuerpo.scrollHeight - 40) alFinal(); }, {passive: true});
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
      inf.replaceChildren(boton('lupa', 'Buscar en este documento', () => d.sinTexto || d.suelto ? avisar('Es un PDF escaneado: no tiene texto para buscar') : abrirBusca()), np, el('div.fila', {style: {gap: 0}}, boton('menos', 'Alejar', () => h.zoom(h.z / 1.5)), boton('suma', 'Acercar', () => h.zoom(h.z * 1.5)))); inf.hidden = false;
      requestAnimationFrame(() => { h.medir(); if (pag > 1) h.a(pag); });
    } else if (d.tipo === 'img') {
      const u = URL.createObjectURL(blob); limpiar.push(() => URL.revokeObjectURL(u)); const im = el('img', {src: u, alt: d.titulo}); await im.decode(); if (!vivo) return;
      const h = new Hojas(cuerpo, [[im.naturalWidth, im.naturalHeight]], async () => [im], () => {}); limpiar.push(() => h.fin());
      inf.replaceChildren(el('span'), el('div.fila', {style: {gap: 0}}, boton('menos', 'Alejar', () => h.zoom(h.z / 1.5)), boton('suma', 'Acercar', () => h.zoom(h.z * 1.5)))); inf.hidden = false;
    } else if (d.tipo === 'docx') {
      const secs = await hojasWord(blob, cuerpo); if (!vivo) return; const medidas = secs.map(x => [x.offsetWidth, Math.max(x.offsetHeight, x.scrollHeight)]), np = el('span.pag', {role: 'status', style: {display: 'grid', 'place-items': 'center'}}, `1 de ${secs.length}`);
      const h = new Hojas(cuerpo, medidas, async () => null, () => { pagActual = h.pag; np.textContent = `${h.pag} de ${secs.length}`; }); limpiar.push(() => h.fin());
      // Todas las páginas quedan puestas: la numeración del Word corre de una a otra. Al acercar solo cambia la escala.
      h.obs.disconnect(); h.suelta = () => {}; h.caja.classList.add('docx-wrapper'); h.nodos.forEach((n, i) => n.replaceChildren(secs[i]));
      h.medir = () => { Hojas.prototype.medir.call(h); const b = Math.min(h.an, 1100) * h.z; secs.forEach((x, i) => { x.style.transform = `scale(${b / medidas[i][0]})`; }); }; h.medir(); cuerpo.querySelector('.word').remove();
      inf.replaceChildren(el('span', {style: {width: '96px'}}), np, el('div.fila', {style: {gap: 0}}, boton('menos', 'Alejar', () => h.zoom(h.z / 1.5)), boton('suma', 'Acercar', () => h.zoom(h.z * 1.5)))); inf.hidden = false; if (pag > 1) requestAnimationFrame(() => h.a(pag));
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
for (const k of ['borrados', 'borradosA', 'borradosT', 'sincronizado', 'sigo', 'nube', 'listas', 'cfg', 'leidas', 'porEnviar', 'ultimaSalida', 'control', 'vig', 'obs', 'obsEnviar', 'obsVistas', 'trab', 'alertas', 'mina', 'minaCola', 'ultimaMina', 'flota', 'flotaCola', 'avisosC', 'avisosOn', 'avisosNo', 'avisosLlave']) aj[k] = await leer('ajustes', k);
const sinc = {va: false, texto: '', hecho: 0, total: 0, espera: null, error: ''};
const puedeEditar = () => !CON || !!(ses?.perfil?.activo && ses.perfil.editor), esJef = () => !!ses?.perfil?.jefatura, esAdmin = () => !!(ses?.perfil?.activo && ses.perfil.admin);
const guardarSes = () => escribir([['ajustes', ses, 'sesion']]);
class ErrApi extends Error { constructor(m, estado, codigo) { super(typeof m === 'string' ? m.replace(/administración/g, 'el encargado de la app') : m); this.estado = estado; this.codigo = codigo; } }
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
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new ErrApi(j.message || j.error || 'Error ' + r.status, r.status, j.code); }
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
const META = {titulo: '', archivo: '', cat: 'otros', version: '', mina: '', lugar: '', vence: '', notas: '', paginas: 0, sinTexto: false, fallo: false, crc: 0, creado: 0, confirmar: false, ocr: false, codigo: '', origen: '', emitido: '', responsable: '', motivo: '', orig: ''};
const leerMeta = m => Object.fromEntries(Object.entries(META).map(([k, v]) => [k, typeof m?.[k] === typeof v ? m[k] : v]));
const datosDe = f => { const m = leerMeta(f.meta); return {...m, titulo: m.titulo || titulo(m.archivo), tipo: tipo(m.archivo), area: f.area, hash: f.hash, tam: +f.tam || 0, srvMod: f.mod, srvArch: {archivo: f.archivo, indice: f.indice, hash: f.hash, area: f.area}, mod: Date.parse(f.mod) || 0, pend: false, nuevo: false, aprob: f.aprob || null, sol: undefined, solArch: undefined, comentario: undefined}; };

async function sincronizar(manual) {
  if (sinc.va) { if (manual) sinc.manual = true; return; }
  if (!CON || claveSecreta || !ses || !ses.perfil || ocupado) return;
  if (!navigator.onLine) { if (manual) avisar('Sin internet. Ves lo último que descargaste.'); return; }
  ultimoIntento = Date.now(); Object.assign(sinc, {va: true, manual: !!manual, texto: 'Buscando cambios', hecho: 0, total: 0, error: '', espera: null}); estadoSinc();
  let cambios = 0, repintar = false;
  try {
    const [pf] = await pedir('/rest/v1/perfiles?select=*&id=eq.' + ses.id), antes = JSON.stringify(ses.perfil);
    ses.perfil = pf || {...ses.perfil, activo: false}; await guardarSes(); repintar = JSON.stringify(ses.perfil) !== antes;
    if (!ses.perfil.activo) { await borrarDelTelefono(); await ajustar('trab', undefined); await ajustar('alertas', undefined); await ajustar('vig', undefined); await ajustar('mina', undefined); await ajustar('flota', undefined); repintar = true; return; }
    if (claveObligada()) return;
    await sincronizarMina().catch(e => { if (sinRed(e) || ses?.muerta) throw e; console.warn(e); }); await sincronizarFlota().catch(e => { if (sinRed(e) || ses?.muerta) throw e; console.warn(e); }); await sincronizarTerreno(); await sincronizarControl();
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
    if (sa.length) await ajustar('con18', 'padre' in sa[0]);
    const ocupadas = new Set((await todos('docs')).map(d => d.area)), tenia = new Map(areas.map(a => [a.id, a.padre || '']));
    await mezclar('areas', areas, sa, f => ({padre: String(f.padre || ''), nombre: String(f.nombre), color: COLORES.includes(f.color) ? f.color : COLORES[6], orden: f.orden, restringida: !!f.restringida}), x => !ocupadas.has(x.id));
    ordenarAreas(); if (aj.sigo) { const n = areas.filter(a => a.padre && tenia.get(a.id) !== a.padre && aj.sigo.includes(a.padre) && !aj.sigo.includes(a.id)).map(a => a.id); if (n.length) await ajustar('sigo', [...aj.sigo, ...n]); } // departamento nuevo de un área que ya se descarga
    await mezclar('cats', cats, st, f => ({nombre: String(f.nombre), claves: String(f.claves), area: String(f.area), orden: f.orden, ...('dias' in f && {dias: +f.dias || 0, externo: !!f.externo})}), x => x.srv || !x.id.startsWith('c') || x.id === 'checklist');
    // Cada persona descarga solo las áreas que eligió. Comunes baja siempre.
    const nube = {}; for (const f of sd) { const x = nube[f.area] ??= {n: 0, bytes: 0}; x.n++; x.bytes += +f.tam || 0; }
    if (JSON.stringify(nube) !== JSON.stringify(aj.nube)) { await ajustar('nube', nube); cambios++; }
    // 3. documentos: primero los cambios de datos, después los archivos
    const crudos = new Map((await todos('docs')).map(d => [d.id, d])), borr = new Set((aj.borrados || []).map(b => b.id)), bajar = [];
    for (const f of sd) {
      const c = crudos.get(f.id), a = area(f.area), d = docs.find(x => x.id === f.id); if (borr.has(f.id) || !a || !abierta(a) || c?.pend || c?.srvMod === f.mod) continue;
      if (d && d.hash === f.hash && d.area === f.area) { if (d.srvArch?.indice !== f.indice) { try { const x = JSON.parse(await (await pedir('/storage/v1/object/authenticated/documentos/' + enSerie(f.indice), {blob: true})).text()), tx = {id: f.id, paginas: (x.paginas || []).map(String), medidas: x.medidas || textos.get(f.id)?.medidas || null}; await escribir(await ops(d, null, tx)); textos.set(f.id, tx); } catch (e) { console.warn(e); continue; } } Object.assign(d, datosDe(f)); delete d._n; await escribir(await ops(d)); cambios++; } else if (aj.sigo && (d || c || sigue(f.area))) bajar.push(f);
    }
    const bytes = bajar.reduce((a, f) => a + (+f.tam || 0), 0);
    if (bajar.length && bytes > 2e7 && !sinc.manual) { sinc.espera = {n: bajar.length, bytes}; return; }
    sinc.total = bajar.length; sinc.areas = {}; for (const f of bajar) (sinc.areas[f.area] ??= {h: 0, t: 0}).t++; navigator.storage?.persist?.(); let falla = null;
    const uno = async () => { while (bajar.length && !falla) { const f = bajar.shift(); try { await bajarDoc(f); cambios++; } catch (e) { if (sinRed(e) || e.name === 'QuotaExceededError') falla = e; else { console.warn(e); sinc.fallidos = (sinc.fallidos || 0) + 1; } } sinc.hecho++; sinc.areas[f.area].h++; sinc.texto = `Descargando ${Math.min(sinc.hecho + 1, sinc.total)} de ${sinc.total}`; estadoSinc(); } };
    sinc.fallidos = 0; sinc.texto = `Descargando 1 de ${sinc.total}`; if (sinc.total) estadoSinc(); await Promise.all([uno(), uno(), uno()]);
    if (falla) throw falla;
    if (sinc.fallidos) throw new ErrApi(`No se pudieron descargar ${n_docs(sinc.fallidos)}`);
    if (aj.sigo) await ajustar('listas', areas.filter(a => sigue(a.id)).map(a => a.id)); await ajustar('sincronizado', Date.now()); if (sinc.manual) avisar(cambios ? 'Documentos al día' : 'Ya tenías todo al día');
  } catch (e) {
    console.warn(e); sinc.error = ses?.muerta ? '' : e.name === 'QuotaExceededError' ? 'El teléfono no tiene espacio para todos los documentos.' : sinRed(e) ? sinc.total ? 'Se cortó la conexión. Sigue donde quedó al volver a intentar.' : sinc.manual ? 'No hay conexión. Ves lo último que descargaste.' : '' : e instanceof ErrApi && !e.estado ? e.message : 'No se pudo actualizar. Ves lo último que descargaste.';
    if (sinc.manual) avisar(sinc.error || 'Vuelve a entrar para recibir cambios');
  } finally {
    sinc.va = false; sinc.areas = {}; const v = ruta()[0];
    if (repintar || (cambios && !hoja.open && !q && !['d', 'revisar', 'personas'].includes(v))) quieto(); else estadoSinc();
    primerosPasos();
  }
}
const sin18 = () => !aj.con18;
const sigue = id => id === 'comunes' || !!aj.sigo && idsDe(id).some(i => aj.sigo.includes(i)); // lo general de un área baja con cualquiera de sus departamentos
const sinBajar = id => { const l = idsDe(id); if (!CON || l.some(sigue) || docs.some(d => l.includes(d.area))) return null; const t = l.reduce((t, i) => ({n: t.n + (aj.nube?.[i]?.n || 0), bytes: t.bytes + (aj.nube?.[i]?.bytes || 0)}), {n: 0, bytes: 0}); return t.n ? t : null; };
function primerosPasos() {
  if (!ses?.perfil?.activo || claveObligada() || ses.muerta || hoja.open || sinc.va || ruta()[0] === 'd') return;
  if (ses.perfil.cambiar_clave && !ses.luego) hojaMiClave(true); else if (!aj.sigo && aj.nube) hojaElegir();
}
function hojaElegir() {
  const hojas = areas.filter(a => !hijos(a.id).length), ck = hojas.map(a => el('input', {type: 'checkbox', value: a.id, checked: sigue(a.id), disabled: a.id === 'comunes', onchange: () => pinta()})), elegidas = () => { const s = new Set(ck.filter(c => c.checked).map(c => c.value)); for (const id of [...s]) s.add(cima(area(id)).id); return [...s]; }, b = el('button.btn.pri', {onclick: async () => {
    const ids = elegidas(), fuera = areas.filter(a => !ids.includes(a.id)).map(a => a.id);
    for (const c of await todos('docs')) if (c.srvMod && !c.pend && fuera.includes(c.area)) { await escribir(['docs', 'archivos', 'textos'].map(s => [s, null, c.id])); docs = docs.filter(d => d.id !== c.id); textos.delete(c.id); }
    await ajustar('sigo', ck.filter(c => c.checked).map(c => c.value)); cerrarHoja(); quieto(); sincronizar(true);
  }}), pinta = () => { const f = elegidas().filter(id => !docs.some(d => d.area === id && d.srvMod)).reduce((t, id) => t + (aj.nube?.[id]?.bytes || 0), 0); b.textContent = f ? `Guardar y descargar ${peso(f)}` : 'Guardar'; };
  pinta(); abrirHoja(el('h2', {}, 'Áreas en este teléfono'), el('p.sec', {}, 'Elige las que quieres tener sin señal. Las demás las puedes descargar cuando las necesites.'),
    hojas.map((a, i) => [esDepto(a) && cima(hojas[i - 1]) !== cima(a) && el('h3', {}, cima(a).nombre), el('label.op', {}, ck[i], el('span', {}, a.nombre, el('span.sec', {}, a.id === 'comunes' ? 'Siempre se descarga' : aj.nube?.[a.id] ? `${n_docs(aj.nube[a.id].n)}, ${peso(aj.nube[a.id].bytes)}` : 'Sin documentos')))]), el('div.pila', {}, b, aj.sigo && el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function bajarArea(id) { if (!navigator.onLine) return avisar('Necesitas internet para descargar esta área'); await ajustar('sigo', [...new Set([...(aj.sigo || []), ...idsDe(id)])]); pintar(); sincronizar(true); }
async function bajarDoc(f) {
  const [b, i] = await Promise.all([f.archivo, f.indice].map(r => pedir('/storage/v1/object/authenticated/documentos/' + enSerie(r), {blob: true}))), n = datosDe(f);
  const {hash, blob} = await preparar(new Blob([b], {type: MIME[ext(n.archivo)] || 'application/octet-stream'}), n.archivo); if (hash !== f.hash) throw new Error('Archivo incompleto');
  const x = JSON.parse(await i.text()), prev = docs.find(d => d.id === f.id);
  const d = {id: f.id, fav: false, visto: 0, ...prev, ...n, mini: /^data:image\/jpeg;base64,[\w+/=]*$/.test(x.mini || '') ? x.mini : null}, tx = {id: f.id, paginas: (x.paginas || []).map(String), medidas: x.medidas || null}; delete d._n;
  if (aj.listas?.includes(f.area)) d.nov = prev ? 'Actualizado' : 'Nuevo';
  await escribir(await ops(d, blob, tx)); docs = docs.filter(y => y.id !== d.id); docs.push(d); textos.set(d.id, tx);
}

const porPublicar = () => { const l = docs.filter(d => (d.pend || (!d.srvMod && !d.sol)) && !d.nuevo && d.area), n = l.length + (aj.borrados || []).length + areas.filter(a => a.pend).length + cats.filter(c => c.pend).length + (aj.borradosA || []).length + (aj.borradosT || []).length + ['contactos', 'formatos', 'minas'].filter(k => aj.cfg?.[k]?.pend).length; return {l, n}; };
function hojaPublicar() {
  const {l, n} = porPublicar(), b = aj.borrados || [], otros = n - l.length - b.length, lista = (t, x) => x.length > 0 && [el('h3', {}, t), el('ul.res', {}, x.slice(0, 15).map(d => el('li', {}, d.titulo, d.area && el('span.sec', {}, ' ' + area(d.area)?.nombre))), x.length > 15 && el('li.sec', {}, `y ${x.length - 15} más`))];
  abrirHoja(el('h2', {}, 'Publicar cambios'), el('p.sec', {}, 'Los verán las personas con acceso a cada área la próxima vez que abran la app con internet.'), aj.control?.aprobacion && l.some(d => !esExterno(d) && d.srvArch?.hash !== d.hash) && el('p', {}, 'Los documentos nuevos de Worldfine se envían primero a aprobación. Lo que entrega el mandante se publica directo.'), lista('Nuevos o modificados', l), lista('Se retiran', b), otros > 0 && el('p', {}, `También ${otros} cambio${otros > 1 ? 's' : ''} en áreas, contactos o listas.`),
    el('div.pila', {}, el('button.btn.pri', {onclick: publicar}, 'Publicar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function publicar() {
  if (!navigator.onLine) { cerrarHoja(); return avisar('Necesitas internet para publicar. Tus cambios siguen guardados aquí.'); }
  if (sinc.va) return avisar('Espera a que termine la descarga');
  const {l} = porPublicar(), que = el('p.sec', {style: {'overflow-wrap': 'anywhere'}}, 'Preparando'), barra = el('progress', {max: l.length || 1, value: 0}), malos = []; ocupado = true; hoja.dataset.fija = 1; abrirHoja(el('h2', {}, 'Publicando'), que, barra);
  const subirFila = (t, j) => pedir(`/rest/v1/${t}?on_conflict=id`, {metodo: 'POST', json: j, cab: {Prefer: 'resolution=merge-duplicates,return=representation'}}), motivo = e => /requiere aprobaci/i.test(e.message) ? 'ahora requiere aprobación: vuelve a publicar' : /quién entrega/i.test(e.message) ? 'solo el encargado de la app puede cambiar «Lo entrega» en un documento ya publicado' : e.estado === 403 || /row-level|policy/i.test(e.message) ? 'no tienes permiso en esa área' : /foreign key/i.test(e.message) ? 'todavía tiene trabajadores, registros o departamentos asociados' : e.estado === 413 || /size/i.test(e.message) ? 'pesa más de 50 MB' : e.message;
  const borrarArch = async r => { if (r.length) await pedir('/storage/v1/object/documentos', {metodo: 'DELETE', json: {prefixes: r}}).catch(console.warn); };
  let corte = null, aRevision = 0;
  try {
    await leerControl();
    const intento = async (nombre, fn) => { try { await fn(); return true; } catch (e) { if (sinRed(e) || ses.muerta) throw e; console.warn(e); malos.push(`${nombre}: ${motivo(e)}`); return false; } };
    for (const a of areas.filter(a => a.pend).sort((x, y) => !!x.padre - !!y.padre)) await intento(a.nombre, async () => { await subirFila('areas', {id: a.id, nombre: a.nombre, color: a.color, orden: a.orden, restringida: !!a.restringida, ...(!sin18() && {padre: a.padre || null})}); a.pend = false; a.srv = true; await escribir([['areas', a]]); });
    for (const c of cats.filter(c => c.pend)) await intento(c.nombre, async () => { await subirFila('tipos', {id: c.id, nombre: c.nombre, claves: c.claves || '', area: c.area || '', orden: c.orden, ...(!sin16 && c.dias !== undefined && {dias: c.dias, externo: !!c.externo})}); c.pend = false; c.srv = true; await escribir([['cats', c]]); });
    for (const k of ['contactos', 'formatos', 'minas']) if (aj.cfg?.[k]?.pend) await intento({contactos: 'Contactos y radio', formatos: 'Documentos de terreno', minas: 'Minas'}[k], async () => { await subirFila('config', {id: k, valor: aj.cfg[k].valor}); aj.cfg[k].pend = false; await ajustar('cfg', aj.cfg); });
    for (const [i, d] of l.entries()) {
      que.textContent = `${i + 1} de ${l.length}: ${d.titulo}`; barra.value = i;
      await intento(d.titulo, async () => {
        const pide = !!aj.control?.aprobacion && !esExterno(d) && d.srvArch?.hash !== d.hash; let s = pide ? d.solArch : d.srvArch, viejo = null;
        const soloIndice = s && s.hash === d.hash && s.area === d.area;
        if (!soloIndice || d.reindice) {
          const indice = () => new Blob([JSON.stringify({paginas: t?.paginas || [], medidas: t?.medidas || null, mini: d.mini || null})]);
          const blob = await leerArchivo(d); if (blob.size > 52428800) throw new ErrApi('pesa más de 50 MB');
          const base = `${d.area}/${d.id}/${uid()}`, e = ext(d.archivo).replace(/[^a-z0-9]/g, ''), t = textos.get(d.id), n = {archivo: base + (e ? '.' + e : ''), indice: base + '.json', hash: d.hash, area: d.area};
          const subir = (r, b, tipo) => pedir('/storage/v1/object/documentos/' + enSerie(r), {metodo: 'POST', cuerpo: b, cab: {'Content-Type': tipo}});
          if (soloIndice) { n.archivo = s.archivo; await subir(n.indice, indice(), 'application/json'); viejo = {indice: s.indice}; s = n; }
          else { await subir(n.archivo, blob, blob.type || 'application/octet-stream'); await subir(n.indice, indice(), 'application/json'); viejo = s; s = n; }
        }
        const fila = {area: d.area, hash: d.hash, tam: d.tam, archivo: s.archivo, indice: s.indice, meta: {...Object.fromEntries(Object.keys(META).map(k => [k, d[k] ?? META[k]])), origen: esExterno(d) ? 'externo' : 'interno'}};
        if (pide) { await subirFila('solicitudes', {id: `${d.id}-${d.hash.slice(0, 8)}`, doc: d.id, ...fila}); Object.assign(d, {sol: 'revision', solArch: s, pend: false}); delete d.comentario; delete d.reindice; await guardar(d); aRevision++; return; }
        let f; try { [f] = await subirFila('documentos', {id: d.id, ...fila}); }
        catch (e) { if (s !== d.srvArch) await borrarArch(soloIndice ? [s.indice] : [s.archivo, s.indice]); throw e; }
        Object.assign(d, {srvMod: f.mod, srvArch: s, pend: false, aprob: f.aprob || null}); delete d.reindice; delete d.sol; delete d.solArch; await guardar(d); if (viejo) await borrarArch([viejo.archivo, viejo.indice].filter(Boolean));
      });
    }
    for (const b of [...(aj.borrados || [])]) if (await intento(b.titulo, async () => { await pedir('/rest/v1/documentos?id=eq.' + encodeURIComponent(b.id), {metodo: 'DELETE'}); await borrarArch(b.rutas); })) await ajustar('borrados', aj.borrados.filter(x => x !== b));
    for (const [k, t] of [['borradosA', 'areas'], ['borradosT', 'tipos']]) for (const id of [...(aj[k] || [])]) if (await intento('Área o tipo eliminado', () => pedir(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`, {metodo: 'DELETE'}))) await ajustar(k, aj[k].filter(x => x !== id));
  } catch (e) { console.warn(e); corte = ses.muerta ? 'Tu sesión terminó. Vuelve a entrar y publica de nuevo.' : 'Se cortó la conexión. Lo que falta quedó pendiente: vuelve a publicar.'; }
  ocupado = false; delete hoja.dataset.fija; cerrarHoja(); quieto();
  if (corte || malos.length) abrirHoja(el('h2', {}, 'Quedaron cambios sin publicar'), corte && el('p', {}, corte), malos.map(m => el('p', {}, m)), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido'))); else avisar(aRevision ? (aRevision === l.length ? 'Enviado a aprobación' : 'Publicado. Lo de Worldfine espera aprobación') : 'Publicado');
  sincronizar();
}

/* estado de la conexión en pantalla */
const cuando = t => { const d = new Date(t), h = d.toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit', hour12: false}); return d.toDateString() === new Date().toDateString() ? 'hoy a las ' + h : `el ${d.toLocaleDateString('es-CL')} a las ${h}`; };
const lineaSinc = modo => { const n = el('div.sinc', {'aria-live': modo === 'botones' ? null : 'polite', 'data-modo': modo}); llenarSinc(n); return n; };
function llenarSinc(n) {
  const p = puedeEditar() ? porPublicar().n : 0;
  const m = n.dataset.modo, al = el('p.estado.sec', {}, sinc.va ? sinc.texto : aj.sincronizado ? 'Actualizado ' + cuando(aj.sincronizado) : 'Aún no se descargan documentos');
  if (m === 'texto') return n.replaceChildren(al);
  n.replaceChildren(...[
    sinc.va ? m !== 'botones' && el('div.estado', {}, el('span', {}, sinc.texto), sinc.total > 0 && el('progress', {max: sinc.total, value: sinc.hecho}))
      : ses?.muerta ? el('button.linea.mal', {onclick: () => { ses.salir = true; pintar(); }}, 'Vuelve a entrar para recibir cambios', ico('sigue'))
      : sinc.espera ? el('button.linea', {onclick: () => sincronizar(true)}, `Descargar ${n_docs(sinc.espera.n)} (${peso(sinc.espera.bytes)})`, ico('baja'))
      : sinc.error ? el('button.linea', {onclick: () => sincronizar(true)}, el('span', {}, sinc.error, el('span.sec', {style: {display: 'block', 'font-weight': 400}}, 'Toca para reintentar')))
      : m !== 'botones' && al,
    p > 0 && el('button.linea.pub', {onclick: hojaPublicar}, `Publicar ${p} cambio${p > 1 ? 's' : ''}`, ico('sigue'))
  ].filter(Boolean));
}
const estadoSinc = () => {
  document.querySelectorAll('.sinc').forEach(llenarSinc); document.body.classList.toggle('sincronizando', sinc.va);
  const t = $('.traza'); if (t) { t.classList.toggle('corre', sinc.va && !sinc.total); t.style.setProperty('--p', sinc.va && sinc.total ? Math.round(100 * sinc.hecho / sinc.total) : 100); }
  for (const b of document.querySelectorAll('.sep')) { const x = idsDe(b.dataset.area).map(i => sinc.areas?.[i]).filter(Boolean).reduce((t, y) => ({h: (t?.h || 0) + y.h, t: (t?.t || 0) + y.t}), null); b.classList.toggle('bajando', !!x); if (x) { b.style.setProperty('--p', 100 * x.h / x.t + '%'); b.querySelector('.pie').replaceChildren(`Descargando ${x.h} de ${x.t}`); } }
};

/* cuentas */
function sinAcceso() { // devuelve la pantalla a mostrar cuando no puede entrar
  if (claveSecreta) return () => vista.append(el('h1', {}, 'Clave equivocada'), el('p', {}, 'En config.js está la clave secreta de Supabase. Cámbiala por la «publishable» y genera una secreta nueva, porque esta quedó expuesta.'));
  if (recupera) return vRecupera;
  if (!ses?.perfil || ses.salir || (ses.muerta && Date.now() - ses.muerta > 15 * 864e5)) return vEntrar;
  return !ses.perfil.activo ? vEspera : claveObligada() ? vClaveNueva : null;
}
let recupera = null;
if (CON && /(^#|&)(access_token|error_code|error)=/.test(location.hash)) {
  const p = new URLSearchParams(location.hash.slice(1)); recupera = p.get('type') === 'recovery' && p.get('access_token') ? {acceso: p.get('access_token')} : p.get('error') || p.get('error_code') ? {vencido: true} : null;
  history.replaceState(history.state, '', location.pathname);
}
const claveObligada = () => !!(ses?.perfil?.con_rut && ses.perfil.cambiar_clave); // entró con la clave temporal
const DOMINIO_RUT = '@rut.invalid'; // Supabase exige un correo: las cuentas con RUT usan uno que no existe
const pedirAcceso = async j => { try { return await pedir('/functions/v1/accesos', {metodo: 'POST', json: j}); } catch (e) { if (e.estado === 404 && /not found/i.test(e.message)) e.message = 'falta crear la función «accesos» en Supabase'; if (e.estado === 401 && /jwt/i.test(e.message)) e.message = 'en Supabase, abre la función «accesos» y desactiva «Verify JWT»'; throw e; } };
function vEntrar() {
  const c = el('input', {type: 'text', id: 'correo', autocomplete: 'username', autocapitalize: 'none', spellcheck: false, required: true, value: ses?.correo || rutBonito(ses?.rut), onblur: () => { const x = !c.value.includes('@') && rutValido(c.value); if (x) c.value = rutBonito(x); }}), k = el('input', {type: 'password', id: 'pass', autocomplete: 'current-password', required: true}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri.todo', {type: 'submit'}, 'Entrar');
  vista.append(el('div.marca.grande', {}, logo()), el('h1', {}, 'Control Documental WF'), el('p.sec', {style: {'margin-top': '8px'}}, 'Entra con tu RUT. Jefaturas y el encargado de la app, con su correo. Solo necesitas internet esta vez y para recibir cambios.'),
    el('form', {onsubmit: async e => { e.preventDefault(); if (b.disabled) return; const v = c.value.trim(), x = v.includes('@') ? v : rutValido(v); if (!x) { m.textContent = 'Revisa tu RUT: el número o el dígito verificador no calzan.'; return c.focus(); } b.disabled = true; b.textContent = 'Entrando…'; m.textContent = '';
      try { await entrar(x.includes('@') ? x : x.toLowerCase() + DOMINIO_RUT, k.value); } catch (e) { console.warn(e); m.textContent = sinRed(e) ? 'No hay conexión con el servidor. Revisa tu internet.' : e.codigo === 'invalid_credentials' || e.codigo === 'invalid_grant' ? (x.includes('@') ? 'Correo o contraseña incorrectos.' : 'RUT o contraseña incorrectos. Si nunca has entrado o la olvidaste, pide ayuda al encargado de la app.') : e.estado === 429 ? 'Demasiados intentos. Espera unos minutos.' : 'No se pudo entrar: ' + e.message; b.disabled = false; b.textContent = 'Entrar'; } }},
      el('label.c', {}, 'RUT o correo', c), el('label.c', {}, 'Contraseña', k), m, b, el('button.btn.todo.olvido', {type: 'button', onclick: () => hojaOlvide(c.value.trim())}, 'Olvidé mi contraseña'), ses?.salir && el('button.btn.todo', {type: 'button', onclick: () => { delete ses.salir; pintar(); }}, 'Ahora no')));
}
function hojaOlvide(v) {
  const c = el('input', {type: 'email', autocomplete: 'username', inputmode: 'email', autocapitalize: 'none', value: v.includes('@') ? v : ''}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri', {type: 'submit'}, 'Enviarme el enlace');
  abrirHoja(el('h2', {}, 'Olvidé mi contraseña'), el('h3', {}, 'Si entras con RUT'), el('p', {}, 'Pide al encargado de la app que restablezca tu clave. Te dirán cómo entrar y crearás una nueva.'), el('h3', {}, 'Si entras con correo'), el('p', {}, 'Te enviamos un enlace para crear una nueva.'),
    el('form', {onsubmit: async e => { e.preventDefault(); if (b.disabled) return; const x = c.value.trim(); if (!/^\S+@\S+\.\S+$/.test(x)) { m.textContent = 'Escribe tu correo completo.'; return c.focus(); } b.disabled = true; m.textContent = '';
      try { await auth('recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname.replace(/index\.html$/, '')), {email: x}); abrirHoja(el('h2', {}, 'Revisa tu correo'), el('p', {}, `Si ${x} tiene cuenta, en unos minutos llegará un enlace. Ábrelo en este teléfono. Mira también en correo no deseado.`), el('p.sec', {}, 'Si no llega, pide al encargado de la app que restablezca tu contraseña.'), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido'))); }
      catch (e) { console.warn(e); b.disabled = false; m.textContent = sinRed(e) ? 'Necesitas internet.' : e.estado === 429 ? 'Ya se enviaron varios correos. Prueba más tarde o pide al encargado de la app que la restablezca.' : 'No se pudo enviar el correo. Pide al encargado de la app que restablezca tu contraseña.'; } }},
      el('label.c', {}, 'Correo', c), m, el('div.pila', {}, b, el('button.btn', {type: 'button', onclick: cerrarHoja}, 'Cancelar'))));
}
function vRecupera() {
  if (recupera.vencido) return vista.append(el('div.marca.grande', {}, logo()), el('h1', {}, 'El enlace ya no sirve'), el('p', {style: {'margin-top': '12px'}}, 'Venció o ya se usó. Pide uno nuevo desde «Olvidé mi contraseña».'), el('div.pila', {}, el('button.btn.pri', {onclick: () => { recupera = null; pintar(); }}, 'Volver')));
  const x = el('input', {type: 'password', id: 'clave1', autocomplete: 'new-password'}), y = el('input', {type: 'password', id: 'clave2', autocomplete: 'new-password'}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri.todo', {type: 'submit'}, 'Guardar y entrar');
  vista.append(el('div.marca.grande', {}, logo()), el('h1', {}, 'Crea una contraseña nueva'), el('p.sec', {style: {'margin-top': '8px'}}, 'De al menos 8 caracteres.'), el('form', {onsubmit: async e => { e.preventDefault(); if (b.disabled) return; m.textContent = claveDebil(x.value) || (x.value !== y.value ? 'Las dos no coinciden.' : ''); if (m.textContent) return; b.disabled = true;
    try { const u = await auth('user', {password: x.value}, 'PUT', recupera.acceso); recupera = null; await entrar(u.email, x.value); if (ses.perfil.cambiar_clave) { await pedir('/rest/v1/rpc/clave_cambiada', {metodo: 'POST', json: {}}).catch(console.warn); ses.perfil.cambiar_clave = false; await guardarSes(); } avisar('Contraseña guardada'); }
    catch (e) { console.warn(e); if (!recupera) return pintar(); if ([401, 403].includes(e.estado)) { recupera = {vencido: true}; return pintar(); } b.disabled = false; m.textContent = sinRed(e) ? 'Necesitas internet para guardarla.' : e.codigo === 'same_password' ? 'Elige una distinta a la anterior.' : e.codigo === 'weak_password' ? 'Es muy fácil de adivinar. Prueba con otra.' : 'No se pudo guardar: ' + e.message; } }},
    el('label.c', {}, 'Contraseña nueva', x), el('label.c', {}, 'Repítela', y), m, b, el('button.btn.todo', {type: 'button', style: {'margin-top': '10px'}, onclick: () => { recupera = null; pintar(); }}, 'Cancelar')));
}
async function entrar(correo, pass) {
  const j = await auth('token?grant_type=password', {email: correo, password: pass}), previo = await leer('ajustes', 'ultimo');
  if (previo && previo !== j.user.id) { await borrarDelTelefono(true); await ajustar('sigo', undefined); await ajustar('nube', undefined); await ajustar('listas', undefined); await ajustar('leidas', undefined); await ajustar('porEnviar', undefined); for (const k of ['control', 'vig', 'obs', 'obsEnviar', 'obsVistas', 'trab', 'alertas', 'ultimaSalida', 'mina', 'ultimaMina', 'flota']) await ajustar(k, undefined); } // otra persona en el mismo teléfono
  ses = {...tomar(j), id: j.user.id, ...(j.user.email.endsWith(DOMINIO_RUT) ? {correo: '', rut: j.user.email.slice(0, -DOMINIO_RUT.length).toUpperCase()} : {correo: j.user.email}), perfil: null};
  const [pf] = await pedir('/rest/v1/perfiles?select=*&id=eq.' + ses.id); ses.perfil = pf || {activo: false};
  await ajustar('ultimo', ses.id); await guardarSes(); salidas = await misSalidas(); charlas = await misCharlas(); ir('', true); sincronizar();
}
function vEspera() {
  vista.append(el('div.marca.grande', {}, logo()), el('h1', {}, 'Tu acceso no está activo'), el('p', {style: {'margin-top': '12px'}}, `Pide al encargado de la app que active tu cuenta: ${ses.perfil?.nombre || ses.correo || rutBonito(ses.rut)}`),
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { await sincronizar(); if (ses && !ses.perfil?.activo) avisar('Todavía no está activo'); }}, 'Revisar de nuevo'), el('button.btn', {onclick: salir}, 'Entrar con otra cuenta')));
}
async function guardarClaveRut(clave) { // la revisa y la guarda la función; después se vuelve a entrar con la nueva
  await pedirAcceso({accion: 'clave', clave}); const j = await auth('token?grant_type=password', {email: ses.rut.toLowerCase() + DOMINIO_RUT, password: clave}); Object.assign(ses, tomar(j)); delete ses.muerta; ses.perfil.cambiar_clave = false; await guardarSes();
}
const claveDebil = v => { const n = v.toLowerCase().replace(/[^0-9k]/g, ''), u = (!recupera && ses?.rut || '').toLowerCase().replace('-', '').slice(0, 6); return v.length < 8 ? 'Usa al menos 8 caracteres.' : u && n.includes(u) ? 'No uses los números de tu RUT.' : new Set(v).size < 4 ? 'Es muy fácil de adivinar. Prueba con otra.' : ''; };
function vClaveNueva() { // obligatoria: no hay forma de seguir sin crearla
  const x = el('input', {type: 'password', id: 'clave1', autocomplete: 'new-password'}), y = el('input', {type: 'password', id: 'clave2', autocomplete: 'new-password'}), v = el('input', {type: 'checkbox', onchange: () => { x.type = y.type = v.checked ? 'text' : 'password'; }}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri.todo', {type: 'submit'}, 'Guardar y entrar');
  vista.append(el('div.marca.grande', {}, logo()), el('h1', {}, 'Crea tu contraseña'), el('p.sec', {style: {'margin-top': '8px'}}, `${(ses.perfil.nombre || '').split(' ')[0] || 'Hola'}, la clave con que entraste es temporal. Elige una propia de al menos 8 caracteres, que no lleve tu RUT.`),
    el('form', {onsubmit: async e => { e.preventDefault(); if (b.disabled) return; m.textContent = claveDebil(x.value) || (x.value !== y.value ? 'Las dos no coinciden.' : ''); if (m.textContent) return; b.disabled = true; b.textContent = 'Guardando…';
      try { await guardarClaveRut(x.value); pintar(); avisar('Contraseña guardada'); sincronizar(); } catch (e) { console.warn(e); m.textContent = sinRed(e) ? 'Necesitas internet para guardarla.' : e.message; b.disabled = false; b.textContent = 'Guardar y entrar'; } }},
      el('label.c', {}, 'Contraseña nueva', x), el('label.c', {}, 'Repítela', y), el('label.op', {}, v, 'Mostrar lo que escribo'), m, b, el('button.btn.todo', {type: 'button', style: {'margin-top': '10px'}, onclick: salir}, 'Entrar con otra cuenta')));
}
async function salir() {
  await quitarAvisos().catch(() => {}); const t = ses?.acceso; if (t && navigator.onLine) auth('logout?scope=local', undefined, 'POST', t).catch(() => {});
  await borrarDelTelefono(); ses = null; await escribir([['ajustes', null, 'sesion'], ['ajustes', null, 'sincronizado'], ['ajustes', null, 'sigo'], ['ajustes', null, 'nube'], ['ajustes', null, 'listas'], ['ajustes', null, 'leidas'], ['ajustes', null, 'porEnviar'], ...['control', 'vig', 'obs', 'obsVistas', 'trab', 'alertas', 'ultimaSalida', 'mina', 'ultimaMina', 'flota', 'avisosC', 'avisosOn'].map(k => ['ajustes', null, k])]); aj.avisosC = aj.avisosOn = undefined; aj.flota = aj.mina = aj.ultimaMina = aj.control = aj.vig = aj.obs = aj.obsVistas = aj.trab = aj.alertas = aj.ultimaSalida = undefined; aj.sincronizado = 0; aj.sigo = aj.nube = aj.listas = aj.leidas = aj.porEnviar = undefined; q = ''; cerrarHoja(); pintar();
}
function hojaSalir() { const p = puedeEditar() ? porPublicar().n : 0; abrirHoja(el('h2', {}, 'Cerrar sesión'), el('p', {}, 'Se borran de este teléfono los documentos descargados. Para verlos de nuevo tendrás que entrar con internet.'), p > 0 && el('p.mal', {}, `Tienes ${p} cambio${p > 1 ? 's' : ''} sin publicar.`), sinEnviar() > 0 && el('p.mal', {}, 'Tienes documentos de terreno sin enviar. Envíalos antes de cerrar sesión.'), charlas.length > 0 && el('p.mal', {}, 'Tienes charlas sin enviar. Envíalas antes de cerrar sesión.'), colaMina().length > 0 && el('p.mal', {}, 'Tienes marcas de entrada o salida de mina sin enviar. Conéctate a internet antes de cerrar sesión.'), colaFlota().length > 0 && el('p.mal', {}, 'Tienes anotaciones de camionetas sin enviar. Conéctate a internet antes de cerrar sesión.'), el('div.pila', {}, el('button.btn.mal', {onclick: salir}, 'Cerrar sesión'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar'))); }
function hojaMiClave(primera) {
  const x = el('input', {type: 'password', autocomplete: 'new-password'}), y = el('input', {type: 'password', autocomplete: 'new-password'}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri', {type: 'submit'}, 'Guardar contraseña');
  abrirHoja(el('h2', {}, primera ? 'Crea tu propia contraseña' : 'Cambiar contraseña'), primera && el('p.sec', {}, 'Reemplaza la que te entregaron.'), el('form', {onsubmit: async e => { e.preventDefault();
    if ((m.textContent = claveDebil(x.value))) return; if (x.value !== y.value) { m.textContent = 'Las dos no coinciden.'; return; }
    b.disabled = true; try { if (ses.vence - Date.now() < 6e4) await renovar(); if (ses.perfil.con_rut) await guardarClaveRut(x.value); else { await auth('user', {password: x.value}, 'PUT', ses.acceso); await pedir('/rest/v1/rpc/clave_cambiada', {metodo: 'POST', json: {}}); } ses.perfil.cambiar_clave = false; await guardarSes(); cerrarHoja(); avisar('Contraseña guardada'); primerosPasos(); }
    catch (e) { b.disabled = false; m.textContent = sinRed(e) ? 'Necesitas internet para cambiarla.' : e.codigo === 'same_password' ? 'Elige una distinta a la actual.' : e.codigo === 'weak_password' ? 'Es muy fácil de adivinar. Prueba con otra.' : 'No se pudo cambiar: ' + e.message; } }},
    el('label.c', {}, 'Contraseña nueva', x), el('label.c', {}, 'Repítela', y), m, el('div.pila', {}, b, el('button.btn', {type: 'button', onclick: () => { cerrarHoja(); if (primera) { ses.luego = true; primerosPasos(); } }}, primera ? 'Más tarde' : 'Cancelar'))));
}
const seccionCuenta = () => [el('h2', {}, 'Tu cuenta'), el('p', {}, ses.perfil.nombre || ses.correo, el('span.sec', {style: {display: 'block'}}, [esAdmin() && 'Encargado de la app', puedeEditar() && 'Sube documentos', esApr() && 'Aprueba', esJef() && 'Ve Jefatura'].filter(Boolean).join(', ') || 'Lectura')), lineaSinc(),
  el('div.pila', {}, el('button.btn.pri', {onclick: () => sincronizar(true)}, 'Actualizar ahora'), aj.nube && el('button.btn', {onclick: hojaElegir}, 'Elegir áreas en este teléfono'), esAdmin() && el('a.btn', {href: '#personas'}, 'Personas y permisos'), veTodos() && el('a.btn', {href: '#trabajadores'}, 'Trabajadores'), (controla() || supervisa()) ? el('a.btn', {href: '#control'}, 'Control documental') : [el('a.btn', {href: '#vigencias'}, 'Mis vigencias'), el('a.btn', {href: '#observaciones'}, 'Mis observaciones')], el('button.btn', {onclick: () => hojaMiClave()}, 'Cambiar contraseña'), el('button.btn.mal', {onclick: hojaSalir}, 'Cerrar sesión'))];
function hojaRestablecer(p) {
  const q1 = p.nombre || p.correo, m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri', {onclick: async () => { b.disabled = true; m.textContent = '';
    try { const {clave} = await pedirAcceso({accion: 'restablecer', usuario: p.id}), x = `Tu contraseña temporal de Control Documental WF es:\n${clave}\n\nEntra con tu correo en ${location.origin + location.pathname.replace(/index\.html$/, '')} y crea una propia.`;
      hoja.dataset.fija = 1; abrirHoja(el('h2', {}, 'Contraseña temporal'), el('p', {}, `Mándasela a ${q1} en privado. No se volverá a mostrar.`), el('p.cita.clave', {}, clave), el('div.pila', {}, el('button.btn.pri', {onclick: async () => { if (navigator.share) { try { await navigator.share({text: x}); return; } catch (e) { if (e.name === 'AbortError') return; } } navigator.clipboard.writeText(x).then(() => avisar('Copiado: pégalo en el mensaje'), () => avisar('No se pudo copiar')); }}, 'Compartir'), el('button.btn', {onclick: () => { delete hoja.dataset.fija; cerrarHoja(); }}, 'Ya la envié'))); }
    catch (e) { console.warn(e); b.disabled = false; m.textContent = sinRed(e) ? 'No hay conexión con la función «accesos».' : /desconocida/.test(e.message) ? 'Falta actualizar la función «accesos» en Supabase a la versión 2.1.' : faltaTabla(e) && !/falta crear/.test(e.message) ? 'Falta ejecutar supabase_v2.1.sql en Supabase.' : 'No se pudo: ' + e.message; } }}, 'Restablecer');
  abrirHoja(el('h2', {}, 'Restablecer contraseña'), el('p', {}, `La contraseña actual de ${q1} dejará de servir y se cerrará su sesión. Verás una temporal para enviársela.`), m, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function vPersonas() {
  if (!esAdmin()) return ir('', true);
  const cuerpo = el('div', {}, el('p.sec', {}, 'Cargando…')); vista.append(cabecera('Personas'), el('p.sec', {}, 'Jefaturas y el encargado de la app entran con correo: esas cuentas se crean en Supabase. Los demás entran con RUT: su acceso se crea en Trabajadores.'), cuerpo);
  let l; try { l = await todasLasFilas('perfiles', 'activo,correo'); } catch { cuerpo.replaceChildren(el('p.mal', {}, 'No se pudo cargar la lista. Revisa tu internet y vuelve a abrirla.')); return; }
  const permiso = (p, k, n) => { const b = el('button.chip', {'aria-pressed': String(p[k]), disabled: p.id === ses.id && !['jefatura', 'editor', 'aprobador'].includes(k), onclick: async () => { b.disabled = true; try { const [r] = await pedir('/rest/v1/perfiles?id=eq.' + p.id, {metodo: 'PATCH', json: {[k]: !p[k]}, cab: {Prefer: 'return=representation'}}); if (!r) throw new Error('sin permiso'); p[k] = r[k]; if (k === 'activo') return pinta(); b.setAttribute('aria-pressed', String(p[k])); } catch (e) { console.warn(e); avisar('No se guardó el cambio. Revisa tu internet.'); } b.disabled = false; }}, n); return b; };
  const persona = p => { const n = el('input.campo', {value: p.nombre, placeholder: 'Nombre', 'aria-label': 'Nombre de ' + p.correo, onchange: async () => { try { await pedir('/rest/v1/perfiles?id=eq.' + p.id, {metodo: 'PATCH', json: {nombre: n.value.trim()}, cab: {Prefer: 'return=representation'}}); p.nombre = n.value.trim(); } catch { avisar('No se guardó el nombre'); } }});
    const ar = 'area' in p && el('select.campo', {'aria-label': 'Área de ' + p.correo, onchange: async () => { const antes = p.area || ''; try { await areaEnNube(ar.value); const [r] = await pedir('/rest/v1/perfiles?id=eq.' + p.id, {metodo: 'PATCH', json: {area: ar.value || null}, cab: {Prefer: 'return=representation'}}); if (!r) throw new Error('sin permiso'); p.area = r.area; avisar('Área guardada'); } catch (e) { console.warn(e); ar.value = antes; avisar(sinRed(e) ? 'No se guardó el área. Revisa tu internet.' : sinArea(e) ? SIN_AREA : e.message); } }}, el('option', {value: ''}, 'Sin área asignada'), opArbol(p.area, 'sin departamento'));
    return el('div.persona', {}, p.con_rut ? el('b', {}, p.nombre) : n, el('p.sec.chico', {}, p.con_rut ? ['Entra con RUT', nombreLargo(p.area)].filter(Boolean).join('. ') : p.correo), p.activo && !p.con_rut && ar, el('div.fila', {}, permiso(p, 'activo', p.activo ? 'Activo' : 'Activar'), p.activo && [permiso(p, 'editor', 'Sube documentos'), 'aprobador' in p && permiso(p, 'aprobador', 'Aprueba'), !p.con_rut && [permiso(p, 'jefatura', 'Jefatura'), permiso(p, 'admin', 'Encargado de la app')]]), p.activo && !p.con_rut && p.id !== ses.id && 'con_rut' in p && el('button.btn.chica', {onclick: () => hojaRestablecer(p)}, 'Restablecer contraseña')); };
  const pinta = () => { const e = l.filter(p => !p.activo), a = l.filter(p => p.activo).sort((x, y) => (x.nombre || x.correo).localeCompare(y.nombre || y.correo, 'es')); cuerpo.replaceChildren(...[e.length > 0 && [el('h2', {}, `Sin acceso (${e.length})`), e.map(persona)], el('h2', {}, `Con acceso (${a.length})`), a.map(persona)].flat(9).filter(Boolean)); };
  pinta();
}

/* ---------- listas compartidas: contactos y documentos de terreno ---------- */
const CFG_BASE = {minas: [{id: 'cn', nombre: 'Candelaria Norte', une: 'candelaria', nota: 'Internet en portal y barrio cívico', sectores: ['Barrio cívico']}, {id: 'cs', nombre: 'Candelaria Sur', une: 'candelaria', nota: 'Internet en portal y barrio cívico', sectores: ['Barrio cívico']}, {id: 'ms', nombre: 'Mina Santos', nota: 'Internet solo en el portal', sectores: []}], contactos: [], formatos: [{id: 'aro', nombre: 'ARO', obligatorio: true}, {id: 'manos', nombre: 'Check list de manos', obligatorio: true, persona: true}, {id: 'fatiga', nombre: 'Fatiga y somnolencia', obligatorio: true}]};
const cfg = k => aj.cfg?.[k]?.valor || CFG_BASE[k];
const porPersona = f => f.persona ?? /\bmanos\b/i.test(f.nombre); // uno por cada persona que baja; los demás son uno por equipo
const guardarCfg = (k, valor) => ajustar('cfg', {...aj.cfg, [k]: {...aj.cfg?.[k], valor, pend: !!CON}});
const supervisa = () => !CON || !!(ses?.perfil?.activo && (ses.perfil.editor || ses.perfil.jefatura || ses.perfil.admin));
const nombreSeguro = s => s.replace(/[\\/:*?"<>|\x00-\x1f]/g, '-').replace(/[. ]+$/, '').slice(0, 110) || 'Documento';
const faltaTabla = e => e instanceof ErrApi && (e.estado === 404 || /schema cache|does not exist|Bucket not found/i.test(e.message));
let sinTablas = false; // falta ejecutar la actualización 1.5 en Supabase

async function sincronizarTerreno() { // contactos, listas, lecturas y registros; nunca detiene la descarga de documentos
  try {
    const c = {...aj.cfg}; let cambio = false;
    for (const f of await pedir('/rest/v1/config?select=*')) if (!c[f.id]?.pend && c[f.id]?.mod !== f.mod && Array.isArray(f.valor)) { c[f.id] = {valor: f.valor, mod: f.mod}; cambio = true; }
    if (cambio) { await ajustar('cfg', c); if (['', 'contactos', 'terreno', 'mina'].includes(ruta()[0]) && !hoja.open && !q) quieto(); }
    for (const x of [...(aj.porEnviar || [])]) { await pedir('/rest/v1/lecturas', {metodo: 'POST', json: x, cab: {Prefer: 'resolution=ignore-duplicates,return=minimal'}}).catch(e => { if (sinRed(e) || faltaTabla(e)) throw e; console.warn(e); }); await ajustar('porEnviar', aj.porEnviar.filter(y => y !== x)); }
    const mias = await pedir(`/rest/v1/lecturas?select=doc,hash&usuario=eq.${ses.id}`); await ajustar('leidas', [...new Set([...mias.map(x => x.doc + ':' + x.hash), ...(aj.porEnviar || []).map(x => x.doc + ':' + x.hash)])]);
    sinTablas = false; const nc = await enviarCharlas(); if (nc) { avisar(nc > 1 ? `Charlas enviadas: ${nc}` : 'Charla enviada'); if (['charlas', 'charla', 'terreno'].includes(ruta()[0]) && !hoja.open && !q) quieto(); } const n = await enviarSalidas(); if (n) { avisar(`Documentos de terreno enviados: ${n}`); if (['', 'terreno', 'salida'].includes(ruta()[0]) && !hoja.open && !q) quieto(); }
  } catch (e) { if (faltaTabla(e)) sinTablas = true; else if (sinRed(e) || ses?.muerta) throw e; else console.warn(e); }
}

/* contactos y radio */
const GRUPOS = ['Emergencia', 'Radio', 'Contactos'];
function vContactos() {
  const l = cfg('contactos');
  vista.append(el('div.banda', {}, cabecera('Radio y contactos')), ...(l.length ? GRUPOS.map(g => [g, l.filter(x => x.grupo === g)]).filter(x => x[1].length).flatMap(([g, x]) => [el('h2', {}, g), el('ul.contactos', {}, x.map(c => el('li', {}, el(puedeEditar() ? 'button.t' : 'div.t', {onclick: puedeEditar() ? () => hojaContacto(c) : null}, el('b', {}, c.nombre), c.detalle && el('span.sec', {}, c.detalle)), c.canal && el('span.canal', {}, c.canal), c.telefono && el('a.llama', {href: 'tel:' + c.telefono.replace(/[^\d+*#]/g, ''), 'aria-label': `Llamar a ${c.nombre}, ${c.telefono}`}, ico('telefono'), c.telefono))))])
    : [el('div.vacio', {}, el('h2', {}, 'Aún no hay contactos'), el('p', {}, puedeEditar() ? 'Agrega canales de radio, números de emergencia y teléfonos del equipo. Quedan disponibles sin señal.' : 'Cuando se publiquen aparecerán aquí, también sin señal.'))]));
  if (puedeEditar()) vista.append(el('button.btn.pri.todo', {style: {'margin-top': '20px'}, onclick: () => hojaContacto(null)}, 'Agregar contacto o canal'), CON && lineaSinc('botones'));
}
function hojaContacto(c) {
  const v = c || {grupo: 'Radio'}, f = {}, campo = (k, n, at = {}) => el('label.c', {}, n, f[k] = el('input', {type: 'text', value: v[k] || '', autocomplete: 'off', ...at}));
  const g = el('select', {}, GRUPOS.map(x => el('option', {value: x, selected: x === v.grupo}, x))), guarda = async l => { await guardarCfg('contactos', l); cerrarHoja(); quieto(); };
  abrirHoja(el('h2', {}, c ? 'Editar contacto' : 'Contacto o canal nuevo'), el('label.c', {}, 'Grupo', g), campo('nombre', 'Nombre', {placeholder: 'Central de emergencia, Jefe de turno…'}), campo('detalle', 'Detalle', {placeholder: 'Cargo, sector u horario'}), el('div.dos', {}, campo('canal', 'Canal o frecuencia'), campo('telefono', 'Teléfono', {type: 'tel', inputmode: 'tel'})),
    el('div.pila', {}, el('button.btn.pri', {onclick: () => { const n = {id: v.id || uid(), grupo: g.value}; for (const k in f) n[k] = f[k].value.trim(); if (!n.nombre) return f.nombre.focus(); const l = cfg('contactos'); guarda(c ? l.map(x => x === c ? n : x) : [...l, n]); }}, 'Guardar contacto'), c && el('button.btn.mal', {onclick: () => guarda(cfg('contactos').filter(x => x !== c))}, 'Eliminar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function hojaFormatos() {
  const l = cfg('formatos').map(x => ({...x})), caja = el('div', {}), pinta = () => caja.replaceChildren(...l.map((f, i) => { const n = el('input.campo', {value: f.nombre, 'aria-label': 'Nombre del documento', oninput: () => f.nombre = n.value}), o = el('input', {type: 'checkbox', checked: f.obligatorio, onchange: () => f.obligatorio = o.checked}), u = el('input', {type: 'checkbox', checked: porPersona(f), onchange: () => f.persona = u.checked}); return el('div.formato', {}, n, el('label', {}, o, 'Obligatorio'), el('label', {}, u, 'Uno por persona'), boton('cerrar', 'Quitar ' + f.nombre, () => { l.splice(i, 1); pinta(); })); }));
  pinta(); abrirHoja(el('h2', {}, 'Documentos de terreno'), el('p.sec', {}, 'Cada equipo verá esta lista al iniciar una salida. Los que marques «Uno por persona» se piden a cada uno de los que bajan; los demás, uno por equipo.'), caja, el('button.btn.todo', {style: {'margin-top': '12px'}, onclick: () => { l.push({id: uid(), nombre: '', obligatorio: true}); pinta(); caja.lastChild.querySelector('input').focus(); }}, 'Agregar documento'),
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { const x = l.map(f => ({...f, persona: porPersona(f), nombre: f.nombre.trim()})).filter(f => f.nombre); await guardarCfg('formatos', x); cerrarHoja(); quieto(); avisar(CON ? 'Lista guardada. Publícala para que la reciban todos.' : 'Lista guardada'); }}, 'Guardar lista'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}

/* ---------- Leí y entendí ---------- */
const faltaLeer = d => !!(CON && d.confirmar && d.srvMod && !d.sol && !d.nuevo && !d.suelto && !aj.leidas?.includes(d.id + ':' + d.hash));
const porConfirmar = () => docs.filter(faltaLeer);
function vPorLeer() { const l = porConfirmar(); vista.append(el('div.banda', {}, cabecera('Por leer')), l.length ? el('p.sec', {}, 'Abre cada uno, llega al final y confirma. Sirve también sin señal: se envía cuando vuelva.') : el('p', {}, 'Estás al día: no tienes lecturas pendientes.'), el('ul.docs', {}, l.map(d => filaDoc(d, null, true)))); }
function hojaLeido(d, listo) {
  const n = el('input', {type: 'text', autocomplete: 'name', value: ses.perfil.nombre || ''}), m = el('p.mal', {role: 'alert'}), ck = el('input', {type: 'checkbox'});
  abrirHoja(el('h2', {}, 'Confirmar lectura'), el('p', {}, d.titulo, d.version && el('span.sec', {}, ` Rev. ${d.version}`)), el('label.op', {}, ck, 'Leí y entendí este documento'), el('label.c', {}, 'Tu nombre', n), m,
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { if (!ck.checked) { m.textContent = 'Marca la casilla para confirmar.'; return; } if (n.value.trim().length < 3) { m.textContent = 'Escribe tu nombre.'; return n.focus(); }
      await ajustar('porEnviar', [...(aj.porEnviar || []), {doc: d.id, hash: d.hash, titulo: d.titulo, version: d.version || '', area: d.area, nombre: n.value.trim(), leido: new Date().toISOString()}]); await ajustar('leidas', [...(aj.leidas || []), d.id + ':' + d.hash]);
      cerrarHoja(); listo?.(); avisar(navigator.onLine ? 'Lectura confirmada' : 'Lectura confirmada. Se enviará al tener internet.'); sincronizar(); }}, 'Confirmar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function vLecturas(id) {
  const d = docs.find(x => x.id === id); if (!d || !puedeEditar()) return ir('', true);
  const c = el('div', {}, el('p.sec', {}, 'Cargando…')); vista.append(el('div.banda', {}, cabecera('Quién lo leyó')), el('p', {}, d.titulo, d.version && el('span.sec', {}, ` Rev. ${d.version}`)), c);
  try {
    const l = await pedir('/rest/v1/rpc/lecturas_de', {metodo: 'POST', json: {p_doc: id}}), si = l.filter(x => x.leido), no = l.filter(x => !x.leido), f = t => new Date(t).toLocaleString('es-CL', {dateStyle: 'short', timeStyle: 'short', hour12: false});
    c.replaceChildren(el('div.avance', {}, el('b', {}, `${si.length} de ${l.length}`), ' confirmaron', el('progress', {max: l.length || 1, value: si.length})), ...(no.length ? [el('h2', {}, `Faltan (${no.length})`), el('ul.res', {}, no.map(x => el('li', {}, x.nombre)))] : []), ...(si.length ? [el('h2', {}, `Confirmaron (${si.length})`), el('ul.res', {}, si.map(x => el('li', {}, x.nombre, el('span.sec', {}, ' ' + f(x.leido)))))] : []),
      el('div.pila', {}, no.length > 0 && el('button.btn', {onclick: () => navigator.clipboard.writeText(`Falta confirmar la lectura de «${d.titulo}»${d.version ? ' Rev. ' + d.version : ''}:\n${no.map(x => '- ' + x.nombre).join('\n')}`).then(() => avisar('Copiado: pégalo en WhatsApp'), () => avisar('No se pudo copiar'))}, 'Copiar pendientes'), el('button.btn', {onclick: () => { const q1 = s => '"' + String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"'; entregar(new File(['\ufeff' + [['Documento', 'Revisión', 'Persona', 'Estado', 'Fecha y hora'], ...l.map(x => [d.titulo, d.version || '', x.nombre, x.leido ? 'Leyó y entendió' : 'Pendiente', x.leido ? f(x.leido) : ''])].map(x => x.map(q1).join(';')).join('\r\n')], `Lecturas ${nombreSeguro(d.titulo)}.csv`, {type: 'text/csv'})); }}, 'Descargar para Excel')));
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, faltaTabla(e) ? 'Falta ejecutar supabase_v1.5.sql en Supabase.' : 'No se pudo cargar. Revisa tu internet y vuelve a abrir esta pantalla.')); }
}

/* ---------- salidas a terreno: fotos de papeles a PDF ---------- */
const misSalidas = async () => (await todos('salidas')).filter(s => !s.charla && (!s.por || s.por === ses?.id)); // cada persona ve las suyas
let salidas = await misSalidas(), suelto = null, destinoFoto = null;
const guardarSalida = s => escribir([['salidas', s]]);
const conPaginas = s => s.docs.filter(d => d.pags.length);
const sinEnviar = () => CON ? salidas.reduce((n, s) => n + conPaginas(s).filter(d => !d.subido).length, 0) : 0;
const faltan = s => s.docs.filter(d => d.obligatorio && !d.pags.length && !d.subido);
const personasDe = t => { const v = new Set(); return String(t || '').split(/[,;\n]/).map(x => x.trim()).filter(x => x && !v.has(norm(x)) && v.add(norm(x))); };
const nuevoPapel = (k, p) => ({id: uid(), formato: p ? `${k.nombre} - ${p}` : k.nombre, ...(p && {base: k.nombre, persona: p}), obligatorio: !!k.obligatorio, pags: []});
const papelesNuevos = quienes => cfg('formatos').flatMap(k => porPersona(k) ? personasDe(quienes).map(p => nuevoPapel(k, p)) : [nuevoPapel(k)]);
function ajustarPapeles(s) { // al cambiar quiénes bajan: agrega los que faltan y quita los de quien ya no va, salvo que tengan fotos
  for (const k of cfg('formatos').filter(porPersona)) {
    const suyos = s.docs.filter(d => d.base === k.nombre || (!d.persona && d.formato === k.nombre)); if (!suyos.length || suyos.some(d => !d.persona && (d.pags.length || d.subido))) continue;
    const i = s.docs.indexOf(suyos[0]), van = personasDe(s.personas).map(p => suyos.find(d => d.persona && norm(d.persona) === norm(p)) || nuevoPapel(k, p)), sobran = suyos.filter(d => !van.includes(d) && (d.pags.length || d.subido)); sobran.forEach(d => { d.obligatorio = false; });
    const antes = s.docs.slice(0, i), resto = s.docs.slice(i).filter(d => !suyos.includes(d)); s.docs = [...antes, ...van, ...sobran, ...resto];
  }
}
const enLista = l => { const g = new Map(); for (const d of l) { const k = d.base || d.formato; if (!g.has(k)) g.set(k, []); if (d.persona) g.get(k).push(d.persona); } return [...g].map(([k, p]) => p.length > 1 ? `${k} (${p.length})` : p.length ? `${k} de ${p[0]}` : k); };
const pieDe = (s, d) => (s.charla ? [d.formato, fecha(s.fecha), s.tipo, s.tema] : [d.formato, fecha(s.fecha), s.turno && 'Turno ' + s.turno, area(s.area)?.nombre || s.areaNombre, s.lugar, d.persona ? '' : s.gente?.length > 4 ? s.gente.slice(0, 4).map(g => g.nombre).join(', ') + ` y ${s.gente.length - 4 + (s.otros ? 1 : 0)} más` : s.personas]).filter(Boolean).join('  |  ').slice(0, 170);
const tituloDe = (s, d) => s.charla ? `Asistencia ${s.tema} ${fecha(s.fecha)}` : `${d.formato} ${fecha(s.fecha)}${s.lugar ? ' ' + s.lugar : ''}`;
async function pdfDe(s, d) { const {hacerPdf} = await import('./escaner.js'), pags = []; for (const p of d.pags) { const b = await leer('fotos', p.id); if (!b) throw new Error('Falta una página'); pags.push({blob: b, w: p.w, h: p.h}); } return hacerPdf(pags, pieDe(s, d), tituloDe(s, d)); }
function abrirSuelto(blob, t) { suelto = {id: 'r-' + uid(), suelto: true, titulo: t, tipo: 'pdf', archivo: t + '.pdf', tam: blob.size, blob, paginas: 0}; ir('d/' + suelto.id); }

function tarjetaTerreno() { // en el inicio: lo de hoy o lo que quedó sin enviar
  const h = salidas.filter(s => s.fecha === hoy()), s = h.find(s => faltan(s).length || conPaginas(s).some(d => CON && !d.subido)) || h[0], n = sinEnviar();
  if (!s) return el('a.terreno', {href: n ? '#terreno' : '#terreno/nueva'}, ico('camara'), el('span', {}, el('b', {}, n ? `${n} documento${n > 1 ? 's' : ''} de terreno sin enviar` : '¿Bajan hoy a terreno?'), el('span', {}, n ? 'Toca para revisarlos' : 'Fotografía ARO y check list antes de salir')), ico('sigue'));
  const t = s.docs.length, k = s.docs.filter(d => d.pags.length || d.subido).length, f = faltan(s).length;
  return el('a.terreno', {href: '#salida/' + s.id}, anillo(k, t), el('span', {}, el('b', {}, s.lugar || area(s.area)?.nombre || 'Salida de hoy'), el('span', {}, f ? `Falta${f > 1 ? 'n' : ''}: ${enLista(faltan(s)).join(', ')}` : !CON || conPaginas(s).every(d => d.subido) ? 'Documentos completos' : 'Listo para enviar')), ico('sigue'));
}
function anillo(k, t) { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 44 44'); for (const c of ['b', 'a']) { const o = document.createElementNS(NS, 'circle'); o.setAttribute('cx', 22); o.setAttribute('cy', 22); o.setAttribute('r', 19); o.setAttribute('pathLength', 100); if (c === 'a') { o.setAttribute('class', 'a'); if (!k) o.style.display = 'none'; o.style.strokeDasharray = `${100 * k / (t || 1)} 200`; } s.append(o); } return el('span.anillo', {role: 'img', 'aria-label': `${k} de ${t}`}, s, el('b', {}, `${k}/${t}`)); }
const filaSalida = s => el('li', {}, el('a', {href: '#salida/' + s.id}, anillo(s.docs.filter(d => d.pags.length || d.subido).length, s.docs.length), el('span', {}, el('span.tit', {}, s.lugar || area(s.area)?.nombre || s.areaNombre), el('span.datos', {}, el('span', {}, fecha(s.fecha)), s.turno && el('span', {}, 'Turno ' + s.turno), el('span', {}, area(s.area)?.nombre || s.areaNombre), CON && conPaginas(s).some(d => !d.subido) && el('span.nov', {}, 'Sin enviar')))));
function vTerreno() {
  const l = [...salidas].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
  vista.append(el('div.banda', {}, el('div.cab', {style: {'margin-left': 0}}, el('h1', {}, 'Terreno'))), tarjetaMina(), el('button.btn.pri.todo' + (conMina() ? '.trasmina' : ''), {onclick: hojaSalida}, ico('camara'), 'Nueva salida a terreno'),
    CON && sinTablas && el('p.mal', {style: {'margin-top': '14px'}}, 'Las fotos se guardan en el teléfono, pero todavía no se pueden enviar: falta actualizar la base de datos (supabase_v1.5.sql).'),
    CON && supervisa() && el('a.linea', {href: '#registros'}, 'Registros de todo el equipo', ico('sigue')), CON && supervisa() && el('a.linea', {href: '#charlas'}, 'Charlas y capacitaciones' + (charlas.length ? ` (${charlas.length} sin enviar)` : ''), ico('sigue')), el('h2', {}, 'Mis salidas'), l.length ? el('ul.docs', {}, l.map(filaSalida)) : el('p.sec', {}, 'Aquí quedan las salidas que registres desde este teléfono.'));
  if (ruta()[1] === 'nueva') { anotarPaso([...pila.slice(0, -1), 'terreno']); previa = pedida = location.hash; setTimeout(() => !hoja.open && hojaSalida(), 350); }
}
function hojaSalida(s) {
  const nueva = !s?.id, u = aj.ultimaSalida || {}, v = nueva ? {fecha: hoy(), turno: new Date().getHours() >= 19 || new Date().getHours() < 6 ? 'noche' : 'día', area: u.area || '', lugar: '', personas: ''} : s, m = el('p.mal', {role: 'alert'});
  const f = el('input', {type: 'date', value: v.fecha, max: hoy(), onchange: () => { eq.pinta(); cv.limpia(); }}), t = el('select', {}, ['día', 'noche'].map(x => el('option', {value: x, selected: x === v.turno}, x === 'día' ? 'Día' : 'Noche'))), a = el('select', {onchange: () => eq.pinta()}, opArea(v.area || miArea())), lu = el('input', {type: 'text', value: v.lugar, placeholder: 'Nivel 240, XC-12', autocomplete: 'off'}), eq = elegirGente(v, () => a.value, () => f.value || hoy(), {alCambiar: () => cv.limpia()});
  const seguir = el('button.btn.pri', {onclick: () => guardar()}, nueva ? 'Empezar' : 'Guardar'), cv = confirmarVencidos(eq, () => f.value || hoy(), seguir, nueva ? 'Empezar de todas formas' : 'Guardar de todas formas');
  const guardar = async () => {
      if (!a.value) { m.textContent = 'Elige el área.'; return; } if (!f.value) { m.textContent = 'Pon la fecha.'; return; } const quienes = eq.valor(); if (!quienes.personas) { m.textContent = 'Marca quiénes bajan.'; return; } m.textContent = ''; if (!cv.sigue()) return;
      const x = nueva ? {id: uid(), por: ses?.id, creado: Date.now(), docs: papelesNuevos(quienes.personas)} : s; Object.assign(x, {fecha: f.value, turno: t.value, area: a.value, areaNombre: area(a.value)?.nombre, lugar: lu.value.trim(), ...quienes}); if (!nueva) ajustarPapeles(x);
      if (nueva) salidas.push(x); await guardarSalida(x); await ajustar('ultimaSalida', {area: x.area, gente: x.gente}); navigator.storage?.persist?.(); cerrarHoja(); nueva ? ir('salida/' + x.id) : quieto();
  };
  abrirHoja(el('h2', {}, nueva ? 'Salida a terreno' : 'Editar salida'), el('div.dos', {}, el('label.c', {}, 'Fecha', f), el('label.c', {}, 'Turno', t)), el('label.c', {}, 'Área', a), el('label.c', {}, 'Labor o sector', lu), eq.nodo, m, cv.zona,
    el('div.pila', {}, seguir, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function hojaSumar(s) { // sirve también después de enviar: solo agrega, nunca quita
  const ya = new Set((s.gente || []).map(g => g.id)), estan = new Set(personasDe(s.personas).map(norm)); trabajadores().forEach(t => { if (estan.has(norm(t.nombre))) ya.add(t.id); });
  const eq = elegirGente({id: s.id, gente: [], otros: ''}, () => s.area, () => s.fecha, {fuera: ya, titulo: 'Quiénes se suman', alCambiar: () => cv.limpia()}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.pri', {onclick: async () => {
    const q1 = eq.valor(), nuevas = personasDe(q1.personas).filter(n => !estan.has(norm(n))); if (!nuevas.length) { m.textContent = q1.personas ? 'Ya están en la salida.' : 'Marca a quien se suma.'; return; } m.textContent = ''; if (!cv.sigue()) return; b.disabled = true;
    const enviada = s.docs.some(d => d.subido); s.gente = [...(s.gente || []), ...q1.gente]; s.otros = [s.otros, q1.otros].filter(Boolean).join(', '); s.personas = [...personasDe(s.personas), ...nuevas].join(', '); ajustarPapeles(s);
    if (enviada) s.sumar = {personas: [...(s.sumar?.personas || []), ...nuevas], gente: [...(s.sumar?.gente || []), ...q1.gente.map(g => g.id)]};
    await guardarSalida(s); cerrarHoja(); quieto(); avisar(nuevas.length > 1 ? `Se sumaron ${nuevas.length} personas` : `Se sumó ${nuevas[0]}`); if (CON && enviada) enviarSalidas().catch(console.warn); }}, 'Agregar'), cv = confirmarVencidos(eq, () => s.fecha, b, 'Agregar de todas formas');
  abrirHoja(el('h2', {}, 'Agregar personas'), eq.nodo, m, cv.zona, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function vSalida(id) {
  const s = salidas.find(x => x.id === id); if (!s) return ir('terreno', true);
  const enviado = s.docs.some(d => d.subido), pend = conPaginas(s).filter(d => !d.subido);
  vista.append(el('div.banda', {style: tono(area(s.area))}, cabecera(s.lugar || area(s.area)?.nombre || s.areaNombre, boton('mas', 'Opciones de la salida', () => abrirHoja(el('h2', {}, 'Opciones de la salida'), el('div.pila', {}, !enviado && el('button.btn', {onclick: () => hojaSalida(s)}, 'Editar datos'), el('button.btn.mal', {onclick: async () => { for (const d of s.docs) for (const p of d.pags) await escribir([['fotos', null, p.id]]); salidas = salidas.filter(x => x !== s); await escribir([['salidas', null, s.id]]); cerrarHoja(); volver(); avisar('Salida eliminada de este teléfono'); }}, enviado ? 'Quitar de este teléfono' : 'Eliminar salida'), pend.length > 0 && CON && el('p.sec', {}, 'Tiene documentos sin enviar: si la eliminas se pierden.'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar'))))),
      el('p', {}, `${fecha(s.fecha)}, turno ${s.turno}. ${area(s.area)?.nombre || s.areaNombre}`), s.personas && el('p', {}, s.personas)),
    s.fecha >= hoy() && vencidosEn(s.gente, s.fecha).length > 0 && cajaVencidos(vencidosEn(s.gente, s.fecha)),
    conMina() && s.fecha >= enDias(hoy(), -1) && !dentroMina().some(x => (s.gente || []).some(g => g.id === x.clave)) && el('button.linea.entrar', {onclick: () => hojaEntrar(s)}, el('span', {}, 'Marcar entrada a mina'), ico('mina')),
    el('ul.papeles', {}, s.docs.map((d, i) => [d.persona && d.base !== s.docs[i - 1]?.base && el('li.titulo', {}, el('b', {}, d.base), el('span.sec', {}, (([k, t]) => `${k} de ${t} listos`)([s.docs.filter(x => x.base === d.base && (x.pags.length || x.subido)).length, s.docs.filter(x => x.base === d.base).length]))), el('li' + (d.persona ? '.suyo' : '') + (d.pags.length || d.subido ? '.ok' : ''), {}, el('button', {onclick: () => d.pags.length || d.subido ? hojaPapel(s, d) : fotografiar(s, d)}, d.pags[0]?.mini ? el('img', {src: d.pags[0].mini, alt: ''}) : el('span.hueco', {}, ico(d.subido ? 'listo' : 'camara')), el('span', {}, el('b', {}, d.persona || d.formato), el('span.sec', {}, d.subido ? `Enviado, ${d.n || d.pags.length} página${(d.n || d.pags.length) > 1 ? 's' : ''}` : d.pags.length ? `${d.pags.length} página${d.pags.length > 1 ? 's' : ''}` : d.obligatorio ? 'Toca para fotografiar' : 'Opcional')), ico(d.pags.length || d.subido ? 'listo' : 'sigue')))])),
    el('button.btn.todo.sumar', {onclick: () => hojaSumar(s)}, 'Agregar personas'), el('button.btn.todo', {onclick: () => { const n = el('input', {type: 'text', placeholder: 'Permiso de trabajo, charla…', autocomplete: 'off'}); abrirHoja(el('h2', {}, 'Otro documento'), el('label.c', {}, 'Nombre', n), el('div.pila', {}, el('button.btn.pri', {onclick: async () => { if (!n.value.trim()) return n.focus(); const d = {id: uid(), formato: n.value.trim(), obligatorio: false, pags: []}; s.docs.push(d); await guardarSalida(s); cerrarHoja(); quieto(); hojaPapel(s, d); }}, 'Agregar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar'))); n.focus(); }}, 'Agregar otro documento'),
    pend.length > 0 && CON && el('button.btn.pri.todo.enviar', {onclick: () => enviar(s)}, `Enviar ${pend.length} documento${pend.length > 1 ? 's' : ''}`), s.enviar && pend.length > 0 && el('p.sec', {style: {'margin-top': '10px'}}, 'Se enviarán solos al tener internet.'));
}
const fotografiar = (s, d, galeria) => { destinoFoto = {s, d}; cerrarHoja(); $(galeria ? '#in-galeria' : '#in-papel').click(); };
function hojaPapel(s, d) {
  const ver = async () => { try { const b = d.pags.length ? await pdfDe(s, d) : await pedir('/storage/v1/object/authenticated/registros/' + enSerie(d.subido), {blob: true}); cerrarHoja(); abrirSuelto(b, tituloDe(s, d)); } catch (e) { console.warn(e); avisar('No se pudo abrir. Si ya no está en el teléfono, necesitas internet.'); } };
  const i = s.docs.indexOf(d), sig = d.pags.length > 0 && !d.subido && [...s.docs.slice(i + 1), ...s.docs.slice(0, i)].find(x => x.obligatorio && !x.pags.length && !x.subido);
  abrirHoja(el('h2', {}, d.formato), d.pags.length > 0 && el('div.pags', {}, d.pags.map((p, i) => el('figure', {}, el('img', {src: p.mini, alt: `Página ${i + 1}`}), !d.subido && el('button', {'aria-label': `Eliminar página ${i + 1}`, onclick: async () => { d.pags.splice(i, 1); await escribir([['fotos', null, p.id], ['salidas', s]]); quieto(); d.pags.length ? hojaPapel(s, d) : cerrarHoja(); }}, ico('cerrar'))))),
    el('div.pila', {}, sig && el('button.btn.pri', {onclick: () => fotografiar(s, sig)}, ico('camara'), 'Siguiente: ' + (sig.persona ? `${sig.base === d.base ? '' : sig.base + ' de '}${sig.persona}` : sig.formato)), !d.subido && [el('button.btn' + (sig ? '' : '.pri'), {onclick: () => fotografiar(s, d)}, ico('camara'), d.pags.length ? 'Agregar página' : 'Tomar foto'), el('button.btn', {onclick: () => fotografiar(s, d, true)}, 'Elegir de la galería')], (d.pags.length > 0 || d.subido) && el('button.btn', {onclick: ver}, 'Ver PDF'), !d.obligatorio && !d.subido && el('button.btn.mal', {onclick: async () => { for (const p of d.pags) await escribir([['fotos', null, p.id]]); s.docs = s.docs.filter(x => x !== d); await guardarSalida(s); cerrarHoja(); quieto(); }}, 'Quitar de la salida'), el('button.btn', {onclick: cerrarHoja}, 'Cerrar')));
}
async function recibirPapeles(fs) {
  if (!fs.length || !destinoFoto) return; const {s, d} = destinoFoto, E = await import('./escaner.js'); let n = 0;
  for (const f of fs) {
    let foto; try { foto = await E.abrirFoto(f); } catch (e) { console.warn(e); avisar('No se pudo leer esa foto'); continue; }
    const pag = await ajustarFoto(E, foto, fs.length > 1 ? `${++n} de ${fs.length}` : d.formato); foto.width = 0; if (!pag) continue;
    try { const p = {id: uid(), w: pag.width, h: pag.height, mini: E.miniatura(pag)}, b = await E.aJpeg(pag); d.pags.push(p); await escribir([['fotos', b, p.id], ['salidas', s]]); } catch (e) { console.error(e); d.pags = d.pags.filter(p => p.mini); avisar('No hay espacio en el teléfono para guardar la foto'); }
    pag.width = 0;
  }
  if (['salida', 'charla'].includes(ruta()[0])) quieto(); if (d.pags.length) hojaPapel(s, d);
}
function ajustarFoto(E, foto, nombre) { // esquinas arrastrables; devuelve la página lista o null
  return new Promise(ok => {
    const dl = $('#escaner'); let pts = E.esquinas(foto), limpia = true, hecho = false;
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), pol = document.createElementNS(NS, 'polygon'), marco = el('div.marco', {}, foto, svg), zona = el('div.zona', {}, marco), as = pts.map((_, i) => el('button.asa', {'aria-label': 'Esquina ' + (i + 1)}));
    svg.setAttribute('viewBox', '0 0 1 1'); svg.setAttribute('preserveAspectRatio', 'none'); svg.append(pol); marco.append(...as);
    const pinta = () => { pol.setAttribute('points', pts.map(p => p.join(',')).join(' ')); as.forEach((a, i) => { a.style.left = pts[i][0] * 100 + '%'; a.style.top = pts[i][1] * 100 + '%'; }); };
    const cabe = () => { const k = Math.min((zona.clientWidth - 44) / foto.width, (zona.clientHeight - 44) / foto.height); marco.style.width = foto.width * k + 'px'; marco.style.height = foto.height * k + 'px'; };
    as.forEach((a, i) => { a.addEventListener('pointerdown', e => { e.preventDefault(); a.setPointerCapture(e.pointerId); const r = marco.getBoundingClientRect(), dx = e.clientX - r.left - pts[i][0] * r.width, dy = e.clientY - r.top - pts[i][1] * r.height; const mv = e => { pts[i] = [Math.min(1, Math.max(0, (e.clientX - r.left - dx) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top - dy) / r.height))]; pinta(); }; a.onpointermove = mv; a.onpointerup = a.onpointercancel = () => { a.onpointermove = null; }; }); a.addEventListener('keydown', e => { const m = {ArrowLeft: [-.01, 0], ArrowRight: [.01, 0], ArrowUp: [0, -.01], ArrowDown: [0, .01]}[e.key]; if (m) { e.preventDefault(); pts[i] = pts[i].map((v, j) => Math.min(1, Math.max(0, v + m[j]))); pinta(); } }); });
    const fin = v => { if (hecho) return; hecho = true; ro.disconnect(); dl.oncancel = dl.onclose = null; dl.close(); dl.replaceChildren(); ok(v); }, b = el('button.btn.pri', {onclick: () => { b.disabled = true; b.textContent = 'Preparando…'; setTimeout(() => { try { fin(E.enderezar(foto, pts, limpia)); } catch (e) { console.error(e); b.disabled = false; b.textContent = 'Usar foto'; } }, 30); }}, 'Usar foto');
    const lim = el('button.chip', {'aria-pressed': 'true', onclick: () => { limpia = !limpia; lim.setAttribute('aria-pressed', String(limpia)); }}, 'Aclarar papel'), gir = el('button.chip', {onclick: () => { const c = el('canvas', {}); c.width = foto.height; c.height = foto.width; const g = c.getContext('2d'); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(foto, 0, 0); marco.replaceChild(c, foto); foto = c; pts = [3, 0, 1, 2].map(i => [1 - pts[i][1], pts[i][0]]); cabe(); pinta(); }}, 'Girar');
    dl.replaceChildren(el('div.esc', {}, el('div.escs', {}, el('b', {}, nombre), el('span', {}, 'Lleva las esquinas al borde de la hoja')), zona, el('div.fila', {}, lim, gir, el('button.chip', {onclick: () => { pts = [[0, 0], [1, 0], [1, 1], [0, 1]]; pinta(); }}, 'Foto completa')), el('div.dosb', {}, el('button.btn', {onclick: () => fin(null)}, 'Descartar'), b)));
    dl.oncancel = e => { e.preventDefault(); fin(null); }; dl.onclose = () => fin(null); const ro = new ResizeObserver(cabe); dl.showModal(); ro.observe(zona); cabe(); pinta();
  });
}
async function enviar(s) {
  const f = faltan(s), va = async () => { cerrarHoja(); s.enviar = true; await guardarSalida(s); if (!navigator.onLine) { quieto(); return avisar('Guardado. Se enviará al tener internet.'); } quieto(); avisar('Enviando…', null, null, 0); await enviarYa(); };
  if (!f.length) return va();
  abrirHoja(el('h2', {}, f.length > 1 ? 'Faltan documentos' : 'Falta un documento'), el('ul.res', {}, f.map(d => el('li', {}, d.formato))), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Volver a completarlos'), el('button.btn', {onclick: va}, 'Enviar lo que hay')));
}
async function enviarYa() {
  try { let n = 0; for (let i = 0; i < 2 && (!i || sinEnviar()); i++) n += await enviarSalidas(); // el envío en curso pudo empezar antes de esta salida
    if (n && ruta()[0] === 'salida') quieto(); avisar(n ? `Enviado${n > 1 ? 's' : ''}: ${n_docs(n)}` : sinEnviar() ? 'No se pudo enviar. Queda pendiente en el teléfono.' : 'Ya estaba todo enviado'); }
  catch (e) { console.warn(e); if (faltaTabla(e)) sinTablas = true; avisar(faltaTabla(e) ? 'Falta actualizar la base de datos en Supabase. Las fotos siguen guardadas aquí.' : 'No se pudo enviar. Queda pendiente y se reintenta solo.', null, null, 6000); }
}
let enviando = null;
const enviarSalidas = () => enviando ||= enviarPendientes().finally(() => { enviando = null; }); // si ya se está enviando, se espera ese mismo envío
async function enviarPendientes() {
  if (!CON || !ses?.perfil?.activo) return 0; let n = 0;
  {
    for (const s of salidas.filter(s => s.sumar && s.por === ses.id)) { const q1 = s.sumar; try { await pedir('/rest/v1/rpc/salida_agregar', {metodo: 'POST', json: {p_salida: s.id, p_personas: q1.personas, p_gente: q1.gente}}); if (s.sumar === q1) delete s.sumar; await guardarSalida(s); } catch (e) { if (!faltaTabla(e)) throw e; } }
    for (const s of salidas.filter(s => s.enviar)) { for (const d of conPaginas(s).filter(d => !d.subido)) {
      const b = await pdfDe(s, d), r = `${s.area}/${ses.id}/${s.id}/${d.id}.pdf`;
      try { await pedir('/storage/v1/object/registros/' + enSerie(r), {metodo: 'POST', cuerpo: b, cab: {'Content-Type': 'application/pdf'}}); } catch (e) { if (!(e.estado === 409 || /exists|duplicate/i.test(e.message))) throw e; }
      await pedir('/rest/v1/registros', {metodo: 'POST', cab: {Prefer: 'resolution=ignore-duplicates,return=minimal'}, json: {id: d.id, salida: s.id, fecha: s.fecha, turno: s.turno, area: s.area, lugar: s.lugar, personas: s.personas, formato: d.formato, paginas: d.pags.length, tam: b.size, archivo: r, por: ses.id, nombre: ses.perfil.nombre || ses.correo || 'Sin nombre', ...(!sin17 && s.gente?.length && {gente: s.gente.map(g => g.id)})}});
      d.subido = r; d.n = d.pags.length; await guardarSalida(s); n++;
    } if (!conPaginas(s).some(d => !d.subido)) { s.enviar = false; await guardarSalida(s); } } // lo que se agregue después espera a que toquen Enviar
    const viejo = Date.now() - 45 * 864e5; // lo enviado hace más de 45 días deja de ocupar espacio; se abre desde la nube
    for (const s of salidas) if (s.creado < viejo) for (const d of s.docs) if (d.subido && d.pags.length) { const p = d.pags; d.pags = []; await escribir([['salidas', s], ...p.map(x => ['fotos', null, x.id])]); }
  }
  return n;
}

/* registros de todo el equipo */
let mesReg = hoy().slice(0, 7);
async function vRegistros(idArea) {
  if (!CON || !supervisa()) return ir('terreno', true);
  const c = el('div.regs', {}, el('p.sec', {}, 'Cargando…')), m = el('input', {type: 'month', value: mesReg, max: hoy().slice(0, 7), 'aria-label': 'Mes', onchange: () => { if (m.value) { mesReg = m.value; pintar(); } }}), a = area(idArea);
  vista.append(el('div.banda', {style: a && tono(a)}, cabecera(a ? 'Registros ' + a.nombre : 'Registros del equipo')), el('label.c', {style: {margin: '0 0 6px'}}, 'Mes', m), c);
  try {
    const [y, k] = mesReg.split('-').map(Number), fin = k === 12 ? `${y + 1}-01-01` : `${y}-${String(k + 1).padStart(2, '0')}-01`, l = await pedir(`/rest/v1/registros?select=*&fecha=gte.${mesReg}-01&fecha=lt.${fin}${a ? `&area=in.(${idsDe(a.id)})` : ''}&order=fecha.desc,creado&limit=1000`).then(l => l.map(r => ({...r, fecha: String(r.fecha).slice(0, 10)}))), uso = await pedir('/rest/v1/rpc/uso_nube', {metodo: 'POST', json: {}}).catch(() => null);
    const g = new Map(); for (const r of l) { if (!g.has(r.salida)) g.set(r.salida, []); g.get(r.salida).push(r); } let dia = '';
    const ver = async r => { avisar('Descargando…', null, null, 0); try { const b = await pedir('/storage/v1/object/authenticated/registros/' + enSerie(r.archivo), {blob: true}); aviso.hidden = true; abrirSuelto(new Blob([b], {type: 'application/pdf'}), `${r.formato} ${fecha(r.fecha)}${r.lugar ? ' ' + r.lugar : ''}`); } catch (e) { console.warn(e); avisar('No se pudo descargar'); } };
    c.replaceChildren(...(l.length ? [tarjetaCumple(l), ...[...g.values()].flatMap(x => { const r = x[0], f = faltaEn(x), t = r.fecha !== dia && el('h2', {}, fecha(dia = r.fecha)); return [t, el('div.reg', {}, el('b', {}, r.lugar || area(r.area)?.nombre || r.area), el('p.sec.chico', {}, `${nombreLargo(r.area) || r.area}, turno ${r.turno}. ${personasDe(x.map(z => z.personas).join(',')).join(', ') || r.nombre}`), el('div.fila', {}, x.map(z => el('button.chip', {onclick: () => ver(z)}, z.formato))), f.length > 0 && el('p.mal.chico', {}, `Falta: ${f.map(([n, p]) => p.length ? `${n} de ${p.join(', ')}` : n).join('; ')}`))]; }).filter(Boolean)] : [el('p.sec', {style: {'margin-top': '16px'}}, 'No hay registros en este mes.')]),
      el('div.pila', {style: {'margin-top': '24px'}}, uso != null && el('p.sec', {}, `La nube tiene ${peso(+uso)} usados de 1 GB del plan gratis.`), l.length > 0 && el('button.btn.pri', {onclick: () => zipRegistros(l, a)}, `Descargar el mes en ZIP (${peso(l.reduce((t, r) => t + +r.tam, 0))})`), l.length > 0 && esAdmin() && el('button.btn.mal', {onclick: () => borrarRegistros(l, a)}, 'Eliminar este mes de la nube'), esAdmin() && !sin16 && el('button.btn', {onclick: hojaDepurar}, 'Eliminar obsoletos antiguos')));
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, faltaTabla(e) ? 'Falta ejecutar supabase_v1.5.sql en Supabase.' : 'No se pudo cargar. Estos registros se consultan con internet.')); }
}
async function zipRegistros(l, a) {
  const que = el('p.sec', {}, 'Descargando'), barra = el('progress', {max: l.length, value: 0}); hoja.dataset.fija = 1; abrirHoja(el('h2', {}, 'Preparando el ZIP'), que, barra);
  try {
    const items = [], us = new Set(); for (const [i, r] of l.entries()) { que.textContent = `${i + 1} de ${l.length}`; barra.value = i; const u = new Uint8Array(await (await pedir('/storage/v1/object/authenticated/registros/' + enSerie(r.archivo), {blob: true})).arrayBuffer()), base = [...(nombreLargo(r.area) || r.area).split(' / '), 'Registros de terreno', `${r.fecha} ${r.turno}${r.lugar ? ' ' + r.lugar : ''}`, r.formato].map(nombreSeguro).join('/'); let n = base + '.pdf', k = 2; while (us.has(n)) n = `${base} (${k++}).pdf`; us.add(n); items.push({nombre: n, blob: new Blob([u]), crc: crc32(u)}); }
    const f = new File([armarZip(items)], nombreSeguro(`Registros ${a ? a.nombre + ' ' : ''}${mesReg}`) + '.zip', {type: 'application/zip'}); delete hoja.dataset.fija; abrirHoja(el('h2', {}, 'ZIP listo'), el('p.sec', {}, `${n_docs(l.length)}, ${peso(f.size)}.`), el('div.pila', {}, el('button.btn.pri', {onclick: () => { cerrarHoja(); entregar(f); }}, 'Guardar ZIP'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
  } catch (e) { console.warn(e); delete hoja.dataset.fija; cerrarHoja(); avisar('Se cortó la descarga. Vuelve a intentarlo.'); }
}
function hojaDepurar() {
  const f = el('input', {type: 'date', value: enDias(hoy(), -730), max: enDias(hoy(), -30)}), ck = el('input', {type: 'checkbox'}), b = el('button.btn.mal', {disabled: true, onclick: async () => { if (!f.value || f.value > enDias(hoy(), -30)) return; trabajando('Eliminando obsoletos'); try { const r = (await nube16('/rest/v1/rpc/depurar_obsoletos', {metodo: 'POST', json: {p_antes: f.value}})).map(x => x.ruta); for (let i = 0; i < r.length; i += 50) await pedir('/storage/v1/object/documentos', {metodo: 'DELETE', json: {prefixes: r.slice(i, i + 50)}}).catch(console.warn); listo(r.length ? `Eliminadas ${r.length / 2} versiones` : 'No había versiones tan antiguas'); } catch (e) { console.warn(e); listo(porQue(e)); } }}, 'Eliminar para siempre'); ck.onchange = () => b.disabled = !ck.checked;
  abrirHoja(el('h2', {}, 'Eliminar obsoletos antiguos'), el('p', {}, 'Borra de la nube las versiones obsoletas anteriores a esta fecha. Quedará anotado en la bitácora y no se puede deshacer.'), el('label.c', {}, 'Anteriores al', f), el('label.op', {}, ck, 'Ya las guardé en una carpeta de auditoría'), el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function borrarRegistros(l, a) {
  const ck = el('input', {type: 'checkbox'}), b = el('button.btn.mal', {disabled: true, onclick: async () => {
    trabajando('Eliminando de la nube'); let n = 0;
    try { for (let i = 0; i < l.length; i += 50) { const x = l.slice(i, i + 50); await pedir('/storage/v1/object/registros', {metodo: 'DELETE', json: {prefixes: x.map(r => r.archivo)}}); await pedir(`/rest/v1/registros?id=in.(${x.map(r => r.id).join(',')})`, {metodo: 'DELETE'}); n += x.length; } listo(`Eliminados de la nube: ${n_docs(n)}`); } catch (e) { console.warn(e); listo('Se cortó antes de terminar. Vuelve a intentarlo.'); } }}, 'Eliminar para siempre');
  ck.onchange = () => b.disabled = !ck.checked;
  abrirHoja(el('h2', {}, 'Liberar espacio'), el('p', {}, `Se eliminan de la nube ${n_docs(l.length)} de ${mesReg.split('-').reverse().join('-')}${a ? ' de ' + a.nombre : ''}. No se puede deshacer.`), el('label.op', {}, ck, 'Ya guardé el ZIP de este mes en otro lugar'), el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}

/* ---------- control documental ---------- */
const controla = () => !CON || !!(ses?.perfil?.activo && (ses.perfil.editor || ses.perfil.admin || ses.perfil.aprobador)), esApr = () => !!(ses?.perfil?.activo && ses.perfil.aprobador);
const miNombre = () => ses?.perfil?.nombre || ses?.correo || '';
const enDias = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const diaDe = t => { const d = new Date(t); return isNaN(d) ? '' : [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const momento = t => t ? new Date(t).toLocaleString('es-CL', {dateStyle: 'short', timeStyle: 'short', hour12: false}) : '';
const estadoDe = (vence, sol, plazo = 0) => // con plazos cortos avisa cerca del final, no 30 días antes
  sol === 'revision' ? 'En revisión' : sol === 'rechazado' ? 'Rechazado' : !vence ? 'Vigente' : vence < hoy() ? 'Vencido' : vence <= enDias(hoy(), plazo && plazo < 90 ? Math.max(1, Math.round(plazo / 4)) : 30) ? 'Por vencer' : 'Vigente';
const luz = e => el('span.luz.' + ({Vencido: 'roja', Rechazado: 'roja', 'Por vencer': 'ambar', 'En revisión': 'azulada', Obsoleto: 'gris'}[e] || 'verde'), {}, e);
let sin16 = false;
const nube16 = async (ruta, o) => { try { return await pedir(ruta, o); } catch (e) { if (faltaTabla(e)) { sin16 = true; throw new ErrApi('Falta ejecutar supabase_v1.6.sql en Supabase.'); } throw e; } };
const porQue = e => sinRed(e) ? 'Necesitas internet para ver esto.' : e instanceof ErrApi ? e.message : 'No se pudo cargar.';
async function leerControl() { try { const c = await pedir('/rest/v1/rpc/estado_control', {metodo: 'POST', json: {}}); sin16 = false; if (JSON.stringify(c) !== JSON.stringify(aj.control)) { await ajustar('control', c); return true; } } catch (e) { if (faltaTabla(e)) { sin16 = true; if (aj.control) await ajustar('control', undefined); } else throw e; } return false; }

async function sincronizarControl() {
  try {
    await traerTrabajadores(); await traerAlertas(); let cambio = await leerControl(); if (sin16) return;
    for (const o of [...(aj.obsEnviar || [])]) {
      const {fotoId, ...f} = o; if (fotoId) { const b = await leer('fotos', fotoId); if (b) { f.foto = `${o.area}/${ses.id}/obs/${o.id}.jpg`; await pedir('/storage/v1/object/registros/' + enSerie(f.foto), {metodo: 'POST', cuerpo: b, cab: {'Content-Type': 'image/jpeg'}}).catch(e => { if (!(e.estado === 409 || /exists|duplicate/i.test(e.message))) throw e; }); } }
      await pedir('/rest/v1/observaciones', {metodo: 'POST', json: {...f, por: ses.id}, cab: {Prefer: 'resolution=ignore-duplicates,return=minimal'}}); await ajustar('obsEnviar', aj.obsEnviar.filter(x => x !== o)); if (fotoId) await escribir([['fotos', null, fotoId]]);
    }
    const [vig, obs] = await Promise.all([pedir('/rest/v1/vigencias?select=*&order=vence&limit=2000'), pedir('/rest/v1/observaciones?select=*&order=creado.desc&limit=200')]);
    if (JSON.stringify(vig) !== JSON.stringify(aj.vig)) { await ajustar('vig', vig); cambio = true; } if (JSON.stringify(obs) !== JSON.stringify(aj.obs)) { await ajustar('obs', obs); cambio = true; }
    if (puedeEditar()) for (const s of await pedir(`/rest/v1/solicitudes?select=id,doc,hash,estado,comentario,resuelto_nombre&por=eq.${ses.id}&order=creado.desc&limit=300`)) {
      const d = docs.find(d => d.id === s.doc && d.hash === s.hash && d.sol); if (!d || d.pend || d.sol === s.estado) continue;
      if (s.estado === 'rechazado') { d.sol = 'rechazado'; d.comentario = `${s.resuelto_nombre}: ${s.comentario}`; } else if (s.estado === 'aprobado') delete d.sol; else d.sol = s.estado; await guardar(d); cambio = true;
    }
    if (cambio && ['', 'control', 'aprobar', 'observaciones', 'vigencias'].includes(ruta()[0]) && !hoja.open && !q) quieto();
  } catch (e) { if (sinRed(e) || ses?.muerta) throw e; console.warn(e); }
}
const respuestasNuevas = () => CON ? (aj.obs || []).filter(o => o.por === ses?.id && o.estado === 'cerrada' && !aj.obsVistas?.includes(o.id)) : [];
const misVencimientos = () => CON ? (aj.vig || []).filter(v => v.clase === 'persona' && (v.persona === ses?.id || (v.trabajador && v.trabajador === ses?.perfil?.trabajador)) && v.vence && v.vence <= enDias(hoy(), 30)) : [];
function avisosControl() {
  if (!CON) return []; const c = aj.control || {}, r = docs.filter(d => d.sol === 'rechazado'), v = misVencimientos(), o = respuestasNuevas(), l = (h, t, x = '') => el('a.linea' + x, {href: h}, t, ico('sigue'));
  return [esApr() && c.porAprobar > 0 && l('#aprobar', `${n_docs(c.porAprobar)} por aprobar`, '.aten'), r.length > 0 && l(r.length === 1 ? '#d/' + r[0].id : '#control', r.length === 1 ? `Rechazado: ${r[0].titulo}` : `${r.length} documentos rechazados`, '.mal'), v.length > 0 && l('#vigencias', v.some(x => x.vence < hoy()) ? 'Tienes algo vencido: revisa tus vigencias' : `${v[0].tipo} vence el ${fecha(v[0].vence)}`, '.aten'), o.length > 0 && l('#observaciones', o.length === 1 ? 'Respondieron tu observación' : `Respondieron ${o.length} observaciones`, '.aten'), ...(f => !f.length ? [] : f.length === 1 ? [l('#camioneta/' + f[0].id, `Camioneta ${patente(f[0].patente)}: ${pendientesCam(f[0])[0].t.replace(/^./, x => x.toLowerCase()).replace(/^sOAP/, 'SOAP')}`, pendientesCam(f[0])[0].e === 'Vencido' ? '.mal' : '.aten')] : [l('#camionetas', `${f.length} camionetas con algo vencido o por vencer`, f.some(c => pendientesCam(c)[0].e === 'Vencido') ? '.mal' : '.aten')])(avisosFlota()), (n => n > 0 && l('#camionetas', n === 1 ? 'Una camioneta sin kilometraje reciente' : `${n} camionetas sin kilometraje reciente`, '.aten'))(conFlota() && con32() && gestionaFlota() ? flota().filter(sinLectura).length : 0)];
}
function vControl() {
  if (!CON || !(controla() || supervisa())) return ir('', true); const c = aj.control || {}, v = (aj.vig || []).filter(x => x.vence && x.vence <= enDias(hoy(), 30)).length;
  const f = (h, i, t, s, n) => el('li', {}, el('a.modulo', {href: h}, el('span.mi', {}, ico(i)), el('span', {}, el('b', {}, t), el('span.sec', {}, s)), n > 0 && el('span.cuenta', {}, String(n)), ico('sigue')));
  vista.append(el('div.banda', {}, cabecera('Control documental')), sin16 && el('p.mal', {}, 'Falta ejecutar supabase_v1.6.sql en Supabase para usar estos controles.'),
    el('ul.modulos', {}, controla() && f('#aprobar', 'listo', 'Aprobaciones', c.aprobacion ? 'Documentos de Worldfine en revisión' : 'Se activan al nombrar a alguien que aprueba', c.porAprobar), f('#maestro', 't_informes', 'Listado maestro', 'Vigentes, por vencer y vencidos'), supervisa() && f('#cuadro', 't_manuales', 'Cuadro de lecturas', 'Avance de «Leí y entendí» por área y quién falta'), controla() && f('#observaciones', 't_emergencia', 'Observaciones', 'Problemas reportados desde terreno', c.observaciones), f('#vigencias', 't_seguridad', 'Vigencias', 'Licencias, cursos, exámenes e instrumentos', v),
      veTodos() && conMina() && f('#mina', 'mina', 'Personal en mina', 'Quién está dentro y registro de entradas', dentroMina().length), veTodos() && f('#trabajadores', 't_checklist', 'Trabajadores', 'Ficha de cada persona y lista por área'), supervisa() && f('#charlas', 't_checklist', 'Charlas y capacitaciones', 'Asistentes y hoja firmada', charlas.length), conFlota() && f('#camionetas', 'camioneta', 'Camionetas', 'Vencimientos, kilometraje y taller', avisosFlota().length), supervisa() && f('#registros', 'camara', 'Cumplimiento de terreno', 'Salidas completas y lo que más falta'), (esAdmin() || puedeEditar()) && f('#auditoria', 't_manuales', 'Carpeta para auditoría', 'Todo un período en un ZIP con índice'), controla() && f('#bitacora', 't_procedimientos', 'Bitácora', 'Quién hizo qué y cuándo')));
}

/* aprobaciones */
async function abrirRemoto(ar, t, marca, extra = {}) { avisar('Descargando…', null, null, 0); try { const b = await pedir('/storage/v1/object/authenticated/documentos/' + enSerie(ar), {blob: true}); aviso.hidden = true; if (!/\.pdf$/i.test(ar)) return entregar(new File([b], nombreSeguro(t) + '.' + ext(ar), {type: b.type})); abrirSuelto(new Blob([b], {type: 'application/pdf'}), t); Object.assign(suelto, {marca}, extra); if (ruta()[0] === 'd') pintar(); } catch (e) { console.warn(e); avisar(porQue(e)); } }
async function vAprobar() {
  if (!CON || !controla()) return ir('', true); const c = el('div', {}, el('p.sec', {}, 'Cargando…')); vista.append(el('div.banda', {}, cabecera('Aprobaciones')), c);
  try {
    const l = await nube16('/rest/v1/solicitudes?select=*&estado=eq.revision&order=creado'), r = await nube16('/rest/v1/solicitudes?select=*&estado=in.(aprobado,rechazado)&order=resuelto.desc&limit=15');
    const una = s => { const m = s.meta, mia = s.por === ses.id, puede = esApr() && !mia; return el('div.reg', {}, el('b', {}, m.titulo), el('p.sec.chico', {}, [m.codigo, m.version && 'Rev. ' + m.version, area(s.area)?.nombre, cat(m.cat).nombre].filter(Boolean).join(', ')), el('p.chico', {}, `${s.nombre}, ${momento(s.creado)}`), m.motivo && el('p', {}, el('b', {}, 'Cambio: '), m.motivo),
      el('div.fila', {}, el('button.btn', {onclick: () => abrirRemoto(s.archivo, m.titulo, 'EN REVISIÓN', {banda: 'En revisión: todavía no está aprobado'})}, 'Ver'), puede && el('button.btn.pri', {onclick: () => hojaResolver(s, true)}, 'Aprobar'), puede && el('button.btn.mal', {onclick: () => hojaResolver(s, false)}, 'Rechazar')), !puede && el('p.sec.chico', {style: {'margin-top': '8px'}}, mia ? 'Lo cargaste tú: debe aprobarlo otra persona.' : 'Esperando a quien aprueba.')); };
    c.replaceChildren(...[!aj.control?.aprobacion && el('div.vacio', {}, el('h2', {}, 'La aprobación está desactivada'), el('p', {}, 'Se activa al dar el permiso «Aprueba» a una persona en Ajustes, Personas y permisos. Desde entonces, lo de Worldfine espera aprobación. Lo que entrega el mandante entra directo.')), l.length > 0 && l.map(una), aj.control?.aprobacion && !l.length && el('p', {}, 'No hay documentos esperando.'),
      r.length > 0 && [el('h2', {}, 'Resueltas hace poco'), el('ul.res', {}, r.map(s => el('li', {}, luz(s.estado === 'aprobado' ? 'Aprobado' : 'Rechazado'), ' ', s.meta.titulo, el('span.sec.chico', {style: {display: 'block'}}, `${s.resuelto_nombre}, ${momento(s.resuelto)}${s.comentario ? '. ' + s.comentario : ''}`))))]].flat(9).filter(Boolean));
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, porQue(e))); }
}
function hojaResolver(s, ok) {
  const t = el('textarea', {rows: 3}), m = el('p.mal', {role: 'alert'}), b = el('button.btn' + (ok ? '.pri' : '.mal'), {onclick: async () => { if (!ok && t.value.trim().length < 3) { m.textContent = 'Escribe qué hay que corregir.'; return t.focus(); } b.disabled = true; try { const j = {p_id: s.id, p_ok: ok, p_comentario: t.value.trim()}; try { await pedir('/rest/v1/rpc/resolver', {metodo: 'POST', json: {...j, p_hash: s.hash}}); } catch (e) { if (!faltaTabla(e)) throw e; await nube16('/rest/v1/rpc/resolver', {metodo: 'POST', json: j}); } cerrarHoja(); avisar(ok ? 'Aprobado: ya es la versión vigente' : 'Devuelto para corregir'); await leerControl().catch(() => {}); if (ruta()[0] === 'aprobar') pintar(); sincronizar(); } catch (e) { b.disabled = false; m.textContent = porQue(e); } }}, ok ? 'Aprobar' : 'Rechazar');
  abrirHoja(el('h2', {}, ok ? 'Aprobar documento' : 'Devolver para corregir'), el('p', {}, s.meta.titulo, s.meta.version && el('span.sec', {}, ` Rev. ${s.meta.version}`)), ok && el('p.sec', {}, `Queda registrado: ${miNombre()}, con fecha y hora. La versión anterior pasa a obsoleta.`), el('label.c', {}, ok ? 'Comentario (opcional)' : 'Qué hay que corregir', t), m, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}

/* listado maestro e historial */
const bajarXlsx = async (hojas, n) => entregar(new File([await libro(hojas)], nombreSeguro(n) + '.xlsx', {type: MIME.xlsx}));
async function libro(hojas) { const {partesXlsx} = await import('./reportes.js'), te = new TextEncoder(); return armarZip(partesXlsx(hojas).map(([nombre, t]) => { const u = te.encode(t); return {nombre, blob: new Blob([u]), crc: crc32(u)}; })); }
const exM = m => m.origen ? m.origen === 'externo' : !!esTipoExterno(m.cat);
const filaM = (id, ar, m0, o = {}) => { const m = leerMeta(m0); return {id, area: ar, codigo: m.codigo, titulo: m.titulo, tipo: cat(m.cat).nombre, externo: exM(m), version: m.version, emitido: m.emitido, vence: m.vence, responsable: m.responsable, lugar: m.lugar, estado: estadoDe(m.vence, o.sol, exM(m) ? diasTipo(m.cat) : 0), ...o}; };
async function maestro() { const [d, s] = await Promise.all([todasLasFilas('documentos', 'area,id'), controla() ? nube16('/rest/v1/solicitudes?select=*&estado=eq.revision').catch(() => []) : []]); return [...d.map(f => filaM(f.id, f.area, f.meta, {publicado: f.mod, aprob: f.aprob || {}, archivo: f.archivo, tam: +f.tam})), ...s.map(f => filaM(f.doc, f.area, f.meta, {publicado: f.creado, aprob: {cargo: f.nombre}, sol: 'revision', archivo: f.archivo}))]; }
const COLS_M = [['Código', 16], ['Título', 46], ['Tipo', 22], ['Área', 24], ['Departamento', 22], ['Origen', 13], ['Revisión', 10], ['Fecha documento', 16], ['Vence', 13], ['Estado', 13], ['Responsable', 22], ['Publicado', 13], ['Aprobó', 22], ['Labor', 18]];
const celM = f => [f.codigo, f.titulo, f.tipo, cima(area(f.area))?.nombre || f.area, esDepto(area(f.area)) ? area(f.area).nombre : '', f.externo ? 'Mandante' : 'Worldfine', f.version, {f: f.emitido}, {f: f.vence}, f.estado, f.responsable, {f: diaDe(f.publicado)}, f.aprob?.aprobo || '', f.lugar];
async function vMaestro() {
  if (!CON || !(controla() || supervisa())) return ir('', true); const c = el('div', {}, el('p.sec', {}, 'Cargando…')); vista.append(el('div.banda', {}, cabecera('Listado maestro')), c);
  try {
    const l = await maestro(); let est = '', ori = '', tx = ''; const chips = el('div.chips', {}), ul = enPc() ? el('div', {}) : el('ul.maestro', {}), cuenta = el('p.sec', {style: {margin: '14px 0 0'}}), b = el('input.campo', {type: 'search', placeholder: 'Código, título o labor', 'aria-label': 'Filtrar', oninput: () => { tx = norm(b.value.trim()); pinta(); }});
    const ve = () => l.filter(f => (!est || f.estado === est) && (!ori || (ori === 'x' ? f.externo : !f.externo)) && (!tx || norm([f.codigo, f.titulo, f.lugar, area(f.area)?.nombre].join(' ')).includes(tx))).sort((a, z) => (a.vence || '9').localeCompare(z.vence || '9') || a.titulo.localeCompare(z.titulo, 'es', {numeric: true}));
    const pinta = () => { const v = ve(), ch = (t, on, fn) => el('button.chip', {'aria-pressed': String(on), onclick: () => { fn(); pinta(); }}, t); chips.replaceChildren(ch(`Todos ${l.length}`, !est && !ori, () => est = ori = ''), ...['Vencido', 'Por vencer', 'En revisión'].map(e => [e, l.filter(f => f.estado === e).length]).filter(x => x[1]).map(([e, n]) => ch(`${e} ${n}`, est === e, () => est = est === e ? '' : e)), ch('Worldfine', ori === 'i', () => ori = ori === 'i' ? '' : 'i'), ch('Mandante', ori === 'x', () => ori = ori === 'x' ? '' : 'x'));
      cuenta.textContent = n_docs(v.length); const irA = f => controla() ? '#historial/' + f.id : docs.some(d => d.id === f.id) ? '#d/' + f.id : null;
      if (enPc()) return ul.replaceChildren(tabla('t-maestro', ['Título', 'Código', 'Tipo', 'Área', 'Origen', 'Rev.', 'Vence', 'Responsable', 'Estado'], v.slice(0, 300).map(f => ({ir: irA(f), celdas: [el('b', {}, f.titulo), f.codigo || (!f.externo && f.tipo === 'Procedimientos' ? 'Sin código' : ''), f.tipo, nombreLargo(f.area) || '', f.externo ? 'Mandante' : 'Worldfine', f.version || '', f.vence ? fecha(f.vence) : '', f.responsable || '', luz(f.estado)]}))));
      ul.replaceChildren(...v.slice(0, 300).map(f => el('li', {}, el('a', {href: controla() ? '#historial/' + f.id : docs.some(d => d.id === f.id) ? '#d/' + f.id : '#maestro'}, el('span', {}, el('b', {}, f.titulo), el('span.sec', {}, [f.codigo || (!f.externo && f.tipo === 'Procedimientos' ? 'Sin código' : ''), f.version && 'Rev. ' + f.version, area(f.area)?.nombre, f.externo && 'Mandante', f.vence && (f.vence < hoy() ? 'venció el ' : 'vence el ') + fecha(f.vence)].filter(Boolean).join(', '))), luz(f.estado))))); };
    c.replaceChildren(b, chips, cuenta, ul, el('div.pila', {}, el('button.btn.pri', {onclick: () => bajarXlsx([{nombre: 'Listado maestro', cols: COLS_M, filas: ve().map(celM)}], 'Listado maestro ' + hoy())}, 'Descargar en Excel'))); chips.style.margin = '12px -16px 0'; pinta();
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, porQue(e))); }
}
async function vHistorial(id) {
  if (!CON || !controla()) return ir('', true); const c = el('div', {}, el('p.sec', {}, 'Cargando…')); vista.append(el('div.banda', {}, cabecera('Historial')), c);
  try {
    const [a] = await pedir('/rest/v1/documentos?select=*&id=eq.' + encodeURIComponent(id)), v = await nube16(`/rest/v1/versiones?select=*&doc=eq.${encodeURIComponent(id)}&order=obsoleta.desc`), s = await nube16(`/rest/v1/solicitudes?select=*&doc=eq.${encodeURIComponent(id)}&estado=eq.revision`), m = a?.meta || s[0]?.meta || v[0]?.meta || {};
    const paso = (e, x, ls, ar, marca, banda) => el('li', {}, luz(e), el('b', {}, x.version ? 'Rev. ' + x.version : 'Sin revisión', x.emitido && el('span.sec', {}, ' del ' + fecha(x.emitido))), ls.filter(Boolean).map(t => el('p.chico', {}, t)), el('button.btn', {onclick: () => abrirRemoto(ar, x.titulo || m.titulo, marca, {banda})}, 'Ver'));
    c.replaceChildren(el('p', {}, el('b', {}, m.titulo || ''), el('span.sec', {style: {display: 'block'}}, [m.codigo, exM(leerMeta(m)) ? 'Lo entrega el mandante' : 'Documento de Worldfine'].filter(Boolean).join(', '))), el('ol.linea-t', {}, s.map(x => paso('En revisión', x.meta, [`Cargó ${x.nombre}, ${momento(x.creado)}`, x.meta.motivo && 'Cambio: ' + x.meta.motivo], x.archivo, 'EN REVISIÓN', 'En revisión: todavía no está aprobado')), a && paso(estadoDe(a.meta.vence, '', exM(leerMeta(a.meta)) ? diasTipo(a.meta.cat) : 0), a.meta, [`Publicado ${momento(a.mod)}`, a.aprob?.aprobo && `Cargó ${a.aprob.cargo}. Aprobó ${a.aprob.aprobo}, ${momento(a.aprob.fecha)}`, a.meta.motivo && 'Cambio: ' + a.meta.motivo], a.archivo, null, null),
      v.map(x => paso('Obsoleto', x.meta, [`${x.caso === 'retirada' ? 'Retirado' : 'Reemplazado'} por ${x.nombre}, ${momento(x.obsoleta)}`, x.aprob?.aprobo && `Había aprobado ${x.aprob.aprobo}`, x.meta.motivo && 'Cambio que introdujo: ' + x.meta.motivo], x.archivo, 'OBSOLETO', 'Versión obsoleta: no usar en terreno'))), v.length ? '' : el('p.sec', {}, 'No tiene versiones anteriores guardadas. Se conservan desde que se instaló la versión 1.6.'));
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, porQue(e))); }
}

/* observaciones */
function hojaObservar(d, pag) {
  const t = el('textarea', {rows: 4, placeholder: 'Qué está mal, falta o no calza con terreno'}), p = el('input', {type: 'number', inputmode: 'numeric', min: 1, value: pag || 1}), i = el('input', {type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: () => { fb.firstChild.textContent = i.files[0] ? 'Foto agregada: cambiar' : 'Agregar foto'; }}), fb = el('button.btn', {onclick: () => i.click()}, el('span', {}, 'Agregar foto')), m = el('p.mal', {role: 'alert'});
  abrirHoja(el('h2', {}, 'Reportar un problema'), el('p.sec', {}, d.titulo), el('label.c', {}, 'Qué observaste', t), d.tipo === 'pdf' && el('label.c', {}, 'Página', p), m, i, el('div.pila', {}, fb, el('button.btn.pri', {onclick: async e => {
    if (t.value.trim().length < 3) { m.textContent = 'Cuenta qué observaste.'; return t.focus(); } e.currentTarget.disabled = true; let fotoId;
    if (i.files[0]) try { const E = await import('./escaner.js'), c = await E.abrirFoto(i.files[0]), k = Math.min(1, 1600 / Math.max(c.width, c.height)), z = el('canvas', {}); z.width = c.width * k; z.height = c.height * k; z.getContext('2d').drawImage(c, 0, 0, z.width, z.height); fotoId = uid(); await escribir([['fotos', await E.aJpeg(z, .7), fotoId]]); } catch (x) { console.warn(x); fotoId = undefined; }
    await ajustar('obsEnviar', [...(aj.obsEnviar || []), {id: uid(), doc: d.id, titulo: d.titulo, version: d.version || '', pagina: d.tipo === 'pdf' ? Math.max(0, +p.value || 0) : 0, area: d.area, texto: t.value.trim().slice(0, 1900), nombre: miNombre(), creado: new Date().toISOString(), ...(fotoId && {fotoId})}]); cerrarHoja(); avisar(navigator.onLine ? 'Observación enviada. Te avisaremos cuando respondan.' : 'Guardada. Se enviará al tener internet.'); sincronizar(); }}, 'Enviar observación'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function vObservaciones() {
  if (!CON) return ir('', true); const l = aj.obs || [], ab = l.filter(o => o.estado === 'abierta'), ce = l.filter(o => o.estado === 'cerrada'), nv = respuestasNuevas(); if (nv.length) ajustar('obsVistas', [...(aj.obsVistas || []), ...nv.map(o => o.id)]);
  const una = o => el('div.reg', {}, el('b', {}, o.titulo), el('p.sec.chico', {}, `${o.version ? 'Rev. ' + o.version + ', ' : ''}${o.pagina ? 'página ' + o.pagina + ', ' : ''}${area(o.area)?.nombre || ''}. ${o.nombre}, ${momento(o.creado)}`), el('p', {}, o.texto), o.estado === 'cerrada' && el('p.resp', {}, el('b', {}, o.cerro + ': '), o.respuesta), el('div.fila', {}, o.foto && el('button.btn', {onclick: async () => { avisar('Descargando…', null, null, 0); try { const u = URL.createObjectURL(await pedir('/storage/v1/object/authenticated/registros/' + enSerie(o.foto), {blob: true})); aviso.hidden = true; abrirHoja(el('img', {src: u, alt: 'Foto de la observación', style: {'max-width': '100%', 'border-radius': '8px'}}), el('div.pila', {}, el('button.btn', {onclick: () => { cerrarHoja(); URL.revokeObjectURL(u); }}, 'Cerrar'))); } catch (e) { avisar(sinRed(e) ? 'Necesitas internet para ver la foto' : 'No tienes acceso a esta foto'); } }}, 'Ver foto'), docs.some(d => d.id === o.doc) && el('a.btn', {href: '#d/' + o.doc + (o.pagina ? '/' + o.pagina : '')}, 'Ver documento'), o.estado === 'abierta' && controla() && el('button.btn.pri', {onclick: () => hojaResponder(o)}, 'Responder')));
  vista.append(el('div.banda', {}, cabecera(controla() ? 'Observaciones' : 'Mis observaciones')), aj.obsEnviar?.length > 0 && el('p.sec', {}, `${aj.obsEnviar.length} por enviar al tener internet.`), !l.length && el('p', {}, 'No hay observaciones. Se reportan desde el menú de cada documento.'), ab.length > 0 && el('h2', {}, `Abiertas (${ab.length})`), ab.map(una), ce.length > 0 && el('h2', {}, 'Respondidas'), ce.slice(0, 40).map(una));
}
function hojaResponder(o) { const t = el('textarea', {rows: 3}), m = el('p.mal', {role: 'alert'}); abrirHoja(el('h2', {}, 'Responder y cerrar'), el('p.sec', {}, o.texto), el('label.c', {}, 'Qué se hizo', t), m, el('div.pila', {}, el('button.btn.pri', {onclick: async () => { if (t.value.trim().length < 3) { m.textContent = 'Escribe una respuesta.'; return; } try { await nube16('/rest/v1/rpc/responder', {metodo: 'POST', json: {p_id: o.id, p_respuesta: t.value.trim()}}); cerrarHoja(); await sincronizarControl(); pintar(); avisar('Observación cerrada'); } catch (e) { m.textContent = porQue(e); } }}, 'Cerrar observación'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar'))); }

/* vigencias */
const TIPOS_V = {persona: ['Licencia municipal', 'Licencia interna', 'Inducción', 'Curso', 'Examen ocupacional', 'Contrato'], instrumento: ['Calibración', 'Certificado', 'Mantención', 'Carga de extintor']};
let claseV = 'persona';
function vVigencias() {
  if (!CON) return ir('', true); const todas = esAdmin() || esJef(), l = (aj.vig || []).filter(v => v.clase === claseV).sort((a, b) => (a.vence || '9').localeCompare(b.vence || '9'));
  const linea = v => el('li', {}, el(esAdmin() ? 'button.t' : 'div.t', {onclick: esAdmin() ? () => hojaVigencia(v) : null}, el('b', {}, claseV === 'persona' && !todas ? v.tipo : v.nombre), el('span.sec', {}, [claseV === 'persona' && !todas ? '' : v.tipo, v.detalle, v.vence ? (v.vence < hoy() ? 'venció el ' : 'vence el ') + fecha(v.vence) : 'sin vencimiento'].filter(Boolean).join(', ')), claseV === 'persona' && todas && !sin22() && !v.trabajador && el('span.sec.chico', {}, 'No está unida a un trabajador de la lista: no avisa en las salidas')), luz(estadoDe(v.vence)));
  vista.append(el('div.banda', {}, cabecera('Vigencias'), el('div.fila', {}, [['persona', todas ? 'Personas' : 'Las mías'], ['instrumento', 'Instrumentos']].map(([k, n]) => el('button.chip', {'aria-pressed': String(claseV === k), onclick: () => { claseV = k; pintar(); }}, n)))),
    l.length ? el('ul.contactos', {}, l.map(linea)) : el('p', {}, claseV === 'persona' ? 'No hay vigencias de personas registradas.' : 'No hay instrumentos registrados.'), esAdmin() ? el('div.pila', {}, claseV === 'persona' ? el('button.btn.pri', {onclick: hojaPlanillaV}, 'Cargar desde Excel') : el('button.btn.pri', {onclick: () => hojaVigencia(null)}, 'Agregar instrumento'), l.length > 0 && el('button.btn', {onclick: () => bajarXlsx([{nombre: 'Vigencias', cols: COLS_V, filas: l.map(celV)}], 'Vigencias ' + hoy())}, claseV === 'persona' ? 'Descargar listado con estado' : 'Descargar en Excel')) : el('p.sec', {style: {'margin-top': '16px'}}, 'Las actualiza el encargado de la app.'));
}
const detalleBit = b => b.accion === 'Cambió permisos' ? (b.detalle || '').replace(/\badmin: /, 'encargado de la app: ').replace(/\beditor: /, 'sube documentos: ').replace(/\baprobador: /, 'aprueba: ') : b.detalle;
const COLS_V = [['Nombre', 30], ['Qué', 24], ['Detalle', 26], ['Vence', 13], ['Estado', 13]], celV = v => [v.nombre, v.tipo, v.detalle, {f: v.vence}, estadoDe(v.vence)];
async function hojaVigencia(v) {
  let gente = []; const per = (v?.clase || claseV) === 'persona'; if (per) try { gente = (await todasLasFilas('perfiles', 'nombre,correo')).filter(p => p.activo); } catch (e) { return avisar(porQue(e)); }
  const p = el('select', {}, el('option', {value: ''}, sin22() ? 'Otra persona, sin cuenta' : 'Alguien que no está en la lista'), sin22() ? gente.map(g => el('option', {value: g.id, selected: g.id === v?.persona}, g.nombre || g.correo)) : (() => { const ts = trabajadores().filter(t => t.activo || t.id === v?.trabajador).sort(porNombre), ns = new Set(ts.map(t => norm(t.nombre))), cs = gente.filter(g => !g.con_rut && !ns.has(norm(g.nombre || ''))); return [ts.length > 0 && el('optgroup', {label: 'Trabajadores'}, ts.map(t => el('option', {value: 't:' + t.id, selected: t.id === v?.trabajador}, t.nombre))), cs.length > 0 && el('optgroup', {label: 'Cuentas con correo'}, cs.map(g => el('option', {value: g.id, selected: !v?.trabajador && g.id === v?.persona}, g.nombre || g.correo)))]; })()), n = el('input', {type: 'text', value: v?.nombre || '', autocomplete: 'off', list: per ? 'tn' : null}), t = el('input', {type: 'text', value: v?.tipo || '', list: 'tv', autocomplete: 'off'}), de = el('input', {type: 'text', value: v?.detalle || '', autocomplete: 'off', placeholder: per ? 'Clase, institución' : 'Marca, número de serie'}), f = el('input', {type: 'date', value: v?.vence || ''}), m = el('p.mal', {role: 'alert'}), ln = el('label.c', {}, per ? 'Nombre' : 'Instrumento', n), ver = () => ln.hidden = per && !!p.value; p.onchange = ver; ver();
  const listoV = async t => { cerrarHoja(); await sincronizarControl(); quieto(); avisar(t); };
  abrirHoja(el('h2', {}, per ? 'Vigencia de una persona' : 'Vigencia de un instrumento'), per && el('label.c', {}, 'Persona', p), ln, el('label.c', {}, 'Qué vence', t), per && el('datalist', {id: 'tn'}, trabajadores().filter(x => x.activo).map(x => el('option', {value: x.nombre}))), el('datalist', {id: 'tv'}, TIPOS_V[per ? 'persona' : 'instrumento'].map(x => el('option', {value: x}))), el('div.dos', {}, el('label.c', {}, 'Detalle', de), el('label.c', {}, 'Vence el', f)), per && el('p.sec.chico', {style: {'margin-top': '10px'}}, 'En exámenes anota solo la fecha. No escribas resultados, diagnósticos ni restricciones.'), m,
    el('div.pila', {}, el('button.btn.pri', {onclick: async () => { const nom = per && p.value ? p.selectedOptions[0].textContent : n.value.trim(); if (!nom || !t.value.trim()) { m.textContent = 'Completa el nombre y qué vence.'; return; } try { await nube16('/rest/v1/vigencias?on_conflict=id', {metodo: 'POST', cab: {Prefer: 'resolution=merge-duplicates,return=minimal'}, json: {id: v?.id || uid(), clase: per ? 'persona' : 'instrumento', persona: per && p.value && !p.value.startsWith('t:') ? p.value : null, ...(!sin22() && {trabajador: per && p.value.startsWith('t:') ? p.value.slice(2) : null}), nombre: nom, tipo: t.value.trim(), detalle: de.value.trim(), vence: f.value || null}}); await listoV('Vigencia guardada'); } catch (e) { m.textContent = porQue(e); } }}, 'Guardar'), v && el('button.btn.mal', {onclick: async () => { try { await nube16('/rest/v1/vigencias?id=eq.' + v.id, {metodo: 'DELETE'}); await listoV('Vigencia eliminada'); } catch (e) { m.textContent = porQue(e); } }}, 'Eliminar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}

/* bitácora */
async function vBitacora() {
  if (!CON || !controla()) return ir('', true); const c = el('div', {}, el('p.sec', {}, 'Cargando…')); let n = 100; vista.append(el('div.banda', {}, cabecera('Bitácora')), el('p.sec', {}, 'La escribe la base de datos sola. Nadie puede editarla desde la app.'), c);
  const pinta = async () => { try { const l = await nube16(`/rest/v1/bitacora?select=*&order=id.desc&limit=${n}`); let d = ''; c.replaceChildren(...l.flatMap(b => { const x = fecha(diaDe(b.cuando)), t = x !== d && el('h2', {}, d = x); return [t, el('div.bit', {}, el('span.sec', {}, new Date(b.cuando).toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit', hour12: false})), el('div', {}, el('b', {}, b.nombre), ` ${b.accion.charAt(0).toLowerCase() + b.accion.slice(1)} `, b.que && el('b', {}, b.que), b.detalle && el('span.sec.chico', {style: {display: 'block'}}, detalleBit(b))))]; }).filter(Boolean), l.length === n ? el('button.btn.todo', {style: {'margin-top': '16px'}, onclick: () => { n += 200; pinta(); }}, 'Ver más') : ''); } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, porQue(e))); } }; pinta();
}

/* cumplimiento de terreno */
function faltaEn(x) { // x: registros de una salida; devuelve [documento, personas a quienes les falta]
  const hay = new Set(x.map(z => z.formato)), out = [];
  for (const k of cfg('formatos').filter(f => f.obligatorio)) { if (hay.has(k.nombre)) continue; const p = porPersona(k) ? personasDe(x.map(z => z.personas).join(',')).filter(n => !hay.has(`${k.nombre} - ${n}`)) : []; if (!porPersona(k) || p.length) out.push([k.nombre, p]); }
  return out;
}
function cumplimiento(l) { // l: filas de registros
  const g = new Map(); for (const r of l) { if (!g.has(r.salida)) g.set(r.salida, []); g.get(r.salida).push(r); } const falta = new Map(), porArea = new Map(); let ok = 0;
  for (const x of g.values()) { const f = faltaEn(x), a = porArea.get(x[0].area) || {t: 0, ok: 0}; a.t++; if (!f.length) { a.ok++; ok++; } porArea.set(x[0].area, a); f.forEach(([n, p]) => falta.set(n, (falta.get(n) || 0) + (p.length || 1))); }
  return {total: g.size, ok, porArea: [...porArea].sort((a, b) => a[1].ok / a[1].t - b[1].ok / b[1].t), falta: [...falta].sort((a, b) => b[1] - a[1])};
}
const tarjetaCumple = l => { const c = cumplimiento(l); return el('div.cumple', {}, anillo(c.ok, c.total), el('div', {}, el('b', {}, `${Math.round(100 * c.ok / c.total)}% de las salidas completas`), c.falta.length > 0 && el('p.sec.chico', {}, 'Lo que más falta: ' + c.falta.slice(0, 2).map(([n, k]) => `${n} (${k})`).join(', ')), c.porArea.length > 1 && el('div.barras', {}, c.porArea.map(([a, x]) => el('div', {}, el('span', {}, area(a)?.nombre || a), el('span.riel', {}, el('i', {style: {width: 100 * x.ok / x.t + '%'}})), el('span', {}, `${x.ok}/${x.t}`)))))); };

/* carpeta para auditoría */
function vAuditoria() {
  if (!CON || !(esAdmin() || puedeEditar())) return ir('', true);
  const y = hoy().slice(0, 4), d1 = el('input', {type: 'date', value: hoy().slice(0, 8) + '01', max: hoy()}), d2 = el('input', {type: 'date', value: hoy(), max: hoy()}), a = el('select', {}, el('option', {value: ''}, 'Todas las que puedo ver'), opArbol('', 'completa'));
  const op = [['docs', 'Documentos vigentes', 'Los PDF y su listado maestro', 1], ['obs', 'Versiones obsoletas del período', 'Lo reemplazado o retirado', 1], ['lec', 'Lecturas confirmadas', 'Quién leyó y cuándo', 1], ['reg', 'Registros de terreno', 'ARO, check list y su cumplimiento', 1], ['rep', 'Observaciones', 'Reportes y respuestas', 1], ['bit', 'Bitácora', 'Movimientos del período', 1], ['ins', 'Vigencias de instrumentos', '', 1], ['cha', 'Charlas y capacitaciones', 'Asistentes y hojas firmadas', 1], ['per', 'Vigencias de personas', 'Contiene datos personales', 0]].filter(o => !['per', 'cha'].includes(o[0]) || esAdmin() || esJef()), ck = op.map(o => el('input', {type: 'checkbox', checked: !!o[3], value: o[0]}));
  vista.append(el('div.banda', {}, cabecera('Carpeta para auditoría')), el('p.sec', {}, 'Arma un ZIP con las evidencias y un índice en Excel con enlaces a cada archivo.'), el('div.dos', {}, el('label.c', {}, 'Desde', d1), el('label.c', {}, 'Hasta', d2)), el('label.c', {}, 'Área', a), op.map((o, i) => el('label.op', {}, ck[i], el('span', {}, o[1], o[2] && el('span.sec', {}, o[2])))), el('button.btn.pri.todo', {style: {'margin-top': '18px'}, onclick: () => { if (!d1.value || !d2.value || d1.value > d2.value) return avisar('Revisa las fechas'); const q1 = ck.filter(c => c.checked).map(c => c.value); if (!q1.length) return avisar('Elige al menos una evidencia'); armarAuditoria(d1.value, d2.value, a.value, new Set(q1)); }}, 'Crear carpeta'));
}
async function armarAuditoria(d1, d2, ar, que) {
  const t = el('p.sec', {style: {'overflow-wrap': 'anywhere'}}, 'Reuniendo datos'), barra = el('progress', {}); hoja.dataset.fija = 1; abrirHoja(el('h2', {}, 'Preparando la auditoría'), t, barra); let bloqueo; try { bloqueo = await navigator.wakeLock?.request('screen'); } catch { /* opcional */ }
  try {
    const fA = ar ? `&area=in.(${idsDe(ar)})` : '', ini = new Date(d1 + 'T00:00:00').toISOString(), fin = new Date(enDias(d2, 1) + 'T00:00:00').toISOString(), nA = x => nombreLargo(x) || x, hojas = [], bajar = [], usados = new Set(), libre = (p, e) => { let r = p + e, k = 2; while (usados.has(norm(r))) r = `${p} (${k++})${e}`; usados.add(norm(r)); return r; }, R = (n, a, ...p) => [n, ...a.split(' / '), ...p].map(nombreSeguro).join('/'), agrega = (b, u, r) => { bajar.push([b, u, r]); return {l: r}; };
    const todo = async p => { const o = []; for (let i = 0; ; i += 500) { const f = await nube16(`${p}&limit=500&offset=${i}`); o.push(...f); if (f.length < 500) return o; } };
    if (que.has('docs')) hojas.push({nombre: 'Listado maestro', cols: [...COLS_M, ['Archivo', 10]], filas: (await maestro()).filter(f => !ar || idsDe(ar).includes(f.area)).map(f => [...celM(f), f.sol ? '' : agrega('documentos', f.archivo, libre(R('1 Documentos vigentes', nA(f.area), f.tipo, [f.codigo && !norm(f.titulo).includes(norm(f.codigo)) ? f.codigo : '', f.titulo].filter(Boolean).join(' ')), '.' + ext(f.archivo)))])});
    if (que.has('obs')) hojas.push({nombre: 'Obsoletos', cols: [['Código', 16], ['Título', 44], ['Revisión', 10], ['Área', 24], ['Caso', 14], ['Fecha', 13], ['Por', 24], ['Motivo del cambio', 40], ['Archivo', 10]], filas: (await todo(`/rest/v1/versiones?select=*&obsoleta=gte.${ini}&obsoleta=lt.${fin}${fA}&order=id`)).map(v => [v.meta.codigo, v.meta.titulo, v.meta.version, nA(v.area), v.caso === 'retirada' ? 'Retirado' : 'Reemplazado', {f: diaDe(v.obsoleta)}, v.nombre, v.motivo, agrega('documentos', v.archivo, libre(R('2 Obsoletos', nA(v.area), `${v.meta.titulo || v.doc}${v.meta.version && !/rev/i.test(v.meta.titulo || '') ? ' Rev ' + v.meta.version : ''} OBSOLETO ${diaDe(v.obsoleta)}`), '.' + ext(v.archivo)))])});
    if (que.has('lec')) hojas.push({nombre: 'Lecturas', cols: [['Documento', 46], ['Revisión', 10], ['Área', 24], ['Persona', 28], ['Leído', 18]], filas: (await todo(`/rest/v1/lecturas?select=*&leido=gte.${ini}&leido=lt.${fin}${fA}&order=leido`)).map(x => [x.titulo, x.version, nA(x.area), x.nombre, momento(x.leido)])});
    if (que.has('reg')) { const l = (await todo(`/rest/v1/registros?select=*&fecha=gte.${d1}&fecha=lt.${enDias(d2, 1)}${fA}&order=fecha,creado`)).map(r => ({...r, fecha: String(r.fecha).slice(0, 10)})), c = cumplimiento(l); hojas.push({nombre: 'Registros de terreno', cols: [['Fecha', 13], ['Turno', 9], ['Área', 24], ['Labor', 24], ['Equipo', 34], ['Documento', 26], ['Páginas', 9], ['Subió', 24], ['Archivo', 10]], filas: l.map(r => [{f: r.fecha}, r.turno, nA(r.area), r.lugar, r.personas, r.formato, r.paginas, r.nombre, agrega('registros', r.archivo, libre(R('3 Registros de terreno', nA(r.area), `${r.fecha} ${r.turno}${r.lugar ? ' ' + r.lugar : ''}`, r.formato), '.pdf'))])}, {nombre: 'Cumplimiento', cols: [['Área', 28], ['Salidas', 10], ['Completas', 11], ['Cumplimiento', 14]], filas: [...c.porArea.map(([k, x]) => [nA(k), x.t, x.ok, {p: x.ok / x.t}]), ...(c.total ? [['Total', c.total, c.ok, {p: c.ok / c.total}], [], ...c.falta.map(([n, k]) => ['Falta ' + n, k])] : [])]}); }
    if (que.has('rep')) hojas.push({nombre: 'Observaciones', cols: [['Fecha', 13], ['Documento', 40], ['Página', 9], ['Área', 24], ['Observación', 50], ['Reportó', 24], ['Estado', 12], ['Respuesta', 50], ['Respondió', 24], ['Cerrada', 13]], filas: (await todo(`/rest/v1/observaciones?select=*&creado=gte.${ini}&creado=lt.${fin}${fA}&order=creado`)).map(o => [{f: diaDe(o.creado)}, o.titulo, o.pagina || '', nA(o.area), o.texto, o.nombre, o.estado, o.respuesta, o.cerro, {f: o.cerrada ? diaDe(o.cerrada) : ''}])});
    if (que.has('cha')) { const deA = ar && new Set(trabajadores().filter(w => idsDe(ar).includes(w.area)).map(w => w.id)); let l = []; try { l = (await todo(`/rest/v1/charlas?select=*&fecha=gte.${d1}&fecha=lte.${d2}&order=fecha,id`)).map(x => ({...x, fecha: String(x.fecha).slice(0, 10)})).filter(x => !deA || x.gente.some(g => deA.has(g))); } catch (e) { if (sinRed(e) || !/supabase_v/.test(e.message)) throw e; } if (l.length) hojas.push(...hojasCharlas(l, x => agrega('charlas', x.archivo, libre('4 Charlas/' + nombreSeguro(`${x.fecha} ${x.tema}`), '.pdf')))); }
    if (que.has('ins') || que.has('per')) { const v = await todo('/rest/v1/vigencias?select=*&order=vence'); for (const [k, c, n] of [['ins', 'instrumento', 'Vigencias instrumentos'], ['per', 'persona', 'Vigencias personas']]) if (que.has(k)) hojas.push({nombre: n, cols: COLS_V, filas: v.filter(x => x.clase === c).map(x => celV({...x, vence: x.vence && String(x.vence).slice(0, 10)}))}); }
    if (que.has('bit')) hojas.push({nombre: 'Bitácora', cols: [['Fecha y hora', 18], ['Persona', 26], ['Acción', 24], ['Sobre', 44], ['Área', 24], ['Detalle', 60]], filas: (await todo(`/rest/v1/bitacora?select=*&cuando=gte.${ini}&cuando=lt.${fin}${fA}&order=id`)).map(b => [momento(b.cuando), b.nombre, b.accion, b.que, b.area ? nA(b.area) : '', detalleBit(b)])});
    const items = [], malos = []; barra.max = bajar.length || 1; for (const [i, [b, u, r]] of bajar.entries()) { t.textContent = `${i + 1} de ${bajar.length}: ${r.split('/').pop()}`; barra.value = i; try { const x = new Uint8Array(await (await pedir(`/storage/v1/object/authenticated/${b}/${enSerie(u)}`, {blob: true})).arrayBuffer()); items.push({nombre: r, blob: new Blob([x]), crc: crc32(x)}); } catch (e) { if (sinRed(e) || ses.muerta) throw e; console.warn(e); malos.push(r); } }
    if (malos.length) hojas.push({nombre: 'No descargados', cols: [['Archivo', 90]], filas: malos.map(m => [m])});
    const x = await libro(hojas); items.unshift({nombre: 'Indice.xlsx', blob: x, crc: crc32(new Uint8Array(await x.arrayBuffer()))}); const f = new File([armarZip(items)], nombreSeguro(`Auditoría ${ar ? nA(ar) + ' ' : ''}${d1} a ${d2}`) + '.zip', {type: 'application/zip'}); delete hoja.dataset.fija;
    abrirHoja(el('h2', {}, 'Carpeta lista'), el('p.sec', {}, `${bajar.length - malos.length} archivos, ${peso(f.size)}. Descomprímela antes de abrir Indice.xlsx para que funcionen los enlaces.`), malos.length > 0 && el('p.mal', {}, `${malos.length} no se pudieron descargar: están anotados en el índice.`), el('div.pila', {}, el('button.btn.pri', {onclick: () => { cerrarHoja(); entregar(f); }}, 'Guardar carpeta'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
  } catch (e) { console.warn(e); delete hoja.dataset.fija; cerrarHoja(); avisar(porQue(e), null, null, 6000); } finally { bloqueo?.release?.().catch(() => {}); }
}

/* ---------- trabajadores por área ---------- */
let sin17 = false;
const veTodos = () => esAdmin() || esJef(), miArea = () => ses?.perfil?.area || '', trabajadores = () => CON ? aj.trab || [] : [];
const rutLimpio = s => String(s ?? '').toUpperCase().replace(/[^0-9K]/g, '').replace(/^0+/, '');
function rutValido(s) { // devuelve 12345678-5, '' si viene vacío o null si no es válido
  const r = rutLimpio(s); if (!r) return ''; if (!/^\d{6,8}[0-9K]$/.test(r)) return null;
  let t = 0, m = 2; for (let i = r.length - 2; i >= 0; i--) { t += +r[i] * m; m = m === 7 ? 2 : m + 1; } const d = 11 - t % 11, dv = d === 11 ? '0' : d === 10 ? 'K' : String(d); return dv === r.at(-1) ? r.slice(0, -1) + '-' + dv : null;
}
const rutBonito = r => r ? r.replace(/^(\d+)(-.)$/, (_, n, d) => n.replace(/\B(?=(\d{3})+$)/g, '.') + d) : '';
const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');
/* vencimientos de quienes bajan: la persona, jefatura y administración ven qué vence; los demás, solo que hay algo vencido */
const sin22 = () => !Array.isArray(aj.alertas);
async function traerAlertas() { try { const l = (await pedir('/rest/v1/rpc/alertas_salida', {metodo: 'POST', json: {}})).map(a => ({...a, vence: String(a.vence).slice(0, 10)})); if (JSON.stringify(l) !== JSON.stringify(aj.alertas)) await ajustar('alertas', l); } catch (e) { if (!faltaTabla(e)) throw e; } }
const vencidoDe = (id, dia) => (aj.alertas || []).filter(a => a.trabajador === id && a.vence < dia).map(a => a.tipo ? `${a.tipo}, venció el ${fecha(a.vence)}` : 'Tiene algo vencido');
const porVencerDe = (id, dia) => (aj.alertas || []).filter(a => a.trabajador === id && a.tipo && a.vence >= dia && a.vence <= enDias(dia, 30)).map(a => `${a.tipo}, vence el ${fecha(a.vence)}`);
const vencidosEn = (gente, dia) => (gente || []).map(g => [g.nombre, vencidoDe(g.id, dia)]).filter(x => x[1].length);
const cajaVencidos = l => el('div.vencidos', {role: 'alert'}, el('b', {}, l.length > 1 ? 'Revisa esto antes de bajar' : 'Revisa antes de bajar'), el('ul', {}, l.map(([n, t]) => el('li', {}, el('b', {}, n), el('span', {}, t.join('. '))))), l.some(x => x[1].includes('Tiene algo vencido')) && el('p.sec', {}, 'El detalle lo ve cada persona en Ajustes, Mis vigencias.'));
function confirmarVencidos(eq, dameFecha, boton, texto) { // la primera vez muestra el aviso; si vuelve a tocar con las mismas personas, sigue
  const zona = el('div', {}), t0 = boton.textContent; let visto = '';
  return {zona, limpia: () => { if (visto) { visto = ''; zona.replaceChildren(); boton.textContent = t0; } }, sigue: () => { const l = vencidosEn(eq.valor().gente, dameFecha()), k = JSON.stringify([l, dameFecha()]); if (!l.length || visto === k) return true; visto = k; zona.replaceChildren(cajaVencidos(l)); boton.textContent = texto; zona.scrollIntoView({block: 'center', behavior: 'smooth'}); return false; }};
}
async function traerTrabajadores() { try { const l = await pedir('/rest/v1/rpc/mis_trabajadores', {metodo: 'POST', json: {}}); sin17 = false; if (JSON.stringify(l) !== JSON.stringify(aj.trab)) { await ajustar('trab', l); if (ruta()[0] === 'trabajadores' && !hoja.open) quieto(); } } catch (e) { if (faltaTabla(e)) sin17 = true; else throw e; } }

function elegirGente(v, dameArea, dameFecha = hoy, {fuera = new Set(), titulo = 'Quiénes bajan', alCambiar = () => {}, charla = false} = {}) { // selector de quiénes bajan: cada área ve a su gente; jefatura y administración, a todos
  const marcados = new Map((v.gente || []).map(g => [g.id, g.nombre])), caja = el('div.gente', {role: 'group', 'aria-label': titulo}), cuenta = el('span.sec', {}), otros = el('input', {type: 'text', value: v.otros ?? (v.gente ? '' : v.personas || ''), placeholder: 'Separa los nombres con coma', autocomplete: 'off'}), b = el('input.campo', {type: 'search', placeholder: 'Buscar por nombre', 'aria-label': 'Buscar trabajador', oninput: () => pinta()});
  const pinta = () => {
    const act = trabajadores().filter(t => (t.activo || marcados.has(t.id)) && !fuera.has(t.id)), q1 = norm(b.value.trim()), l = act.filter(t => !q1 || norm(t.nombre).includes(q1)), mia = dameArea(), en = x => (x === mia) * 2 + (cima(area(x)) === cima(area(mia))), todosG = [...new Set(l.map(t => t.area))].sort((x, y) => en(y) - en(x) || areas.indexOf(area(x)) - areas.indexOf(area(y))), gs = todosG.length > 1 || veTodos() ? todosG : [null];
    b.hidden = act.length < 9; cuenta.textContent = marcados.size ? ` ${marcados.size} marcado${marcados.size > 1 ? 's' : ''}` : '';
    caja.replaceChildren(...gs.flatMap(g => { const x = l.filter(t => !g || t.area === g).sort(porNombre); const t1 = x.length > 1 && x.every(t => marcados.has(t.id)), todosB = charla && x.length > 1 && el('button.chip', {type: 'button', onclick: () => { x.forEach(t => t1 ? marcados.delete(t.id) : marcados.set(t.id, t.nombre)); pinta(); alCambiar(); }}, t1 ? 'Quitar a todos' : 'Marcar a todos'); return [(g || todosB) && el('p.grupo' + (todosB ? '.con' : ''), {}, el('span', {}, g ? nombreLargo(g) || g : 'Tu área'), todosB), ...x.map(t => el('label', {}, el('input', {type: 'checkbox', checked: marcados.has(t.id), onchange: e => { e.target.checked ? marcados.set(t.id, t.nombre) : marcados.delete(t.id); cuenta.textContent = marcados.size ? ` ${marcados.size} marcado${marcados.size > 1 ? 's' : ''}` : ''; alCambiar(); }}), el('span', {}, t.nombre, t.cargo && el('span.sec', {}, t.cargo), !charla && vencidoDe(t.id, dameFecha()).map(x => el('span.sec.vencido', {}, x)), !charla && porVencerDe(t.id, dameFecha()).map(x => el('span.sec', {}, x)))))]; }).filter(Boolean), l.length ? '' : el('p.sec', {}, q1 ? 'Nadie con ese nombre.' : CON && !veTodos() && !miArea() ? 'Tu cuenta no tiene un área asignada. Pídela al encargado de la app; mientras tanto, escribe los nombres abajo.' : 'Aún no hay trabajadores en la lista. Escribe los nombres abajo.'));
  };
  const u = (aj.ultimaSalida?.gente || []).filter(g => trabajadores().some(t => t.id === g.id && t.activo)), rep = !v.id && !charla && u.length > 0 && el('button.btn.todo.mismo', {type: 'button', onclick: () => { marcados.clear(); u.forEach(g => marcados.set(g.id, g.nombre)); pinta(); alCambiar(); }}, `Mismo equipo de la última vez (${u.length})`);
  pinta(); return {pinta, nodo: el('div', {}, el('p.rotulo', {}, titulo, cuenta), rep, b, caja, el('label.c', {}, trabajadores().length ? 'Otras personas (opcional)' : 'Nombres', otros)), valor: () => { const gente = [...marcados].map(([id, nombre]) => ({id, nombre})).sort(porNombre), o = otros.value.trim(); return {gente, otros: o, personas: personasDe([...gente.map(g => g.nombre.replace(/[,;]/g, '')), o].join('\n')).join(', ')}; }};
}

const ESTADO = {listo: 'Entra a la app', pendiente: 'Acceso creado, aún no entra', vencido: 'Clave temporal vencida', inactivo: 'Acceso desactivado'};
const sin20 = () => trabajadores().length > 0 && !('acceso' in trabajadores()[0]);
function vTrabajadores() {
  if (!CON || !veTodos()) return ir('', true); const l = trabajadores(), ed = esAdmin(), c = el('div', {}), b = el('input.campo', {type: 'search', placeholder: 'Nombre o RUT', 'aria-label': 'Buscar trabajador', oninput: () => pinta()}); let baja = false;
  const pinta = () => { const t = norm(b.value.trim()), r = rutLimpio(b.value), x = l.filter(w => w.activo !== baja && (!t || norm(w.nombre).includes(t) || (/\d{3}/.test(r) && rutLimpio(w.rut).includes(r)))), gs = [...new Set(x.map(w => w.area))].sort((p, q) => areas.indexOf(area(p)) - areas.indexOf(area(q))), n = l.filter(w => !w.activo).length;
    let antes = null; c.replaceChildren(...gs.flatMap(g => { const y = x.filter(w => w.area === g).sort(porNombre), k = area(g), p = cima(k), t2 = antes !== p && el('h2', {}, `${nombreLargo(p?.id || g) || g} (${x.filter(w => cima(area(w.area)) === p).length})`); antes = p; return [t2 || '', hijos(p?.id).length > 0 && el('h3', {}, `${esDepto(k) ? k.nombre : 'Sin departamento'} (${y.length})`) || '', el('ul.contactos', {}, y.map(w => el('li', {}, el('a.t', {href: '#ficha/' + w.id}, el('b', {}, w.nombre), el('span.sec', {}, [rutBonito(w.rut) || 'Sin RUT', w.cargo].filter(Boolean).join(', ')), w.activo && ESTADO[w.acceso] && el('span.sec.' + w.acceso, {}, ESTADO[w.acceso])))))]; }), x.length ? '' : el('p.sec', {style: {'margin-top': '14px'}}, l.length ? 'Nadie con ese criterio.' : 'La lista está vacía. Cárgala desde Excel o agrega uno por uno.'), n > 0 || baja ? el('button.btn.todo', {style: {'margin-top': '16px'}, onclick: () => { baja = !baja; pinta(); }}, baja ? 'Ver activos' : `Ver dados de baja (${n})`) : ''); };
  pinta(); vista.append(el('div.banda', {}, cabecera('Trabajadores')), sin17 && el('p.mal', {}, 'Falta ejecutar supabase_v1.7.sql en Supabase.'), el('p.sec', {}, 'Cada cuenta ve solo los nombres de su área, con todos sus departamentos. El RUT lo ven jefatura y el encargado de la app.'), ed && !sin17 && el('div.pila', {style: {margin: '0 0 16px'}}, el('button.btn.pri', {onclick: () => hojaTrabajador(null)}, 'Agregar trabajador'), el('button.btn', {onclick: hojaImportar}, 'Cargar desde Excel'), l.length > 0 && el('button.btn', {onclick: hojaAccesos}, 'Dar acceso a la app')), l.length > 8 && b, c);
}
const mensajeAcceso = () => `Ya puedes entrar a Control Documental WF:\n${location.origin + location.pathname.replace(/index\.html$/, '')}\n\nUsuario: tu RUT\nContraseña: los primeros 6 dígitos de tu RUT\n\nAl entrar tendrás que crear tu propia contraseña. Hazlo hoy: la temporal vence en 15 días.`;
const hojaAviso = (t, malos = []) => abrirHoja(el('h2', {}, t), malos.length > 0 && el('ul.res', {}, malos.map(x => el('li', {}, x))), el('p', {}, 'Mándale este mensaje a cada persona. No lleva nombres ni RUT.'), el('p.cita', {}, mensajeAcceso()), el('div.pila', {}, el('button.btn.pri', {onclick: async () => { const x = mensajeAcceso(); if (navigator.share) { try { await navigator.share({text: x}); return; } catch (e) { if (e.name === 'AbortError') return; } } navigator.clipboard.writeText(x).then(() => avisar('Copiado: pégalo en WhatsApp'), () => avisar('No se pudo copiar')); }}, 'Compartir mensaje'), el('button.btn', {onclick: cerrarHoja}, 'Cerrar')));
const falta20 = () => abrirHoja(el('h2', {}, 'Falta un paso'), el('p', {}, 'Para que entren con RUT, ejecuta supabase_v2.0.sql y crea la función «accesos» en Supabase. Después abre la app con internet.'), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido')));
async function hojaAccesos() { // crea los accesos con RUT de una vez
  if (sin20()) return falta20(); let pf; try { pf = await todasLasFilas('perfiles', 'id'); } catch { return avisar('Necesitas internet para crear accesos'); }
  const pal = t => norm(t).split(/[^a-z0-9]+/).filter(x => x.length > 2), conCorreo = w => pf.some(p => !p.con_rut && p.activo && (n => n.length > 1 && n.every(x => pal(w.nombre).includes(x)))(pal(p.nombre || '')));
  const l = trabajadores().filter(w => w.activo && ['', 'vencido'].includes(w.acceso)).sort((a, b) => areas.indexOf(area(a.area)) - areas.indexOf(area(b.area)) || porNombre(a, b)), no = w => area(w.area)?.restringida || !area(w.area) ? 'Jefatura entra con correo' : !w.rut ? 'Falta su RUT' : '';
  if (!l.length) return hojaAviso('Todos tienen acceso creado');
  const ck = l.map(w => el('input', {type: 'checkbox', disabled: !!no(w), checked: !no(w) && !conCorreo(w), onchange: () => pinta()})), b = el('button.btn.pri', {onclick: async () => {
    const van = l.filter((_, i) => ck[i].checked), malos = []; let n = 0; hoja.dataset.fija = 1; const que = el('p.sec', {}, ''), barra = el('progress', {max: van.length, value: 0}); abrirHoja(el('h2', {}, 'Creando accesos'), que, barra);
    for (const [i, w] of van.entries()) { que.textContent = `${i + 1} de ${van.length}: ${w.nombre}`; barra.value = i; try { await pedirAcceso({accion: 'crear', trabajador: w.id}); n++; } catch (e) { console.warn(e); if (sinRed(e) || [401, 404].includes(e.estado)) { malos.push(sinRed(e) ? 'Se cortó la conexión o falta crear la función «accesos». Los que faltan se pueden crear después.' : 'No se pudo: ' + e.message); break; } malos.push(`${w.nombre}: ${e.message}`); } }
    await traerTrabajadores().catch(() => {}); delete hoja.dataset.fija; cerrarHoja(); quieto(); if (n) hojaAviso(`${n} acceso${n > 1 ? 's' : ''} creado${n > 1 ? 's' : ''}`, malos); else abrirHoja(el('h2', {}, 'No se crearon accesos'), malos.map(x => el('p', {}, x)), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido')));
  }}), pinta = () => { const n = ck.filter(c => c.checked).length; b.disabled = !n; b.textContent = n ? `Crear ${n} acceso${n > 1 ? 's' : ''}` : 'Elige a quiénes'; };
  pinta(); abrirHoja(el('h2', {}, 'Dar acceso con RUT'), el('p.sec', {}, 'Entrarán con su RUT y sus primeros 6 dígitos. No verán nada hasta crear su propia contraseña, y la temporal vence en 15 días.'), l.map((w, i) => el('label.op', {}, ck[i], el('span', {}, w.nombre, el('span.sec', {}, no(w) || (conCorreo(w) ? 'Parece que ya entra con correo' : w.acceso === 'vencido' ? 'Su clave venció: se renueva' : nombreLargo(w.area)))))), el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
// Un área o departamento recién creado vive solo en este equipo hasta publicarlo: se crea en la nube antes de asignarlo a alguien.
async function areaEnNube(id) {
  const a = area(id); if (!CON || !a || !a.pend || a.srv) return; if (a.padre) await areaEnNube(a.padre);
  try { await pedir('/rest/v1/areas?on_conflict=id', {metodo: 'POST', cab: {Prefer: 'resolution=merge-duplicates,return=minimal'}, json: {id: a.id, nombre: a.nombre, color: a.color, orden: a.orden, restringida: !!a.restringida, ...(!sin18() && {padre: a.padre || null})}}); }
  catch (e) { if (sinRed(e) || ses.muerta) throw e; throw new ErrApi(`No se pudo crear «${a.nombre}» en la nube: ${/row-level|policy/i.test(e.message) ? 'necesitas el permiso «Sube documentos».' : e.message}`, e.estado); }
  a.pend = false; a.srv = true; await escribir([['areas', a]]);
}
const SIN_AREA = 'Esa área o departamento ya no existe en la nube. Elige otra, o revísala en Ajustes, Áreas.', sinArea = e => e.codigo === '23503' || /foreign key/i.test(e.message);
const subirTrab = async f => { await areaEnNube(f.area); return pedir('/rest/v1/trabajadores?on_conflict=id', {metodo: 'POST', cab: {Prefer: 'resolution=merge-duplicates,return=minimal'}, json: f}); };
function hojaTrabajador(w) {
  const n = el('input', {type: 'text', value: w?.nombre || '', autocomplete: 'off'}), r = el('input', {type: 'text', value: rutBonito(w?.rut), autocomplete: 'off', placeholder: '12.345.678-5', autocapitalize: 'characters'}), a = el('select', {}, opArea(w?.area || '')), c = el('input', {type: 'text', value: w?.cargo || '', autocomplete: 'off'}), m = el('p.mal', {role: 'alert'});
  const guarda = async (f, t) => { try { await subirTrab(f); cerrarHoja(); await traerTrabajadores(); if (['trabajadores', 'ficha'].includes(ruta()[0])) quieto(); if (w?.acceso && w.activo && f.activo && f.rut !== w.rut) abrirHoja(el('h2', {}, 'Cambió su RUT'), el('p', {}, 'Para que entre con el RUT nuevo, abre su ficha y toca «Restablecer su clave».'), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido'))); else avisar(t); } catch (e) { console.warn(e); m.textContent = sinArea(e) ? SIN_AREA : e.codigo === '23505' || /rut_key|duplicate/i.test(e.message) ? 'Ya existe otro trabajador con ese RUT. Búscalo por su RUT, también en «Ver dados de baja».' : porQue(e); } }, fila = x => ({id: w?.id || uid(), nombre: n.value.trim().replace(/\s+/g, ' '), rut: rutValido(r.value) || null, area: a.value, cargo: c.value.trim(), activo: w?.activo ?? true, ...x});
  const revisa = () => { const t = n.value.trim().length < 3 ? 'Escribe el nombre.' : rutValido(r.value) === null ? 'El RUT no es válido: revisa el número y el dígito verificador.' : !a.value ? 'Elige el área.' : ''; m.textContent = t; return !t; };
  abrirHoja(el('h2', {}, w ? 'Editar trabajador' : 'Trabajador nuevo'), el('label.c', {}, 'Nombre completo', n), el('div.dos', {}, el('label.c', {}, 'RUT', r), el('label.c', {}, 'Cargo (opcional)', c)), el('label.c', {}, 'Área y departamento', a), m, el('div.pila', {}, el('button.btn.pri', {onclick: () => revisa() && guarda(fila(), 'Trabajador guardado')}, 'Guardar'), w && el('button.btn' + (w.activo ? '.mal' : ''), {onclick: () => revisa() && guarda(fila({activo: !w.activo}), w.activo ? 'Dado de baja: ya no aparece para marcar' : 'Reactivado')}, w.activo ? 'Dar de baja' : 'Reactivar'), w?.activo && !sin20() && w.rut && area(w.area) && !area(w.area).restringida && el('button.btn', {onclick: async e => { const b = e.currentTarget; b.disabled = true; m.textContent = ''; try { await pedirAcceso({accion: 'crear', trabajador: w.id}); await traerTrabajadores(); quieto(); hojaAviso(w.acceso ? 'Clave restablecida' : 'Acceso creado'); } catch (e) { console.warn(e); b.disabled = false; m.textContent = sinRed(e) ? 'No hay conexión, o falta crear la función «accesos» en Supabase.' : 'No se pudo: ' + e.message; } }}, w.acceso ? 'Restablecer su clave' : 'Crear acceso con RUT'), w && !w.activo && el('button.btn.mal', {onclick: async () => { try { if (w.acceso) await pedirAcceso({accion: 'eliminar', trabajador: w.id}); await pedir('/rest/v1/trabajadores?id=eq.' + w.id, {metodo: 'DELETE'}); cerrarHoja(); await traerTrabajadores(); quieto(); avisar('Datos eliminados. Los registros ya enviados conservan el nombre.'); } catch (e) { m.textContent = porQue(e); } }}, 'Eliminar sus datos'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function leerCsv(t) { const s = [';', '\t', ','].map(c => [c, (t.split('\n')[0].match(new RegExp(c === '\t' ? '\t' : '\\' + c, 'g')) || []).length]).sort((a, b) => b[1] - a[1])[0][0], out = [[]]; let c = '', q1 = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q1) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q1 = false; } else c += x; } else if (x === '"') q1 = true; else if (x === s) { out.at(-1).push(c); c = ''; } else if (x === '\n') { out.at(-1).push(c.replace(/\r$/, '')); c = ''; out.push([]); } else c += x; } out.at(-1).push(c); return out; }
function hojaImportar() {
  if (sin18()) return abrirHoja(el('h2', {}, 'Falta un paso'), el('p', {}, 'Para cargar trabajadores por departamento, primero ejecuta supabase_v1.8.sql en Supabase y vuelve a abrir la app con internet.'), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido')));
  const i = el('input', {type: 'file', accept: '.xlsx,.csv,.txt', hidden: true, onchange: () => i.files[0] && importarTrab(i.files[0])});
  abrirHoja(el('h2', {}, 'Cargar desde Excel'), el('p', {}, 'La primera fila debe tener los títulos: Nombre, RUT, Área y Departamento. También puede llevar Apellidos y Cargo.'), el('p.sec', {}, 'Si un RUT ya está en la lista, se actualizan sus datos. No se elimina a nadie.'), i, el('div.pila', {}, el('button.btn.pri', {onclick: () => i.click()}, 'Elegir archivo'), el('button.btn', {onclick: () => bajarXlsx([{nombre: 'Trabajadores', cols: [['Nombre', 36], ['RUT', 16], ['Área', 24], ['Departamento', 24], ['Cargo', 28]], filas: []}, {nombre: 'Listas', cols: [['Área', 28], ['Departamento', 28]], filas: areas.filter(a => a.id !== 'comunes').map(a => [cima(a).nombre, esDepto(a) ? a.nombre : ''])}], 'Planilla de trabajadores')}, 'Descargar planilla vacía'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function importarTrab(f) {
  let m; try { if (/\.xlsx$/i.test(f.name)) { const h = (await leerXlsx(f))[0]; m = Array.from({length: h.filas}, (_, r) => Array.from({length: h.cols}, (_, c) => String(h.celdas.get(r + ',' + c)?.v ?? ''))); } else m = leerCsv((await leerTexto(f)).replace(/^\ufeff/, '')); } catch (e) { console.warn(e); return avisar('No se pudo leer ese archivo. Guárdalo como .xlsx o .csv.'); }
  const T = {nombre: /^(nombres?|nombre completo|trabajador)$/, ap: /^(apellidos?|apellido paterno)$/, ap2: /^apellido materno$/, rut: /^(rut|run|r u t|rut trabajador)$/, dv: /^(dv|digito verificador)$/, area: /^area$/, dep: /^(departamento|depto|dpto|seccion|unidad)$/, cargo: /^(cargo|funcion|puesto)$/}, ls = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const h = m.slice(0, 15).findIndex(r => r.some(c => T.nombre.test(ls(c)))); if (h < 0) { return abrirHoja(el('h2', {}, 'No encontré los títulos'), el('p', {}, 'Revisa que haya una fila con Nombre, RUT y Área, y que sea la primera hoja del archivo.'), el('div.pila', {}, el('button.btn.pri', {onclick: hojaImportar}, 'Volver'))); }
  const k = {}; m[h].forEach((c, i) => { for (const t in T) if (k[t] === undefined && T[t].test(ls(c))) k[t] = i; }); const g = (r, t) => k[t] === undefined ? '' : (r[k[t]] || '').trim(), actuales = new Map(trabajadores().filter(t => t.rut).map(t => [t.rut, t])), porNom = new Map(trabajadores().map(t => [norm(t.nombre), t])), visto = new Set(), mal = [], filas = [];
  const busca = (n, l) => l.find(x => ls(x.nombre) === ls(n)), ubica = (ar, de) => { // el departamento manda; si se llama igual que el área, la persona queda en el área
    const p = ar && busca(ar, altas()); if (de && ls(de) !== ls(ar)) return ar ? p && busca(de, hijos(p.id)) : busca(de, areas); return p || (ar && busca(ar, areas)) || (!esJef() && ls(ar) === 'jefatura' ? {id: 'jefatura'} : undefined); }; // administración sin permiso de jefatura no ve esa área, pero sí puede asignarla
  m.slice(h + 1).forEach((r, i) => { const nom = [g(r, 'nombre'), g(r, 'ap'), g(r, 'ap2')].filter(Boolean).join(' ').replace(/\s+/g, ' '), crudo = g(r, 'rut') + (k.dv !== undefined ? g(r, 'dv') : ''); if (!nom && !crudo) return; const n = h + i + 2; if (nom.length < 3) return mal.push(`Fila ${n}: falta el nombre`); const rut = rutValido(crudo); if (rut === null) return mal.push(`Fila ${n}, ${nom}: RUT no válido`); if (rut && visto.has(rut)) return mal.push(`Fila ${n}, ${nom}: RUT repetido en el archivo`); visto.add(rut); const ar = g(r, 'area'), de = g(r, 'dep'), a = ubica(ar, de), y = rut ? actuales.get(rut) : porNom.get(norm(nom)); filas.push({nom, rut, ar: ar + '\n' + de, area: a?.id, cargo: g(r, 'cargo'), y}); });
  const dudas = [...new Set(filas.filter(x => !x.area).map(x => x.ar))], lee = d => { const [ar, de] = d.split('\n'); return {ar, de, p: ar && busca(ar, altas())}; }, puedeCrear = d => puedeEditar() && lee(d).ar && !(busca(lee(d).ar, altas())?.id === 'comunes'), el1 = new Map(dudas.map(d => [d, el('select', {}, opArea('')[0], puedeCrear(d) && el('option', {value: '+'}, lee(d).de && ls(lee(d).de) !== ls(lee(d).ar) ? `Crear ${lee(d).de} en ${lee(d).ar}` : `Crear el área ${lee(d).ar}`), opArbol('', undefined, true))])), nuevos = filas.filter(x => !x.y).length, er = el('p.mal', {role: 'alert'});
  const b = el('button.btn.pri', {disabled: !filas.length, onclick: async () => {
    for (const x of filas) x.destino = x.area || el1.get(x.ar)?.value; if (filas.some(x => !x.destino)) { er.textContent = 'Elige el área que falta.'; return; }
    trabajando('Cargando trabajadores'); const crear = async (nombre, padre) => { const x = {id: 'a' + uid(), nombre, color: COLORES[6], orden: areas.length, clave: null, restringida: !!area(padre)?.restringida, padre}; await pedir('/rest/v1/areas', {metodo: 'POST', json: {id: x.id, nombre, color: x.color, orden: x.orden, restringida: x.restringida, padre: padre || null}}); x.srv = true; areas.push(x); ordenarAreas(); await escribir([['areas', x]]); return x.id; };
    try { for (const [d, s1] of el1) if (s1.value === '+') { const {ar, de} = lee(d); let p = busca(ar, altas())?.id || await crear(ar, ''); if (de && ls(de) !== ls(ar)) p = busca(de, hijos(p))?.id || await crear(de, p); for (const x of filas) if (x.ar === d) x.destino = p; } } catch (e) { console.warn(e); listo('No se pudo crear el área o departamento'); return; }
    let n = 0; const no = []; try { for (const x of filas) try { await subirTrab({id: x.y?.id || uid(), nombre: x.nom, rut: x.rut || x.y?.rut || null, area: x.destino, cargo: x.cargo || x.y?.cargo || '', activo: x.y?.activo ?? true}); n++; } catch (e) { if (sinRed(e) || faltaTabla(e)) throw e; no.push(`${x.nom}: ${sinArea(e) ? 'su área ya no existe en la nube' : /rut_key|duplicate/i.test(e.message) ? 'el RUT ya existe' : e.message}`); } } catch (e) { no.push(porQue(e)); }
    await traerTrabajadores().catch(() => {}); listo(`${n} trabajador${n === 1 ? '' : 'es'} guardado${n === 1 ? '' : 's'}`); if (no.length) abrirHoja(el('h2', {}, 'Algunos no se guardaron'), no.slice(0, 30).map(t => el('p', {}, t)), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido'))); }}, `Cargar ${filas.length}`);
  abrirHoja(el('h2', {}, 'Revisa antes de cargar'), el('p', {}, `${nuevos} nuevo${nuevos === 1 ? '' : 's'} y ${filas.length - nuevos} que se actualiza${filas.length - nuevos === 1 ? '' : 'n'}.`), el('ul.res', {}, [...new Set([...areas.map(a => a.id), 'jefatura'])].map(a => [a, filas.filter(x => x.area === a).length]).filter(x => x[1]).map(([a, n]) => el('li', {}, `${nombreLargo(a)}: ${n}`))), dudas.map(d => el('label.c', {}, d.trim() ? `«${d.split('\n').filter(Boolean).join(' / ')}» no está en la app. ¿Dónde va?` : 'Filas sin área: ¿dónde van?', el1.get(d))), mal.length > 0 && [el('h3', {}, `No se cargarán (${mal.length})`), el('ul.res', {}, mal.slice(0, 40).map(t => el('li', {}, t)))], filas.some(x => !x.rut) && el('p.sec', {}, `${filas.filter(x => !x.rut).length} sin RUT: se cargan igual.`), filas.some(x => x.y && !x.y.activo) && el('p.sec', {}, `${filas.filter(x => x.y && !x.y.activo).length} dados de baja: siguen de baja hasta que los reactives.`), er, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}

/* ---------- charlas y capacitaciones ---------- */
// Se guardan en el teléfono, con la foto de la hoja firmada, y se envían al tener internet.
const nube36 = async (r, o) => { try { return await pedir(r, o); } catch (e) { if (faltaTabla(e)) throw new ErrApi('Falta ejecutar supabase_v3.6.sql en Supabase.'); throw e; } };
const TIPOS_CH = ['Charla de inicio de turno', 'Charla de seguridad', 'Capacitación', 'Inducción', 'Difusión de documento', 'Reunión', 'Otra'];
const misCharlas = async () => (await todos('salidas')).filter(s => s.charla && s.por === ses?.id);
let charlas = await misCharlas(), charlasNube = [], anioCh = hoy().slice(0, 4), enviandoCh = null;
const enHoras = m => m < 60 ? `${m} min` : `${(m / 60).toLocaleString('es-CL', {maximumFractionDigits: 1})} h`;
const datosCh = s => [s.tipo, s.minutos && enHoras(s.minutos), s.relator && 'dictó ' + s.relator].filter(Boolean).join(', ');
const cuantosCh = s => personasDe(s.personas).length;
const enviarCharlas = () => enviandoCh ??= (async () => {
  let n = 0; if (!CON || !ses?.perfil?.activo) return n;
  for (const s of charlas.filter(s => s.enviar && s.por === ses.id)) {
    const d = s.docs[0], r = `${ses.id}/${s.id}.pdf`; delete s.error;
    try {
      if (d.pags.length && !s.subida) { const b = await pdfDe(s, d); try { await nube36('/storage/v1/object/charlas/' + enSerie(r), {metodo: 'POST', cuerpo: b, cab: {'Content-Type': 'application/pdf'}}); } catch (e) { if (!(e.estado === 409 || /exists|duplicate/i.test(e.message))) throw e; } s.subida = b.size; await guardarSalida(s); }
      await nube36('/rest/v1/charlas', {metodo: 'POST', cab: {Prefer: 'resolution=ignore-duplicates,return=minimal'}, json: {id: s.id, tipo: s.tipo, tema: s.tema, fecha: s.fecha, minutos: s.minutos || null, relator: s.relator, gente: s.gente.map(g => g.id), personas: s.personas, paginas: d.pags.length, tam: s.subida || 0, archivo: s.subida ? r : null, por: ses.id}});
    } catch (e) { if (sinRed(e) || ses.muerta) throw e; console.warn(e); s.enviar = false; s.error = /row-level|policy/i.test(e.message) ? 'Tu cuenta no tiene permiso para registrar charlas.' : e.message; await guardarSalida(s); continue; }
    charlas = charlas.filter(x => x !== s); await escribir([['salidas', null, s.id], ...d.pags.map(p => ['fotos', null, p.id])]); n++;
  }
  return n;
})().finally(() => { enviandoCh = null; });
const verPdfNube = async (bucket, r, t) => { avisar('Descargando…', null, null, 0); try { const b = await pedir(`/storage/v1/object/authenticated/${bucket}/${enSerie(r)}`, {blob: true}); aviso.hidden = true; abrirSuelto(new Blob([b], {type: 'application/pdf'}), t); } catch (e) { console.warn(e); avisar(sinRed(e) ? 'Necesitas internet para verlo.' : 'No se pudo descargar'); } };
async function vCharlas() {
  if (!CON || !supervisa()) return ir('', true); const c = el('div', {}, el('p.sec', {}, 'Cargando…')), y1 = +hoy().slice(0, 4), a = el('select', {onchange: () => { anioCh = a.value; quieto(); }}, Array.from({length: 4}, (_, i) => String(y1 - i)).map(y => el('option', {value: y, selected: y === anioCh}, y)));
  const fila = s => el('li', {}, el('a.t', {href: '#charla/' + s.id}, el('b', {}, s.tema), el('span.sec', {}, `${fecha(s.fecha)}. ${datosCh(s)}`), el('span.sec', {}, personas(cuantosCh(s))), s.error && el('span.sec.vencido', {}, 'No se envió: ' + s.error)), s.docs ? el('span.nov', {}, s.enviar ? 'Por enviar' : 'Sin enviar') : !s.archivo && el('span.sec.chico', {}, 'Sin hoja'));
  const l0 = [...charlas].sort((x, y) => y.fecha.localeCompare(x.fecha) || y.creado - x.creado);
  vista.append(el('div.banda', {}, cabecera('Charlas')), el('button.btn.pri.todo', {onclick: () => hojaCharla()}, 'Registrar charla'), ...(l0.length ? [el('h2', {}, 'En este equipo'), el('ul.contactos', {}, l0.map(fila))] : []), el('label.c', {style: {'margin-top': '18px'}}, 'Año', a), c);
  try {
    const l = (await nube36(`/rest/v1/charlas?select=*&fecha=gte.${anioCh}-01-01&fecha=lte.${anioCh}-12-31&order=fecha.desc,creado.desc&limit=1000`)).map(x => ({...x, fecha: String(x.fecha).slice(0, 10)})); charlasNube = l;
    const hh = l.reduce((t, x) => t + (x.minutos || 0) * cuantosCh(x), 0), meses = [...new Set(l.map(x => x.fecha.slice(0, 7)))], mes = m => { const t = new Date(m + '-15T12:00:00').toLocaleDateString('es-CL', {month: 'long'}); return t[0].toUpperCase() + t.slice(1); };
    c.replaceChildren(...(l.length ? [el('div.medidor', {}, el('div', {}, el('span.sec', {}, 'Charlas'), el('b', {}, String(l.length))), el('div', {}, el('span.sec', {}, 'Asistencias'), el('b', {}, String(l.reduce((t, x) => t + cuantosCh(x), 0)))), hh > 0 && el('div', {}, el('span.sec', {}, 'Horas por persona sumadas'), el('b', {}, enHoras(hh)))), ...meses.flatMap(m => [el('h2', {}, mes(m)), el('ul.contactos', {}, l.filter(x => x.fecha.startsWith(m)).map(fila))]),
      el('button.btn.todo', {style: {'margin-top': '20px'}, onclick: () => bajarXlsx(hojasCharlas(l), 'Charlas ' + anioCh)}, 'Descargar en Excel')] : [el('p.sec', {}, veTodos() ? 'No hay charlas registradas este año.' : 'No has registrado charlas este año. Aquí aparecen solo las tuyas; jefatura ve todas.')]));
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, porQue(e))); }
}
const hojasCharlas = (l, ruta1) => { const t = new Map(trabajadores().map(w => [w.id, w])), nombres = x => { const g = x.gente.map(i => t.get(i)).filter(Boolean), s = new Set(g.map(w => norm(w.nombre.replace(/[,;]/g, '')))); return [...g.map(w => [w.nombre, w]), ...personasDe(x.personas).filter(n => !s.has(norm(n))).map(n => [n, null])]; }; return [
  {nombre: 'Charlas', cols: [['Fecha', 13], ['Tipo', 26], ['Tema', 48], ['Minutos', 10], ['Dictó', 28], ['Asistentes', 11], ['Registró', 26], ['Hoja firmada', 13]], filas: l.map(x => [{f: x.fecha}, x.tipo, x.tema, x.minutos || '', x.relator, cuantosCh(x), x.nombre, x.archivo ? ruta1 ? ruta1(x) : 'Sí' : 'No'])},
  {nombre: 'Asistencia', cols: [['Fecha', 13], ['Tema', 48], ['Tipo', 26], ['Persona', 34], ['Área', 26], ['Cargo', 24], ['Minutos', 10]], filas: l.flatMap(x => nombres(x).map(([n, w]) => [{f: x.fecha}, x.tema, x.tipo, n, w ? nombreLargo(w.area) || w.area : '', w?.cargo || '', x.minutos || '']))}]; };
function hojaCharla(s) {
  const v = s || {fecha: hoy(), tipo: TIPOS_CH[0], tema: '', minutos: '', relator: miNombre()}, m = el('p.mal', {role: 'alert'}), t = el('select', {}, TIPOS_CH.map(x => el('option', {value: x, selected: x === v.tipo}, x))), te = el('input', {type: 'text', value: v.tema, maxlength: 160, autocomplete: 'off', placeholder: 'Uso de arnés, riesgo de caída de roca…'}), f = el('input', {type: 'date', value: v.fecha, max: hoy()}), mi = el('input', {type: 'number', inputmode: 'numeric', min: 1, max: 5000, value: v.minutos || '', placeholder: '10'}), re = el('input', {type: 'text', value: v.relator, maxlength: 120, autocomplete: 'off'}), eq = elegirGente(s || {}, miArea, hoy, {titulo: 'Asistentes', charla: true});
  abrirHoja(el('h2', {}, s ? 'Editar charla' : 'Registrar charla'), el('label.c', {}, 'Tema', te), el('label.c', {}, 'Tipo', t), el('div.dos', {}, el('label.c', {}, 'Fecha', f), el('label.c', {}, 'Duración en minutos', mi)), el('label.c', {}, 'Quién la dictó', re), eq.nodo, m, el('div.pila', {}, el('button.btn.pri', {onclick: async () => {
    const g = eq.valor(), n = Math.round(+mi.value) || 0; m.textContent = te.value.trim().length < 3 ? 'Escribe el tema.' : !f.value || f.value > hoy() ? 'Revisa la fecha.' : mi.value && (n < 1 || n > 5000) ? 'Revisa la duración.' : !g.personas ? 'Marca quiénes asistieron.' : ''; if (m.textContent) return;
    const x = s || {id: uid(), charla: true, por: ses.id, creado: Date.now(), docs: [{id: uid(), formato: 'Hoja de asistencia', obligatorio: true, pags: []}]}; Object.assign(x, {tema: te.value.trim(), tipo: t.value, fecha: f.value, minutos: n, relator: re.value.trim(), ...g}); delete x.error;
    if (!s) charlas.push(x); await guardarSalida(x); navigator.storage?.persist?.(); cerrarHoja(); if (s) quieto(); else ir('charla/' + x.id); }}, s ? 'Guardar' : 'Continuar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function vCharla(id) {
  if (!CON || !supervisa()) return ir('', true); const s = charlas.find(x => x.id === id);
  const lista = x => [el('h2', {}, `Asistentes (${cuantosCh(x)})`), el('ul.res', {}, personasDe(x.personas).map(n => el('li', {}, n)))];
  if (s) {
    const d = s.docs[0], fijo = s.enviar || s.subida, manda = async () => { s.enviar = true; delete s.error; await guardarSalida(s); cerrarHoja(); quieto(); if (!navigator.onLine) return avisar('Guardada. Se enviará al tener internet.'); avisar('Enviando…', null, null, 0);
      try { await enviarCharlas(); if (s.enviar) await enviarCharlas(); if (charlas.includes(s)) { quieto(); avisar(s.error || 'No se pudo enviar.'); } else { ir('charlas', true); avisar('Charla registrada'); } } catch (e) { console.warn(e); quieto(); avisar('No se pudo enviar. Queda pendiente y se reintenta sola.', null, null, 6000); } };
    const quita = async () => { charlas = charlas.filter(x => x !== s); await escribir([['salidas', null, s.id], ...d.pags.map(p => ['fotos', null, p.id])]); cerrarHoja(); volver(); avisar('Charla eliminada de este equipo'); };
    return vista.append(el('div.banda', {}, cabecera(s.tema), el('p', {}, `${fecha(s.fecha)}. ${datosCh(s)}`)), s.error && el('p.mal', {role: 'alert'}, 'No se envió: ' + s.error),
      el('ul.papeles', {}, el('li' + (d.pags.length ? '.ok' : ''), {}, el('button', {disabled: !!fijo && !d.pags.length, onclick: () => fijo ? pdfDe(s, d).then(b => abrirSuelto(b, tituloDe(s, d))) : d.pags.length ? hojaPapel(s, d) : fotografiar(s, d)}, d.pags[0]?.mini ? el('img', {src: d.pags[0].mini, alt: ''}) : el('span.hueco', {}, ico('camara')), el('span', {}, el('b', {}, 'Hoja de asistencia firmada'), el('span.sec', {}, d.pags.length ? `${d.pags.length} página${d.pags.length > 1 ? 's' : ''}` : 'Toca para fotografiarla')), ico(d.pags.length ? 'listo' : 'sigue')))),
      s.enviar ? el('p.sec', {}, 'Se enviará sola al tener internet.') : el('div.pila', {}, el('button.btn.pri.enviar', {onclick: () => d.pags.length ? manda() : abrirHoja(el('h2', {}, 'Falta la hoja firmada'), el('p', {}, 'Sin la foto queda solo la lista de asistentes, sin respaldo de sus firmas. Después de enviarla no se puede agregar.'), el('div.pila', {}, el('button.btn.pri', {onclick: () => fotografiar(s, d)}, 'Tomar foto'), el('button.btn', {onclick: manda}, 'Enviar sin la hoja'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')))}, 'Enviar'),
      !fijo && el('button.btn', {onclick: () => hojaCharla(s)}, 'Editar datos'), el('button.btn.mal', {onclick: () => abrirHoja(el('h2', {}, 'Eliminar charla'), el('p', {}, 'Todavía no se ha enviado: se perderá junto con su foto.'), el('div.pila', {}, el('button.btn.mal', {onclick: quita}, 'Eliminar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')))}, 'Eliminar')), ...lista(s));
  }
  let x = charlasNube.find(x => x.id === id); const c = el('div', {}, el('p.sec', {}, 'Cargando…')), t = cabecera(x?.tema || 'Charla'); vista.append(el('div.banda', {}, t), c);
  try {
    x ||= (await nube36('/rest/v1/charlas?select=*&id=eq.' + encodeURIComponent(id))).map(x => ({...x, fecha: String(x.fecha).slice(0, 10)}))[0]; if (!x) return c.replaceChildren(el('p', {}, 'Esta charla ya no está, o no tienes permiso para verla.')); t.querySelector('h1').textContent = x.tema;
    const borra = async () => { try { if (x.archivo) await pedir('/storage/v1/object/charlas', {metodo: 'DELETE', json: {prefixes: [x.archivo]}}); await nube36('/rest/v1/charlas?id=eq.' + x.id, {metodo: 'DELETE'}); charlasNube = charlasNube.filter(y => y !== x); cerrarHoja(); ir('charlas', true); avisar('Charla eliminada'); } catch (e) { console.warn(e); avisar(porQue(e)); } };
    c.replaceChildren(...[el('p', {}, `${fecha(x.fecha)}. ${datosCh(x)}`), el('p.sec', {}, `La registró ${x.nombre}`), x.archivo ? el('button.btn.pri.todo', {onclick: () => verPdfNube('charlas', x.archivo, `Asistencia ${x.tema} ${fecha(x.fecha)}`)}, 'Ver hoja firmada') : el('p.sec', {}, 'Se envió sin la hoja firmada.'), ...lista(x), esAdmin() && el('button.btn.mal.todo', {style: {'margin-top': '18px'}, onclick: () => abrirHoja(el('h2', {}, 'Eliminar charla'), el('p', {}, 'Se borra para todos, con su hoja firmada, y deja de contar en las fichas. Queda anotado en la bitácora.'), el('div.pila', {}, el('button.btn.mal', {onclick: borra}, 'Eliminar para siempre'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')))}, 'Eliminar charla')].filter(Boolean));
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, porQue(e))); }
}

/* ---------- ficha de un trabajador ---------- */
const suyasV = w => (aj.vig || []).filter(v => v.clase === 'persona' && v.trabajador === w.id).sort((a, b) => (a.vence || '9').localeCompare(b.vence || '9'));
function docsPropios(r, w) { // de lo «uno por persona», solo lo suyo
  const n = norm(w.nombre.replace(/[,;]/g, '')), otros = personasDe(r.personas).map(norm).filter(x => x !== n); return !otros.some(o => norm(r.formato).endsWith(' - ' + o));
}
async function vFicha(id) {
  if (!CON || !veTodos()) return ir('', true); const w = trabajadores().find(t => t.id === id); if (!w) return ir('trabajadores', true);
  const vs = suyasV(w), corta = (l, fila, n = 5, clase = 'res') => { const u = el('ul.' + clase, {}, l.slice(0, n).map(fila)); return [u, l.length > n && el('button.btn.todo.vermas', {onclick: e => { u.append(...l.slice(n).map(fila)); e.currentTarget.remove(); }}, `Ver los ${l.length}`)]; }, c = el('div', {}, el('p.sec', {}, 'Cargando lo demás…'));
  vista.append(el('div.banda', {}, cabecera(w.nombre), el('p', {}, [w.cargo, nombreLargo(w.area) || w.area].filter(Boolean).join(', '), el('span', {style: {display: 'block'}}, [rutBonito(w.rut) || 'Sin RUT', w.activo ? ESTADO[w.acceso] : 'Dado de baja'].filter(Boolean).join('. ')))), ...(esAdmin() ? [el('button.btn.todo', {onclick: () => hojaTrabajador(w)}, 'Editar sus datos')] : []),
    el('h2', {}, 'Vencimientos'), ...(vs.length ? corta(vs, v => el('li', {}, el(esAdmin() ? 'button.t' : 'div.t', {onclick: esAdmin() ? () => hojaVigencia(v) : null}, el('b', {}, v.tipo), el('span.sec', {}, [v.detalle, v.vence ? (v.vence < hoy() ? 'venció el ' : 'vence el ') + fecha(v.vence) : 'sin vencimiento'].filter(Boolean).join(', '))), luz(estadoDe(v.vence))), 8, 'contactos') : [el('p.sec', {}, 'No tiene vencimientos registrados.')]).filter(Boolean), c);
  try {
    const x = await nube36('/rest/v1/rpc/ficha_trabajador', {metodo: 'POST', json: {p_id: id}}), faltan1 = x.lecturas.filter(l => !l.leido), si = x.lecturas.filter(l => l.leido), dia = f => String(f).slice(0, 10), anio = hoy().slice(0, 4), deAnio = x.charlas.filter(h => dia(h.fecha).startsWith(anio)), min = deAnio.reduce((t, h) => t + (h.minutos || 0), 0);
    const sal = new Map(); for (const r of x.registros.filter(r => docsPropios(r, w))) { if (!sal.has(r.salida)) sal.set(r.salida, []); sal.get(r.salida).push(r); } const ls = [...sal.values()], hm = t => new Date(t).toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit', hour12: false});
    c.replaceChildren(...[
      el('h2', {}, 'Lecturas'), ...(!x.cuenta ? [el('p.sec', {}, 'No tiene acceso a la app, así que no puede confirmar lecturas.')] : x.lecturas.length ? [el('div.avance', {}, el('b', {}, `${si.length} de ${x.lecturas.length}`), ' confirmadas', el('progress', {max: x.lecturas.length, value: si.length})), x.sinEntrar && el('p.sec', {}, 'Todavía no entra a la app por primera vez.'), ...(faltan1.length ? [el('h3', {}, 'Le faltan'), ...corta(faltan1, l => el('li', {}, l.titulo, l.version && el('span.sec', {}, ` Rev. ${l.version}`), el('span.sec', {style: {display: 'block'}}, hace(l.desde))))] : [])] : [el('p.sec', {}, 'Ningún documento le pide confirmar lectura.')]),
      el('h2', {}, 'Charlas y capacitaciones'), ...(x.charlas.length ? [el('p.sec', {}, `${deAnio.length} este año${min ? `, ${enHoras(min)} en total` : ''}.`), ...corta(x.charlas, h => el('li', {}, el('a', {href: '#charla/' + h.id}, h.tema), el('span.sec', {style: {display: 'block'}}, [fecha(dia(h.fecha)), h.tipo, h.minutos && enHoras(h.minutos)].filter(Boolean).join(', '))))] : [el('p.sec', {}, 'No figura en ninguna charla.')]),
      el('h2', {}, 'Salidas a terreno'), el('p.sec', {}, ls.length ? `${ls.length} en los últimos 90 días.` : 'Sin registros en los últimos 90 días.'), ...(ls.length ? corta(ls, g => el('li', {}, el('b', {}, g[0].lugar || nombreLargo(g[0].area) || 'Terreno'), el('span.sec', {style: {display: 'block'}}, `${fecha(dia(g[0].fecha))}, turno ${g[0].turno}`), el('div.fila', {}, g.map(r => el('button.chip', {onclick: () => verPdfNube('registros', r.archivo, `${r.formato} ${fecha(dia(r.fecha))}`)}, r.formato))))) : []),
      el('h2', {}, 'Entradas a mina'), el('p.sec', {}, x.mina.length ? `${x.mina.length} en los últimos 90 días.` : 'Sin entradas en los últimos 90 días.'), ...(x.mina.length ? corta(x.mina, e => el('li', {}, el('b', {}, laMina(e.mina).nombre), el('span.sec', {style: {display: 'block'}}, `${fecha(diaDe(e.entro))}, entró ${hm(e.entro)}${e.salio ? `, salió ${diaDe(e.salio) !== diaDe(e.entro) ? 'el ' + fecha(diaDe(e.salio)) + ' ' : ''}${hm(e.salio)}` : ', sin salida marcada'}`))) : []),
      el('button.btn.todo', {style: {'margin-top': '24px'}, onclick: () => bajarXlsx([{nombre: 'Vencimientos', cols: COLS_V.slice(1), filas: vs.map(v => celV(v).slice(1))}, {nombre: 'Lecturas', cols: [['Documento', 48], ['Revisión', 10], ['Estado', 14], ['Fecha', 13]], filas: x.lecturas.map(l => [l.titulo, l.version, l.leido ? 'Confirmada' : 'Pendiente', {f: l.leido ? diaDe(l.leido) : ''}])}, {nombre: 'Charlas', cols: [['Fecha', 13], ['Tema', 48], ['Tipo', 26], ['Minutos', 10]], filas: x.charlas.map(h => [{f: dia(h.fecha)}, h.tema, h.tipo, h.minutos || ''])}, {nombre: 'Terreno', cols: [['Fecha', 13], ['Turno', 10], ['Labor', 26], ['Documento', 40]], filas: ls.flat().map(r => [{f: dia(r.fecha)}, r.turno, r.lugar, r.formato])}, {nombre: 'Mina', cols: [['Mina', 24], ['Entró', 18], ['Salió', 18]], filas: x.mina.map(e => [laMina(e.mina).nombre, momento(e.entro), e.salio ? momento(e.salio) : ''])}], `Ficha ${w.nombre} ${hoy()}`)}, 'Descargar ficha en Excel')
    ].flat().filter(Boolean));
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, porQue(e))); }
}
const diasPend = t => Math.max(0, Math.floor((Date.now() - new Date(t)) / 864e5)), hace = t => { const n = diasPend(t); return n ? `pendiente hace ${n} día${n > 1 ? 's' : ''}` : 'pendiente desde hoy'; };

/* ---------- cuadro de lecturas ---------- */
const ATRASO = 7; let filtroL = 'atrasados', areaL = '';
async function vCuadro() {
  if (!CON || !supervisa()) return ir('', true); const c = el('div', {}, el('p.sec', {}, 'Cargando…')); vista.append(el('div.banda', {}, cabecera('Cuadro de lecturas')), c);
  try {
    const x = await nube36('/rest/v1/rpc/lecturas_cuadro', {metodo: 'POST', json: {}}), doc = new Map(x.docs.map(d => [d.id, d])), raiz = a => cima(area(a))?.id || '-', nomA = a => area(a)?.nombre || 'Sin área', P = x.personas.map(p => ({...p, raiz: raiz(p.area), dias: p.faltan.length ? diasPend(p.faltan[0].desde) : 0})), tarde = p => p.faltan.length && p.dias >= ATRASO, tot = P.reduce((t, p) => t + p.total, 0), lei = P.reduce((t, p) => t + p.leidos, 0);
    if (!tot) return c.replaceChildren(el('div.vacio', {}, el('h2', {}, 'Todavía no se piden lecturas'), el('p', {}, 'Al cargar o editar un documento, marca «Pedir “Leí y entendí”». Desde entonces aparece aquí quién lo confirmó.')));
    const as = [...new Set(P.map(p => p.raiz))].map(a => { const l = P.filter(p => p.raiz === a), t = l.reduce((s, p) => s + p.total, 0), k = l.reduce((s, p) => s + p.leidos, 0); return {a, t, k, p: Math.floor(100 * k / t)}; }).sort((a, b) => a.p - b.p); if (areaL && !as.some(a => a.a === areaL)) areaL = '';
    const caja = el('div', {}), dc = i => { const d = doc.get(i); return d ? d.titulo + (d.version ? ' Rev. ' + d.version : '') : 'Documento'; };
    const pinta = () => { const mia = P.filter(p => !areaL || p.raiz === areaL), n = {atrasados: mia.filter(tarde), pendientes: mia.filter(p => p.faltan.length), aldia: mia.filter(p => !p.faltan.length)}, l = [...n[filtroL]].sort((a, b) => b.dias - a.dias || b.faltan.length - a.faltan.length || a.nombre.localeCompare(b.nombre, 'es')), s = x.sinCuenta.filter(w => !areaL || raiz(w.area) === areaL);
      const ch = (k, t) => el('button.chip', {'aria-pressed': String(filtroL === k), onclick: () => { filtroL = k; pinta(); }}, `${t} ${n[k].length}`), sel = el('select', {onchange: () => { areaL = sel.value; pinta(); }}, el('option', {value: ''}, 'Todas las áreas'), as.map(a => el('option', {value: a.a, selected: a.a === areaL}, nomA(a.a))));
      caja.replaceChildren(...[el('h2', {}, 'Personas'), as.length > 1 && el('label.c', {}, 'Área', sel), el('div.fila', {style: {margin: '12px 0'}}, ch('atrasados', 'Atrasados'), ch('pendientes', 'Con pendientes'), ch('aldia', 'Al día')), filtroL === 'atrasados' && el('p.sec.chico', {}, `Atrasado: tiene algo sin confirmar hace ${ATRASO} días o más.`),
        l.length ? el('ul.lects', {}, l.map(p => el('li', {}, !p.faltan.length ? el('div.uno', {}, el('b', {}, p.nombre), el('span.sec', {}, `${nomA(p.area)}. ${p.total} de ${p.total}`)) : el('details', {}, el('summary', {}, el('span', {}, el('b', {}, p.nombre), el('span.sec', {}, nomA(p.area) + (p.sinEntrar ? '. Todavía no entra a la app' : '')), el('span.sec' + (tarde(p) ? '.vencido' : ''), {}, `Le falta${p.faltan.length > 1 ? 'n' : ''} ${p.faltan.length} de ${p.total}, desde ${p.dias ? `hace ${p.dias} día${p.dias > 1 ? 's' : ''}` : 'hoy'}`))), el('ul.res', {}, p.faltan.map(q => el('li', {}, dc(q.doc), el('span.sec', {}, ` ${hace(q.desde)}`)))))))) : el('p', {}, filtroL === 'atrasados' ? 'Nadie está atrasado.' : filtroL === 'pendientes' ? 'Todos están al día.' : 'Nadie está al día todavía.'),
        l.length > 0 && filtroL !== 'aldia' && el('button.btn.todo', {onclick: () => navigator.clipboard.writeText(`Lecturas pendientes en Control Documental WF:\n${l.map(p => `- ${p.nombre}: ${p.faltan.length}`).join('\n')}\nEntra a la app y revisa «Por leer».`).then(() => avisar('Copiado: pégalo en WhatsApp'), () => avisar('No se pudo copiar'))}, 'Copiar esta lista'),
        s.length > 0 && el('details.salieron', {}, el('summary', {}, `Sin acceso a la app (${s.length})`), el('p.sec', {}, 'No pueden confirmar lecturas y no cuentan en los porcentajes.'), el('ul.res', {}, s.map(w => el('li', {}, w.nombre, el('span.sec', {}, ' ' + nomA(w.area))))))].flat().filter(Boolean)); };
    pinta(); const dia1 = P.filter(p => !p.faltan.length).length;
    c.replaceChildren(el('div.cumple', {}, anillo(dia1, P.length), el('div', {}, el('b', {}, `${Math.floor(100 * lei / tot)}% de las lecturas confirmadas`), el('p.sec.chico', {}, `${dia1} de ${personas(P.length)} al día`), el('div.barras.pct', {}, as.map(a => el('div', {}, el('span', {}, nomA(a.a)), el('span.riel', {}, el('i', {style: {width: a.p + '%'}})), el('span', {}, a.p + '%')))))), caja,
      el('h2', {}, 'Documentos'), el('p.sec', {}, 'Primero los que menos gente ha confirmado.'), el('ul.contactos', {}, x.docs.map(d => el('li', {}, el(puedeEditar() && docs.some(y => y.id === d.id) ? 'a.t' : 'div.t', puedeEditar() && docs.some(y => y.id === d.id) ? {href: '#lecturas/' + d.id} : {}, el('b', {}, d.titulo), el('span.sec', {}, [d.version && 'Rev. ' + d.version, nomA(d.area)].filter(Boolean).join(', '))), el('span', {}, `${d.leidos} de ${d.total}`)))),
      el('button.btn.todo', {style: {'margin-top': '20px'}, onclick: () => bajarXlsx([{nombre: 'Áreas', cols: [['Área', 30], ['Lecturas', 11], ['Confirmadas', 13], ['Avance', 10]], filas: as.map(a => [nomA(a.a), a.t, a.k, {p: a.k / a.t}])}, {nombre: 'Personas', cols: [['Persona', 34], ['Área', 30], ['Lecturas', 11], ['Confirmadas', 13], ['Avance', 10], ['Días de atraso', 15]], filas: P.map(p => [p.nombre, nombreLargo(p.area) || '', p.total, p.leidos, {p: p.leidos / p.total}, p.faltan.length ? p.dias : ''])}, {nombre: 'Pendientes', cols: [['Persona', 34], ['Área', 30], ['Documento', 50], ['Pendiente desde', 16]], filas: P.flatMap(p => p.faltan.map(q => [p.nombre, nombreLargo(p.area) || '', dc(q.doc), {f: diaDe(q.desde)}]))}, {nombre: 'Documentos', cols: [['Documento', 50], ['Revisión', 10], ['Área', 30], ['Personas', 10], ['Confirmaron', 13], ['Avance', 10]], filas: x.docs.map(d => [d.titulo, d.version, nombreLargo(d.area) || '', d.total, d.leidos, {p: d.leidos / d.total}])}, {nombre: 'Sin acceso', cols: [['Trabajador', 34], ['Área', 30]], filas: x.sinCuenta.map(w => [w.nombre, nombreLargo(w.area) || ''])}], 'Lecturas ' + hoy())}, 'Descargar en Excel'));
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, porQue(e))); }
}

/* ---------- vencimientos de personas desde Excel ---------- */
const BASE_V = ['Licencia municipal', 'Licencia interna', 'Inducción', 'Examen ocupacional', 'Contrato'], limpio = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
const vigente1 = l => l.find(v => !v.vence) || [...l].sort((a, b) => b.vence.localeCompare(a.vence))[0]; // si hay dos del mismo tipo, cuenta la más nueva
function columnasV(l) { const o = new Map(BASE_V.map(t => [limpio(t), t])); for (const v of l) if (v.clase === 'persona' && !o.has(limpio(v.tipo))) o.set(limpio(v.tipo), v.tipo); return o; }
function fechaPl(t) { // '' vacío, 'x' sin vencimiento, 'q' quitar, null no se entiende, o la fecha
  t = norm(String(t ?? '')).trim().replace(/\s+/g, ' '); if (!t || /^(-+|n\/?a|no aplica)$/.test(t)) return ''; if (/^(indefinid[oa]|sin vencimiento|no vence|permanente)$/.test(t)) return 'x'; if (/^(quitar|borrar|eliminar)$/.test(t)) return 'q';
  let y, m, d, k; if ((k = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})( .*|t.*)?$/.exec(t))) [, y, m, d] = k; else if ((k = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})( \d{1,2}:.*)?$/.exec(t))) [, d, m, y] = k; else if ((k = /^(\d{1,2})(?:[-/. ]| de )([a-z]{3,10})\.?(?:[-/. ]| del? )(\d{4}|\d{2})$/.exec(t))) { [, d, m, y] = k; m = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'].indexOf(m.slice(0, 3)) + 1; } else if (/^\d{5}(\.\d+)?$/.test(t)) { const x = new Date(Math.floor(+t - 25569) * 864e5); y = x.getUTCFullYear(); m = x.getUTCMonth() + 1; d = x.getUTCDate(); } else return null;
  y = +y < 100 ? 2000 + +y : +y; const x = new Date(Date.UTC(y, m - 1, d)); return y >= 2000 && y <= 2100 && x.getUTCMonth() === m - 1 && x.getUTCDate() === +d ? x.toISOString().slice(0, 10) : null;
}
const vigsNube = async () => (await nube16('/rest/v1/vigencias?select=*&clase=eq.persona&order=id&limit=1000')).map(v => ({...v, vence: v.vence && String(v.vence).slice(0, 10)}));
async function bajarBaseV() {
  let l; try { l = await vigsNube(); } catch (e) { return avisar(porQue(e)); } const cols = [...columnasV(l)], ts = trabajadores().filter(t => t.activo).sort((a, b) => areas.indexOf(area(a.area)) - areas.indexOf(area(b.area)) || porNombre(a, b));
  await bajarXlsx([{nombre: 'Vencimientos', cols: [['Nombre', 34], ['RUT', 15], ['Área', 26], ['Cargo', 22], ...cols.map(([, t]) => [t, Math.max(18, t.length + 4)])], filas: ts.map(t => [t.nombre, rutBonito(t.rut), nombreLargo(t.area) || '', t.cargo || '', ...cols.map(([k]) => { const v = vigente1(l.filter(v => v.trabajador === t.id && limpio(v.tipo) === k)); return !v ? '' : v.vence ? {f: v.vence} : 'Indefinido'; })])},
    {nombre: 'Cómo llenarla', cols: [['Cómo llenar la planilla', 120]], filas: ['Cada fila es un trabajador y cada columna es algo que vence. Escribe la fecha de vencimiento, por ejemplo 15-03-2027.', 'Para agregar un curso u otro vencimiento, escribe su nombre como título de una columna nueva, por ejemplo: Curso trabajo en altura.', 'Si no vence, como un contrato indefinido, escribe: Indefinido', 'Una celda vacía no cambia nada: lo que ya estaba en la app se mantiene.', 'Para eliminar un vencimiento de la app, escribe en su celda: Quitar', 'No cambies los títulos Nombre y RUT. El RUT identifica a la persona. Área y Cargo son solo para orientarte.', 'En los exámenes va solo la fecha. No escribas resultados, diagnósticos ni restricciones.', 'Contiene datos personales: guárdala en un lugar reservado y no la compartas.'].map(t => [t])}], 'Planilla de vencimientos');
}
function hojaPlanillaV() {
  if (sin22() || !trabajadores().length) return abrirHoja(el('h2', {}, 'Falta un paso'), el('p', {}, sin22() ? 'Ejecuta supabase_v2.2.sql en Supabase y vuelve a abrir la app con internet.' : 'Primero carga la lista en Trabajadores.'), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido')));
  const i = el('input', {type: 'file', accept: '.xlsx,.csv,.txt', hidden: true, onchange: () => { const f = i.files[0]; i.value = ''; if (f) importarV(f); }});
  abrirHoja(el('h2', {}, 'Vencimientos desde Excel'), el('p', {}, 'Descarga la planilla base: trae a todos los trabajadores activos y las fechas que ya están en la app. Complétala y cárgala aquí.'), el('p.sec', {}, 'Una celda vacía no borra nada. Antes de guardar verás qué cambia.'), i, el('div.pila', {}, el('button.btn.pri', {onclick: () => i.click()}, 'Cargar planilla'), el('button.btn', {onclick: bajarBaseV}, 'Descargar planilla base'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function importarV(f) {
  const falla = (t, p) => abrirHoja(el('h2', {}, t), el('p', {}, p), el('div.pila', {}, el('button.btn.pri', {onclick: hojaPlanillaV}, 'Volver'))); let hs;
  try { hs = /\.xlsx$/i.test(f.name) ? (await leerXlsx(f)).map(h => Array.from({length: h.filas}, (_, r) => Array.from({length: h.cols}, (_, c) => String(h.celdas.get(r + ',' + c)?.v ?? '').trim()))) : [leerCsv((await leerTexto(f)).replace(/^\ufeff/, '')).map(r => r.map(c => c.trim()))]; } catch (e) { console.warn(e); return falla('No se pudo leer', 'Guárdala como libro de Excel (.xlsx) y vuelve a intentarlo.'); }
  const esN = c => /^(nombre|nombre completo|trabajador)$/.test(limpio(c)), esR = c => /^(rut|run|r u t)$/.test(limpio(c)); let m, h = -1; for (const x of hs) { h = x.slice(0, 15).findIndex(r => r.some(esN) && r.some(esR)); if (h >= 0) { m = x; break; } }
  if (!m) return falla('No es la planilla base', 'No encontré una fila con los títulos Nombre y RUT. Descarga la planilla base y copia ahí las fechas.');
  if (m[h].some(c => /^(vence|vencimiento|fecha|fecha de vencimiento|que|estado)$/.test(limpio(c)))) return falla('No es la planilla base', 'En la planilla base cada vencimiento tiene su propia columna, por ejemplo «Licencia municipal». Descárgala y copia ahí las fechas.');
  let l; try { l = await vigsNube(); } catch (e) { return falla('Sin conexión', porQue(e)); }
  const cn = m[h].findIndex(esN), cr = m[h].findIndex(esR), conoce = columnasV(l), mal = [], cols = [], vistas = new Set(); m[h].forEach((c, i) => { const k = limpio(c); if (!k || i === cn || i === cr || /^(n|nro|numero|area|departamento|depto|cargo|turno|correo|telefono|observacion(es)?|comentarios?)$/.test(k)) return; if (vistas.has(k)) return mal.push(`Columna «${c}» repetida: se usó la primera`); vistas.add(k); if (c.length > 60) return mal.push(`El título «${c.slice(0, 40)}…» es demasiado largo`); cols.push({i, k, t: conoce.get(k) || c.replace(/\s+/g, ' ')}); });
  const filas = m.slice(h + 1).map((r, i) => ({r, n: h + i + 2})).filter(x => x.r[cn] || x.r[cr]); for (const c of [...cols]) { const v = filas.map(x => fechaPl(x.r[c.i])); if (v.some(x => x)) continue; cols.splice(cols.indexOf(c), 1); if (v.includes(null)) mal.push(`Columna «${c.t}» sin fechas: no se cargó`); }
  const porRut = new Map(trabajadores().filter(t => t.rut).map(t => [t.rut, t])), porNom = new Map(); for (const t of trabajadores()) { const k = limpio(t.nombre); porNom.set(k, porNom.has(k) ? null : t); } const pal = t => limpio(t).split(' ').filter(x => x.length > 2), ya = new Set(), pone = [], quita = []; let igual = 0;
  for (const {r, n} of filas) {
    const nom = r[cn], rut = rutValido(r[cr]), q1 = `Fila ${n}${nom ? ', ' + nom : ''}`; if (rut === null) { mal.push(`${q1}: RUT no válido`); continue; }
    const w = rut ? porRut.get(rut) : porNom.get(limpio(nom)); if (!w) { mal.push(`${q1}: ${!rut && porNom.has(limpio(nom)) ? 'hay dos personas con ese nombre, agrega su RUT' : 'no está en la lista de trabajadores'}`); continue; }
    if (rut && nom && !pal(nom).some(x => pal(w.nombre).includes(x))) { mal.push(`${q1}: ese RUT es de ${w.nombre}`); continue; } if (ya.has(w.id)) { mal.push(`${q1}: está repetido en la planilla`); continue; } ya.add(w.id);
    for (const c of cols) { const v = fechaPl(r[c.i]); if (v === '') continue; if (v === null) { mal.push(`${q1}: no entiendo «${r[c.i].slice(0, 30)}» en ${c.t}`); continue; } const suyas = l.filter(x => x.trabajador === w.id && limpio(x.tipo) === c.k), y = vigente1(suyas.length ? suyas : []) || null; if (v === 'q') { suyas.forEach(x => quita.push({w, t: c.t, y: x})); continue; } const vence = v === 'x' ? null : v; if (y && (y.vence || null) === vence) { igual++; continue; } pone.push({w, t: c.t, vence, y}); }
  }
  const nuevas = pone.filter(p => !p.y), cambian = pone.filter(p => p.y), dice = v => v ? fecha(v) : 'sin vencimiento', total = pone.length + quita.length, er = el('p.mal', {role: 'alert'}), una = (n, a, b) => `${n} ${n === 1 ? a : b}`, det = (t, x, fila) => x.length > 0 && el('details.salieron', {}, el('summary', {}, t), el('ul.res', {}, x.slice(0, 300).map(fila)));
  const b = el('button.btn.pri', {disabled: !total, onclick: async () => {
    b.disabled = true; hoja.dataset.fija = 1; b.textContent = 'Guardando…'; er.textContent = '';
    try { const j = pone.map(p => ({id: p.y?.id || uid(), clase: 'persona', persona: p.y?.persona || null, trabajador: p.w.id, nombre: p.w.nombre, tipo: p.y?.tipo || p.t, detalle: p.y?.detalle || '', vence: p.vence})); for (let i = 0; i < j.length; i += 100) await nube16('/rest/v1/vigencias?on_conflict=id', {metodo: 'POST', cab: {Prefer: 'resolution=merge-duplicates,return=minimal'}, json: j.slice(i, i + 100)}); for (let i = 0; i < quita.length; i += 100) await nube16(`/rest/v1/vigencias?id=in.(${quita.slice(i, i + 100).map(x => x.y.id).join(',')})`, {metodo: 'DELETE'});
      delete hoja.dataset.fija; cerrarHoja(); await sincronizarControl().catch(console.warn); quieto(); avisar(una(total, 'vencimiento actualizado', 'vencimientos actualizados')); }
    catch (e) { console.warn(e); delete hoja.dataset.fija; b.disabled = false; b.textContent = 'Reintentar'; er.textContent = `${sinRed(e) ? 'Se cortó la conexión.' : e.message} Puedes volver a cargar la misma planilla: lo que ya se guardó no se repite.`; } }}, total ? `Guardar ${una(total, 'cambio', 'cambios')}` : 'Nada que guardar');
  abrirHoja(el('h2', {}, 'Revisa antes de guardar'), el('ul.res', {}, [nuevas.length && una(nuevas.length, 'fecha nueva', 'fechas nuevas'), cambian.length && una(cambian.length, 'fecha cambia', 'fechas cambian'), quita.length && una(quita.length, 'vencimiento se elimina', 'vencimientos se eliminan'), igual && una(igual, 'ya estaba igual', 'ya estaban iguales'), (n => n && una(n, 'ya está vencida', 'ya están vencidas'))(pone.filter(p => p.vence && p.vence < hoy()).length)].filter(Boolean).map(t => el('li', {}, t)), !total && !igual && el('li', {}, 'La planilla no trae fechas.')),
    mal.length > 0 && [el('h3', {}, `Para revisar (${mal.length})`), el('p.sec', {}, 'Esto no se guarda. Corrígelo en la planilla y vuelve a cargarla.'), el('ul.res', {}, mal.slice(0, 60).map(t => el('li', {}, t)))],
    det('Ver fechas nuevas', nuevas, p => el('li', {}, p.w.nombre, el('span.sec', {}, ` ${p.t}: ${dice(p.vence)}`))), det('Ver las que cambian', cambian, p => el('li', {}, p.w.nombre, el('span.sec', {}, ` ${p.t}: ${dice(p.y.vence)} pasa a ${dice(p.vence)}`))), det('Ver las que se eliminan', quita, p => el('li', {}, p.w.nombre, el('span.sec', {}, ` ${p.t}: ${dice(p.y.vence)}`))), er, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}

/* ---------- personal en mina ---------- */
// Sin GPS bajo tierra: cada persona (o quien va a cargo) marca su entrada y su salida. Las marcas sin señal esperan en el teléfono.
let sin24 = false, enviandoMina = null, verFuera = true;
// Las minas eliminadas quedan con "baja": no se pueden elegir, pero el registro conserva su nombre
const todasMinas = () => { const l = cfg('minas').filter(m => m && m.id && m.nombre); return l.length ? l : CFG_BASE.minas; }, minas = () => todasMinas().filter(m => !m.baja), laMina = id => todasMinas().find(m => m.id === id) || {id, nombre: 'Otra mina', sectores: []};
const unidas = (a, b) => a === b || !!(laMina(a).une && laMina(a).une === laMina(b).une);
const conMina = () => !!CON && !sin24 && !!aj.mina; // falso si falta la actualización 2.4 en Supabase
const colaMina = () => (aj.minaCola || []).filter(m => m.por === ses?.id);
function estadoMina() { // lo último que se sabe de cada persona, con lo marcado en este teléfono que falta enviar
  const m = new Map((aj.mina?.l || []).map(x => [x.clave, {...x}]));
  for (const c of colaMina()) { const a = m.get(c.clave), dentro = a && a.tipo !== 'sale'; m.set(c.clave, {...a, clave: c.clave, persona: c.persona, nombre: c.nombre, area: a?.area || c.area, tipo: c.tipo, mina: c.mina, hora: c.hora, entro: dentro ? a.entro : c.tipo === 'sale' ? a?.entro : c.hora, mio: dentro ? a.mio : true, por_nombre: miNombre(), falta: true}); }
  return [...m.values()].sort(porNombre);
}
const dentroMina = () => estadoMina().filter(x => x.tipo !== 'sale');
function fueraMina() { // los trabajadores activos que no están dentro y las visitas que salieron hace poco
  const e = new Map(estadoMina().map(x => [x.clave, x]));
  return [...trabajadores().filter(t => t.activo && (!e.has(t.id) || e.get(t.id).tipo === 'sale')).map(t => ({clave: t.id, persona: t.id, nombre: t.nombre, area: t.area, ult: e.get(t.id)})),
    ...[...e.values()].filter(x => x.tipo === 'sale' && !trabajadores().some(t => t.activo && t.id === x.clave)).map(x => ({clave: x.clave, persona: x.persona, nombre: x.nombre, area: x.area, ult: x}))].sort(porNombre);
}
const horaDe = t => { const d = new Date(t), h = d.toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit', hour12: false}), dia = diaDe(t); return dia === hoy() ? h : dia === enDias(hoy(), -1) ? `ayer ${h}` : dia === enDias(hoy(), 1) ? `mañana ${h}` : `${fecha(dia).slice(0, 5)} ${h}`; };
const durar = ms => { const m = Math.max(1, Math.round(ms / 6e4)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${Math.floor(m / 1440)} días`; };
const personas = n => `${n} persona${n === 1 ? '' : 's'}`, nombresDe = l => { const n = l.map(x => x.nombre); return n.length > 3 ? `${n.slice(0, 2).join(', ')} y ${n.length - 2} más` : n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n.at(-1)}` : n[0] || ''; };
const pideHora = (valor, extra) => el('input', {type: 'time', value: valor, required: true, ...extra});
const hhmm = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
function pasada(v) { const d = new Date(), [h, m] = v.split(':').map(Number); if (v === hhmm(d)) return d; d.setHours(h, m, 0, 0); if (d > new Date()) d.setDate(d.getDate() - 1); return d; }

async function marcarMina(l) { // guarda primero en el teléfono y después intenta enviar
  await ajustar('minaCola', [...(aj.minaCola || []), ...l.map(x => ({id: uid(), por: ses.id, hora: new Date().toISOString(), regreso: null, sector: '', ...x}))]);
  navigator.storage?.persist?.(); quieto(); const malas = await enviarMina().catch(e => { if (!sinRed(e)) console.warn(e); return 0; });
  const faltan = colaMina().length; if (faltan) avisar('Guardado en el teléfono. Todavía no se ha enviado.', null, null, 6000);
  return !faltan && !malas;
}
function enviarMina() { return enviandoMina ??= (async () => {
  let nm = 0; try {
    for (let v = 0; v < 5; v++) {
      const l = colaMina().slice(0, 200); if (!l.length) break; if (!navigator.onLine) throw new TypeError('Sin internet');
      const r = await pedir('/rest/v1/rpc/mina_marcar', {metodo: 'POST', json: {p_marcas: l.map(({por, area, ...m}) => m), p_ahora: new Date().toISOString()}}), van = new Set(l.map(m => m.id)), malas = r.filter(x => x.motivo && x.motivo !== 'Ya figuraba fuera');
      await traerMina(true); await ajustar('minaCola', aj.minaCola.filter(m => !van.has(m.id)));
      nm += malas.length; if (malas.length) avisar(`No se registró a ${nombresDe(malas.map(x => l.find(m => m.id === x.marca)))}: ${malas[0].motivo.toLowerCase()}`, null, null, 9000);
    }
    sin24 = false;
  } catch (e) { if (faltaTabla(e)) sin24 = true; else throw e; } finally { repintarMina(); } return nm;
})().finally(() => { enviandoMina = null; }); }
async function traerMina(callado) {
  try { const l = await pedir('/rest/v1/rpc/mina_estado', {metodo: 'POST', json: {}}); sin24 = false; await ajustar('mina', {l, t: Date.now()}); } catch (e) { if (faltaTabla(e)) sin24 = true; else throw e; }
  if (!callado) repintarMina();
}
const repintarMina = () => { if (['', 'mina', 'terreno'].includes(ruta()[0]) && !hoja.open && !q && !(CON && sinAcceso())) quieto(); };
const sincronizarMina = async () => { await enviarMina(); await traerMina(); };
const alDiaMina = () => navigator.onLine && !document.hidden && ses?.perfil?.activo && !claveObligada();

/* en el inicio y en Terreno */
function tarjetaMina() {
  if (!conMina()) return null; const d = dentroMina(), mios = d.filter(x => x.mio);
  const linea = el('a.linea', {href: '#mina'}, el('span', {}, d.length ? `En mina: ${personas(d.length)}` : 'Personal en mina'), ico('sigue'));
  if (!mios.length) return linea;
  return [el('div.enmina', {}, el('a', {href: '#mina'}, ico('mina'), el('span', {}, el('b', {}, `En ${[...new Set(mios.map(x => laMina(x.mina).nombre))].join(' y ')}`), el('span', {}, nombresDe(mios)), el('span', {}, `Desde ${horaDe(mios.map(x => x.entro).sort()[0])}`))),
    lineaEnvio(mios), el('button.btn.pri.todo', {onclick: () => hojaSacar(mios)}, 'Marcar salida')), d.length > mios.length && linea];
}
const lineaEnvio = l => l.some(x => x.falta) ? el('p.envio.falta', {role: 'status'}, el('b', {}, 'Sin enviar. '), 'Jefatura todavía no ve este cambio. Abre la app donde haya internet.') : colaMina().length ? null : el('p.envio', {}, ico('listo'), 'Enviado: jefatura ya lo ve.');

/* tablero */
function vMina() {
  if (!CON) return ir('', true);
  const d = dentroMina(), fuera = fueraMina(), t = aj.mina?.t, mios = d.filter(x => x.mio), cola = colaMina();
  vista.append(el('div.banda', {}, cabecera('Personal en mina', boton('gira', 'Actualizar', async () => { try { await sincronizarMina(); avisar('Actualizado'); } catch (e) { avisar(sinRed(e) ? 'Sin internet. Ves lo último que se descargó.' : 'No se pudo actualizar'); } })), el('p', {}, t ? `Actualizado ${cuando(t)}` : 'Sin datos todavía')));
  if (sin24) return vista.append(el('p.mal', {}, 'Falta ejecutar supabase_v2.4.sql en Supabase para usar esta pantalla.'));
  if (!aj.mina) return vista.append(el('p', {}, 'Abre esta pantalla con internet la primera vez. Después funciona también sin señal.'));
  if (t && Date.now() - t > 6e5 && d.length) vista.append(el('p.vencidos', {}, `Estos datos tienen ${durar(Date.now() - t)}. Conéctate a internet para ver los cambios.`));
  if (cola.length) vista.append(el('p.envio.falta', {role: 'status'}, el('b', {}, `${cola.length} marca${cola.length > 1 ? 's' : ''} sin enviar. `), 'Jefatura todavía no la' + (cola.length > 1 ? 's' : '') + ' ve. Abre la app donde haya internet.'));
  const fila = x => el('li', {}, el('button', {onclick: () => hojaPersona(x)}, el('span', {}, el('b', {}, x.nombre), el('span.sec', {}, `desde ${horaDe(x.entro)}`), x.falta && el('span.sec.vencido', {}, 'Sin enviar')), ico('sigue')));
  const filaFuera = x => el('li', {}, el('button', {'aria-label': `Marcar entrada de ${x.nombre}`, onclick: () => hojaEntrar(null, x)}, el('span', {}, el('b', {}, x.nombre), el('span.sec', {}, x.ult ? `salió ${horaDe(x.ult.hora)}, ${laMina(x.ult.mina).nombre}` : nombreLargo(x.area) || ''), x.ult?.falta && el('span.sec.vencido', {}, 'Sin enviar')), ico('mina')));
  const ids = [...new Set([...minas().map(m => m.id), ...d.map(x => x.mina)])].filter(id => d.some(x => x.mina === id));
  const izq = [el('p.total', {}, el('span', {}, el('b', {}, String(d.length)), 'dentro'), fuera.length > 0 && el('span', {}, el('b', {}, String(fuera.length)), 'fuera')),
    el('div.dosb.acciones', {}, mios.length > 0 && el('button.btn', {onclick: () => hojaSacar(mios)}, 'Marcar salida'), el('button.btn.pri', {onclick: () => hojaEntrar()}, 'Marcar entrada')), mapaMinas(d)];
  const nDentro = el('div', {}, el('h2', {}, `Dentro (${d.length})`), d.length ? ids.map(id => { const l = d.filter(x => x.mina === id); return [el('h3', {}, `${laMina(id).nombre} (${l.length})`), el('ul.adentro', {}, l.map(fila))]; }) : el('p.sec', {}, 'Nadie está marcado dentro de la mina.'));
  const nFuera = fuera.length > 0 && el('details.salieron', {open: verFuera, ontoggle: e => { verFuera = e.target.open; }}, el('summary', {}, `Fuera (${fuera.length})`), el('ul.adentro', {}, fuera.map(filaFuera)));
  const mas = [veTodos() && el('a.linea', {href: '#ingresos'}, 'Registro de entradas y salidas', ico('sigue')), puedeEditar() && el('button.linea', {onclick: hojaMinas}, 'Editar minas', ico('sigue')), puedeEditar() && lineaSinc('botones')].filter(Boolean);
  const nota = el('p.sec.chico', {style: {'margin-top': '18px'}}, 'Muestra la última marca de cada persona, no su posición en vivo. Es un apoyo interno y no reemplaza el control de ingreso de la mina.');
  if (enPc()) vista.append(el('div.dosc.parejas', {}, el('div', {}, izq, mas, nota), el('section', {'aria-label': 'Personas'}, nDentro, nFuera))); // el esquema a un lado; dentro y fuera al otro
  else vista.append(...izq, nDentro, ...mas, nFuera || '', nota);
}
function mapaMinas(d) { // esquema: superficie arriba, portal y cuántos hay dentro
  const grupos = []; for (const m of [...minas(), ...[...new Set(d.map(x => x.mina))].filter(id => !minas().some(m => m.id === id)).map(laMina)]) { const g = m.une && grupos.find(g => g[0].une === m.une); g ? g.push(m) : grupos.push([m]); }
  return el('div.mapa', {role: 'group', 'aria-label': 'Esquema de las minas'}, grupos.map(g => el('div.macizo' + (g.length > 1 ? '.unidas' : '') + (g.length > 2 ? '.varias' : ''), {style: {'--k': g.length}}, g.map(m => {
    const l = d.filter(x => x.mina === m.id), n = l.length;
    return el('section', {}, el('div.boca', {}, ico('mina'), el('b', {}, m.nombre), m.nota && el('span', {}, m.nota)), el('ol', {}, el('li', {}, el('button' + (n ? '.bien' : ''), {disabled: !n, 'aria-label': `${m.nombre}: ${n ? personas(n) : 'nadie'} dentro`, onclick: () => abrirHoja(el('h2', {}, m.nombre), el('p', {}, `${personas(n)} dentro`), el('ul.adentro', {}, l.map(x => el('li', {}, el('button', {onclick: () => hojaPersona(x)}, el('span', {}, el('b', {}, x.nombre), el('span.sec', {}, `desde ${horaDe(x.entro)}`)), ico('sigue'))))), el('div.pila', {}, el('button.btn', {onclick: cerrarHoja}, 'Cerrar')))}, el('i', {}, n ? String(n) : ''), el('span', {}, n ? 'dentro' : 'Nadie dentro')))));
  }), g.length > 1 && el('p.galeria', {}, g.length > 2 ? 'Conectadas' : 'Conectadas bajo tierra'))));
}

/* marcar */
function elegirMina(id) {
  const op = el('div.fila', {role: 'group', 'aria-label': 'Mina'}), pinta = () => op.replaceChildren(...minas().map(m => el('button.chip', {type: 'button', 'aria-pressed': String(m.id === id), onclick: () => { id = m.id; pinta(); }}, m.nombre)));
  pinta(); return {nodo: el('div', {}, el('p.rotulo', {}, 'Mina'), op), valor: () => id};
}
const claveMina = (g, ar) => g.id || `x:${ar}:${norm(g.nombre)}`;
function hojaEntrar(s, x) { // s: salida a terreno, si viene de una; x: persona elegida en la lista de quienes están fuera
  const yo = trabajadores().find(t => t.id === ses?.perfil?.trabajador), pre = x?.persona ? {id: x.persona, nombre: x.nombre} : !x && yo ? {id: yo.id, nombre: yo.nombre} : null, v = s ? {id: s.id, gente: s.gente || [], otros: s.otros ?? (s.gente ? '' : s.personas)} : {gente: pre ? [pre] : [], otros: x && !x.persona ? x.nombre : ''};
  const m = el('p.mal', {role: 'alert'}), mi = elegirMina(minas().some(y => y.id === aj.ultimaMina?.mina) ? aj.ultimaMina.mina : ''), eq = elegirGente(v, () => s?.area || x?.area || miArea(), hoy, {titulo: 'Quiénes entran', alCambiar: () => cv.limpia()}), b = el('button.btn.pri', {onclick: () => entrar()}, 'Entran ahora'), cv = confirmarVencidos(eq, hoy, b, 'Entran de todas formas');
  const entrar = async () => {
    const q1 = eq.valor(), mina = mi.valor(), ar = miArea(), sueltos = personasDe(q1.otros).map(n => ({nombre: n.replace(/\s+/g, ' ')})), gente = [...q1.gente, ...sueltos.map(o => { const t = trabajadores().find(t => t.activo && norm(t.nombre) === norm(o.nombre)); return t ? {id: t.id, nombre: t.nombre} : o; })].filter((g, i, l) => l.findIndex(x => claveMina(x, ar) === claveMina(g, ar)) === i);
    if (!mina) { m.textContent = 'Elige la mina.'; return; } if (!gente.length) { m.textContent = 'Marca quiénes entran.'; return; } if (gente.some(g => g.nombre.length < 3)) { m.textContent = 'Escribe el nombre completo de las otras personas.'; return; }
    const ya = new Map(dentroMina().map(x => [x.clave, x])), reciente = a => a && Date.now() - Date.parse(a.entro) < 576e5, nuevos = gente.filter(g => { const a = ya.get(claveMina(g, ar)); return !(reciente(a) && a.mina === mina); });
    if (!nuevos.length) { m.textContent = `${gente.length > 1 ? 'Ya figuran' : 'Ya figura'} dentro de ${laMina(mina).nombre}.`; return; } m.textContent = ''; if (!cv.sigue()) return; b.disabled = true; await ajustar('ultimaMina', {mina}); cerrarHoja();
    const ok = await marcarMina(nuevos.map(g => { const k = claveMina(g, ar), a = ya.get(k); return {tipo: reciente(a) && unidas(a.mina, mina) ? 'mueve' : 'entra', clave: k, persona: g.id || null, nombre: g.nombre, area: trabajadores().find(t => t.id === g.id)?.area || ar, mina}; }));
    if (ok) avisar(`${personas(nuevos.length)} en ${laMina(mina).nombre}. Jefatura ya lo ve.`);
  };
  abrirHoja(el('h2', {}, 'Entrada a mina'), el('p.sec', {}, 'Márcala en el portal, donde hay internet, antes de entrar.'), mi.nodo, eq.nodo, m, cv.zona, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function elegirDentro(l) { const ck = l.map(x => el('input', {type: 'checkbox', checked: true})); return {nodo: l.length > 1 && el('div.gente', {role: 'group', 'aria-label': 'Personas'}, l.map((x, i) => el('label', {}, ck[i], el('span', {}, x.nombre, el('span.sec', {}, laMina(x.mina).nombre))))), valor: () => l.filter((_, i) => ck[i].checked)}; }
const marcaDe_ = x => ({clave: x.clave, persona: x.persona, nombre: x.nombre, area: x.area});
function hojaSacar(l) {
  const e = elegirDentro(l), m = el('p.mal', {role: 'alert'}), h = pideHora(hhmm(new Date())), h0 = h.value, une = minas().filter(x => l.every(p => unidas(p.mina, x.id))); let por = l.every(x => x.mina === l[0].mina) ? l[0].mina : '';
  const op = el('div.fila', {role: 'group', 'aria-label': 'Portal de salida'}), pinta = () => op.replaceChildren(...une.map(x => el('button.chip', {type: 'button', 'aria-pressed': String(x.id === por), onclick: () => { por = x.id; pinta(); }}, x.nombre))); pinta();
  const b = el('button.btn.pri', {onclick: async () => {
    const q1 = e.valor(); if (!q1.length) { m.textContent = 'Marca quiénes salieron.'; return; } if (une.length > 1 && !por) { m.textContent = 'Elige el portal de salida.'; return; } if (!h.value) { m.textContent = 'Pon la hora de salida.'; return; }
    const t = h.value === h0 ? new Date() : pasada(h.value), antes = h.value !== h0 && q1.find(x => Date.parse(x.hora) >= +t); if (antes) { m.textContent = `La última marca de ${antes.nombre} es de ${horaDe(antes.hora)}. La salida debe ser posterior.`; return; } b.disabled = true; cerrarHoja();
    if (await marcarMina(q1.map(x => ({...marcaDe_(x), tipo: 'sale', mina: une.length > 1 ? por : x.mina, hora: t.toISOString()})))) avisar(q1.length > 1 ? `Salieron ${personas(q1.length)}` : `Salió ${q1[0].nombre}`); }}, 'Confirmar salida');
  abrirHoja(el('h2', {}, 'Salida de mina'), el('p', {}, l.length > 1 ? 'Deja marcados solo a quienes ya están afuera.' : `Confirma que ${l[0].nombre} ya está afuera.`), e.nodo, une.length > 1 && [el('p.rotulo', {}, 'Portal de salida'), op], el('label.c', {}, 'Hora de salida', h), m, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function hojaPersona(x) {
  const dd = (a, b) => b && [el('dt', {}, a), el('dd', {}, b)], otras = minas().filter(m => m.id !== x.mina && unidas(m.id, x.mina));
  const pasar = m => async () => { cerrarHoja(); if (await marcarMina([{...marcaDe_(x), tipo: 'mueve', mina: m.id}])) avisar(`${x.nombre} figura en ${m.nombre}`); };
  abrirHoja(el('h2', {}, x.nombre), el('dl.ficha', {}, dd('Mina', laMina(x.mina).nombre), dd('Entró', `${horaDe(x.entro)}, hace ${durar(Date.now() - Date.parse(x.entro))}`), dd('Última marca', `${horaDe(x.hora)}${x.por_nombre ? `, por ${x.por_nombre}` : ''}`), dd('Área', nombreLargo(x.area))),
    x.falta && el('p.mal', {}, 'Esta marca aún no se envía.'), el('div.pila', {}, el('button.btn.pri', {onclick: () => hojaSacar([x])}, 'Marcar salida'), otras.map(m => el('button.btn', {onclick: pasar(m)}, `Pasó a ${m.nombre}`)), el('button.btn', {onclick: cerrarHoja}, 'Cerrar')));
}
function hojaMinas() {
  abrirHoja(el('h2', {}, 'Minas'), el('ul.adentro', {}, minas().map(m => { const con = minas().filter(x => x.id !== m.id && unidas(x.id, m.id)).map(x => x.nombre);
    return el('li', {}, el('button', {onclick: () => hojaMina(m)}, el('span', {}, el('b', {}, m.nombre), con.length > 0 && el('span.sec', {}, `Conectada con ${con.join(' y ')}`)), ico('sigue'))); })),
    CON && aj.cfg?.minas?.pend && el('p.envio.falta', {}, 'Hay cambios sin publicar. Cierra esta ventana y toca Publicar para que los reciban todos.'),
    el('div.pila', {}, el('button.btn.pri', {onclick: () => hojaMina()}, 'Agregar mina'), el('button.btn', {onclick: cerrarHoja}, 'Cerrar')));
}
async function guardarMinas(l) { await guardarCfg('minas', l); quieto(); hojaMinas(); }
function hojaMina(m) { // "sectores" ya no se usa, pero las versiones anteriores de la app lo esperan
  const nueva = !m; m ||= {id: 'm' + uid(), nombre: '', nota: '', sectores: []}; const otras = minas().filter(x => x.id !== m.id), con = otras.find(x => unidas(x.id, m.id));
  const n = el('input', {type: 'text', value: m.nombre, maxlength: 40, autocomplete: 'off'}), t = el('input', {type: 'text', value: m.nota || '', maxlength: 60, placeholder: 'Internet solo en el portal', autocomplete: 'off'}), u = el('select', {}, el('option', {value: ''}, 'Ninguna'), otras.map(x => el('option', {value: x.id, selected: x === con}, x.nombre))), e = el('p.mal', {role: 'alert'});
  const guardar = async () => {
    const nombre = n.value.trim(); if (!nombre) { e.textContent = 'Escribe el nombre de la mina.'; return n.focus(); } if (otras.some(x => norm(x.nombre) === norm(nombre))) { e.textContent = 'Ya hay una mina con ese nombre.'; return n.focus(); }
    const v = {...m, nombre, nota: t.value.trim(), sectores: m.sectores || []}, l = todasMinas().map(x => ({...x})); let g = m.une || '';
    if (u.value !== (con?.id || '')) { const o = l.find(x => x.id === u.value); g = o ? (o.une ||= o.id) : ''; } if (g) v.une = g; else delete v.une;
    await guardarMinas(nueva ? [...l, v] : l.map(x => x.id === m.id ? v : x));
  };
  abrirHoja(el('h2', {}, nueva ? 'Mina nueva' : 'Editar mina'), el('label.c', {}, 'Nombre', n), otras.length > 0 && el('label.c', {}, 'Conectada bajo tierra con', u), el('label.c', {}, 'Dónde hay internet (opcional)', t), e,
    el('div.pila', {}, el('button.btn.pri', {onclick: guardar}, nueva ? 'Agregar' : 'Guardar'), !nueva && el('button.btn.mal', {onclick: () => hojaBorrarMina(m)}, 'Eliminar mina'), el('button.btn', {onclick: hojaMinas}, 'Cancelar')));
}
function hojaBorrarMina(m) {
  const d = dentroMina().filter(x => x.mina === m.id), no = d.length ? `Figura${d.length > 1 ? 'n' : ''} dentro: ${nombresDe(d)}. Marca primero su salida.` : minas().length < 2 ? 'Es la única mina. Agrega otra antes de eliminarla.' : '';
  abrirHoja(el('h2', {}, no ? 'No se puede eliminar todavía' : `¿Eliminar ${m.nombre}?`), el('p', {}, no || 'Ya no se podrá marcar entrada en ella. El registro de entradas y salidas anteriores se conserva.'),
    el('div.pila', {}, !no && el('button.btn.mal', {onclick: () => guardarMinas(todasMinas().map(x => x.id === m.id ? {...x, baja: true, une: undefined} : x))}, 'Eliminar mina'), el('button.btn', {onclick: () => hojaMina(m)}, 'Volver')));
}

/* registro para jefatura */
let desdeIng = '', hastaIng = '';
async function vIngresos() {
  if (!CON || !veTodos()) return ir('', true); hastaIng ||= hoy(); desdeIng ||= enDias(hoy(), -6);
  const c = el('div', {}, el('p.sec', {}, 'Cargando…')), cambia = () => { if (d1.value && d2.value && d1.value <= d2.value) { desdeIng = d1.value; hastaIng = d2.value; pintar(); } }, d1 = el('input', {type: 'date', value: desdeIng, max: hoy(), onchange: cambia}), d2 = el('input', {type: 'date', value: hastaIng, max: hoy(), onchange: cambia});
  vista.append(el('div.banda', {}, cabecera('Entradas y salidas')), el('div.dos', {}, el('label.c', {style: {margin: 0}}, 'Desde', d1), el('label.c', {style: {margin: 0}}, 'Hasta', d2)), c);
  try {
    const l = await pedir('/rest/v1/rpc/mina_historial', {metodo: 'POST', json: {p_desde: new Date(desdeIng + 'T00:00:00').toISOString(), p_hasta: new Date(enDias(hastaIng, 1) + 'T00:00:00').toISOString()}}), h = t => new Date(t).toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit', hour12: false}); let dia = '';
    const cierre = x => x.salio ? `${h(x.entro)} a ${h(x.salio)}${diaDe(x.salio) !== diaDe(x.entro) ? ' del ' + fecha(diaDe(x.salio)).slice(0, 5) : ''}, ${durar(Date.parse(x.salio) - Date.parse(x.entro))}` : x.otra_entrada ? `${h(x.entro)}, sin salida marcada` : `${h(x.entro)}, sigue dentro`;
    if (enPc() && l.length) c.replaceChildren(tabla('t-ingresos', ['Nombre', 'Área', 'Mina', 'Entró', 'Salió', 'Tiempo dentro', 'Marcó'], l.flatMap(x => { const f = diaDe(x.entro), t = f !== dia && {titulo: fecha(dia = f)}; return [t, {celdas: [el('b', {}, x.nombre), nombreLargo(x.area) || '', laMina(x.mina).nombre, h(x.entro), x.salio ? horaDe(x.salio) : el('span.mal', {}, x.otra_entrada ? 'Sin salida marcada' : 'Sigue dentro'), x.salio ? durar(Date.parse(x.salio) - Date.parse(x.entro)) : '', [...new Set([x.marco, x.marco_salida].filter(Boolean))].join(' y ')]}]; }).filter(Boolean)));
    else c.replaceChildren(...(l.length ? l.flatMap(x => { const f = diaDe(x.entro), t = f !== dia && el('h2', {}, fecha(dia = f)); return [t, el('div.reg', {}, el('b', {}, x.nombre), el('p.sec.chico', {}, laMina(x.mina).nombre), el('p' + (x.salio ? '' : '.mal'), {}, cierre(x)))]; }).filter(Boolean) : [el('p.sec', {style: {'margin-top': '16px'}}, 'No hay entradas en esas fechas.')]));
    if (l.length) c.prepend(el('button.btn.todo', {style: {'margin-top': '14px'}, onclick: () => { bajarXlsx([{nombre: 'Entradas y salidas', cols: [['Fecha', 13], ['Nombre', 32], ['Área', 28], ['Mina de entrada', 20], ['Entró', 9], ['Salió', 17], ['Portal de salida', 20], ['Horas dentro', 13], ['Marcó entrada', 26], ['Marcó salida', 26], ['Observación', 24]], filas: l.map(x => [{f: diaDe(x.entro)}, x.nombre, nombreLargo(x.area) || '', laMina(x.mina).nombre, h(x.entro), x.salio ? momento(x.salio) : '', x.mina_salida ? laMina(x.mina_salida).nombre : '', x.salio ? Math.round((Date.parse(x.salio) - Date.parse(x.entro)) / 36e3) / 100 : '', x.marco, x.marco_salida || '', x.salio ? '' : x.otra_entrada ? 'Sin salida marcada' : 'Sigue dentro'])}, {nombre: 'Dentro y fuera', cols: [['Nombre', 32], ['Área', 28], ['Estado', 11], ['Mina', 22], ['Entró', 17], ['Salió', 17], ['Actualizado', 17]], filas: [...dentroMina().map(x => [x.nombre, nombreLargo(x.area) || '', 'Dentro', laMina(x.mina).nombre, momento(x.entro), '']), ...fueraMina().map(x => [x.nombre, nombreLargo(x.area) || '', 'Fuera', x.ult ? laMina(x.ult.mina).nombre : '', x.ult?.entro ? momento(x.ult.entro) : '', x.ult ? momento(x.ult.hora) : ''])].map(f => [...f, aj.mina?.t ? momento(aj.mina.t) : ''])}], `Entradas y salidas ${desdeIng} a ${hastaIng}`); }}, 'Descargar en Excel'));
  } catch (e) { console.warn(e); c.replaceChildren(el('p.mal', {}, faltaTabla(e) ? 'Falta ejecutar supabase_v2.4.sql en Supabase.' : 'No se pudo cargar. Este registro se consulta con internet.')); }
}


/* ---------- camionetas ---------- */
// Fechas de vencimiento por vehículo y una bitácora de kilometraje y taller. Lo anotado sin señal espera en el teléfono.
let sin28 = false, enviandoFlota = null, filtroCam = '', verBajas = false;
const FECHAS_C = ['Revisión técnica', 'Certificado de gases', 'Permiso de circulación', 'SOAP'];
const TIPOS_B = {km: 'Kilometraje', reparacion: 'Reparación', mantencion: 'Mantención', otro: 'Otro'};
const conFlota = () => !!CON && !sin28 && !!aj.flota, gestionaFlota = () => esAdmin() || esJef() || !!(CON && puedeEditar());
const flota = (bajas = false) => (aj.flota?.c || []).filter(c => c.activa !== bajas).sort((a, b) => a.patente.localeCompare(b.patente)), laCam = id => (aj.flota?.c || []).find(c => c.id === id);
const colaFlota = () => (aj.flotaCola || []).filter(n => n.por === ses?.id);
const notasDe = id => [...colaFlota().filter(n => n.camioneta === id && !(aj.flota?.b || []).some(x => x.id === n.id)).map(n => ({...n, falta: true, nombre: miNombre()})), ...(aj.flota?.b || []).filter(n => n.camioneta === id)].sort((a, b) => b.fecha.localeCompare(a.fecha) || Date.parse(b.creado) - Date.parse(a.creado));
const ultimoKm = id => { const l = notasDe(id).filter(n => n.km != null && !n.anulada && !n.error); return l.length ? l.filter(n => n.fecha === l[0].fecha).reduce((a, n) => n.km > a.km ? n : a) : undefined; }; // del último día, la lectura más alta
const con32 = () => (aj.flota?.c || []).some(c => 'cada_km' in c), cadaKm = c => c.cada_km || 1e4, avisaKm = c => c.avisa_km ?? 1000;
const diasDe = f => Math.round((Date.parse(hoy()) - Date.parse(f)) / 864e5), haceDias = f => { const d = diasDe(f); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };
const sinLectura = c => { const k = ultimoKm(c.id); return !k || diasDe(k.fecha) > 3; }, deMiArea = c => !!c.area && !!miArea() && (idsDe(c.area).includes(miArea()) || idsDe(miArea()).includes(c.area));
const turnoAhora = () => { const h = new Date().getHours(); return h >= 19 || h < 6 ? 'noche' : 'día'; }, tipoNota = n => n.turno ? `Recepción, turno ${n.turno}` : TRABAJOS[n.trabajo] || TIPOS_B[n.tipo];
const miles = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'), kms = n => n == null ? '' : `${miles(n)} km`, soloKm = t => { const n = t.replace(/\D/g, ''); return n ? Math.min(3e6, +n) : null; };
const patente = p => /^[A-Z]{4}\d{2}$/.test(p) ? `${p.slice(0, 4)}-${p.slice(4)}` : /^[A-Z]{2}\d{4}$/.test(p) ? `${p.slice(0, 2)}-${p.slice(2)}` : p;
const placa = c => el('span.placa', {}, patente(c.patente));
const fechasDe = c => (Array.isArray(c.fechas) ? c.fechas : []).filter(f => f && f.tipo);
const con33 = () => (aj.flota?.c || []).some(c => 'cada_filtros' in c), cadaFil = c => c.cada_filtros ?? 5000;
const TRABAJOS = {general: 'Mantención general', filtros: 'Cambio de filtros'};
const proxKm = c => { const n = notasDe(c.id).find(n => n.falta && !n.error && n.tipo === 'mantencion' && n.prox_km); return n ? n.prox_km : c.prox_km; };
const proxFil = c => { if (!('cada_filtros' in c) || !cadaFil(c)) return null; const n = notasDe(c.id).find(n => n.falta && !n.error && n.tipo === 'mantencion' && n.prox_filtros); return n ? n.prox_filtros : c.prox_filtros; };
function mants(c) { // lo que viene por kilometraje, primero lo más próximo. La general incluye los filtros: si coinciden, es una sola
  const k = ultimoKm(c.id)?.km, g = proxKm(c), f = proxFil(c), une = g != null && f === g, l = [];
  const una = (que, corto, p) => ({p, que, corto, e: k == null ? 'Vigente' : k >= p ? 'Vencido' : p - k <= avisaKm(c) ? 'Por vencer' : 'Vigente', t: k == null ? '' : k > p ? `${kms(k - p)} de atraso` : k === p ? 'corresponde ahora' : `faltan ${kms(p - k)}`});
  if (g != null) l.push(una(une ? 'la mantención general con filtros' : 'cada_filtros' in c ? 'la mantención general' : 'la mantención', une ? 'General con filtros' : 'General', g)); if (f != null && !une) l.push(una('el cambio de filtros', 'Filtros', f));
  return l.sort((a, b) => a.p - b.p);
}
const frase = m => m.t.startsWith('faltan') ? `${m.t} para ${m.que}` : m.t ? `${m.que.replace(/^(la|el) /, '')}: ${m.t}` : `${m.que.replace(/^(la|el) /, '')} a los ${kms(m.p)}`, Mayus = t => t.replace(/^./, x => x.toUpperCase());
const porHacer = c => mants(c).filter(m => m.e !== 'Vigente');
function pendientesCam(c) { // lo vencido primero, después lo que está por vencer
  const l = fechasDe(c).filter(f => f.vence).map(f => ({e: estadoDe(f.vence), t: `${f.tipo} ${f.vence < hoy() ? 'venció' : 'vence'} el ${fecha(f.vence)}`, o: f.vence})); for (const m of porHacer(c)) l.push({e: m.e, t: Mayus(frase(m)), o: hoy()});
  return l.filter(x => x.e !== 'Vigente').sort((a, b) => (b.e === 'Vencido') - (a.e === 'Vencido') || a.o.localeCompare(b.o));
}
const avisosFlota = () => conFlota() ? flota().filter(c => (gestionaFlota() || deMiArea(c)) && pendientesCam(c).length) : [];

const pedirFlota = async (r, o) => { try { return await pedir(r, o); } catch (e) { if (/filtros|trabajo/.test(e.message)) throw new ErrApi('Falta ejecutar supabase_v3.3.sql en Supabase.'); if (/turno|cada_km|avisa_km/.test(e.message)) throw new ErrApi('Falta ejecutar supabase_v3.2.sql en Supabase.'); if (faltaTabla(e)) { sin28 = true; throw new ErrApi('Falta ejecutar supabase_v2.8.sql en Supabase.'); } throw /camionetas_patente"/.test(e.message) ? new ErrApi('Ya hay una camioneta con esa patente.') : /row-level|permission/i.test(e.message) ? new ErrApi('Tu cuenta no tiene permiso para eso, o la camioneta está de baja.') : /check constraint/i.test(e.message) ? new ErrApi('Revisa los datos: hay un valor que no es válido.') : e; } };
function sincronizarFlota(repinta = true) { return enviandoFlota ??= (async () => {
  for (const n of colaFlota()) {
    if (n.error) continue; const {por, creado, error, ...f} = n; if (!navigator.onLine) throw new TypeError('Sin internet');
    try { await pedirFlota('/rest/v1/camioneta_bitacora', {metodo: 'POST', json: f, cab: {Prefer: 'resolution=ignore-duplicates,return=minimal'}}); await ajustar('flotaCola', aj.flotaCola.map(x => x.id === n.id ? {...x, listo: true} : x)); }
    catch (e) { if (sinRed(e) || ses?.muerta || sin28 || e.estado === 401 || e.estado >= 500) throw e; await ajustar('flotaCola', aj.flotaCola.map(x => x.id === n.id ? {...x, error: porQue(e)} : x)); }
  }
  const [c, b] = await Promise.all([pedirFlota('/rest/v1/camionetas?select=*&order=patente'), pedirFlota('/rest/v1/camioneta_bitacora?select=*&order=fecha.desc,creado.desc&limit=1000')]), antes = JSON.stringify([aj.flota?.c, aj.flota?.b, aj.flotaCola]);
  sin28 = false; await ajustar('flota', {c, b, t: Date.now()}); if (aj.flotaCola?.some(n => n.listo)) await ajustar('flotaCola', aj.flotaCola.filter(n => !n.listo));
  if (repinta && antes !== JSON.stringify([c, b, aj.flotaCola]) && ['', 'camionetas', 'camioneta', 'control'].includes(ruta()[0]) && !hoja.open && !q) quieto();
})().finally(() => { enviandoFlota = null; }); }
const flotaCallada = () => sincronizarFlota().catch(e => { if (!sinRed(e)) console.warn(e); });

/* lista */
function vCamionetas() {
  if (!CON) return ir('', true); const l = flota(verBajas), g = gestionaFlota(), nb = flota(true).length;
  vista.append(el('div.banda', {}, cabecera('Camionetas', boton('gira', 'Actualizar', async () => { try { await sincronizarFlota(false); quieto(); avisar('Actualizado'); } catch (e) { avisar(porQue(e)); } })), aj.flota?.t && el('p', {}, `Actualizado ${cuando(aj.flota.t)}`)));
  if (sin28) return vista.append(el('p.mal', {}, 'Falta ejecutar supabase_v2.8.sql en Supabase para usar esta pantalla.'));
  if (!aj.flota) return vista.append(el('p', {}, 'Abre esta pantalla con internet la primera vez. Después funciona también sin señal.'));
  avisoColaFlota(); if (l.length && con32() && !con33() && g) vista.append(el('p.mal', {}, 'Falta ejecutar supabase_v3.3.sql en Supabase para controlar los filtros por separado.')); if (l.length && !con32()) g && vista.append(el('p.mal', {}, 'Falta ejecutar supabase_v3.2.sql en Supabase para recibir camionetas por turno.')); else if (flota().length && !verBajas) vista.append(el('button.btn.pri.todo', {style: {'margin-bottom': '14px'}, onclick: () => hojaRecibir()}, 'Recibir camioneta')); if (nb) vista.append(el('div.fila', {style: {'margin-bottom': '8px'}}, [[false, `En uso (${flota().length})`], [true, `De baja (${nb})`]].map(([k, n]) => el('button.chip', {'aria-pressed': String(verBajas === k), onclick: () => { verBajas = k; pintar(); }}, n)))); else if (verBajas) { verBajas = false; return pintar(); }
  if (!l.length) vista.append(el('div.vacio', {}, el('h2', {}, 'Aún no hay camionetas'), el('p', {}, g ? 'Agrega cada una con su patente y las fechas de sus documentos.' : 'Las agrega jefatura o el encargado de la app.')));
  else if (enPc()) vista.append(tabla('t-flota', ['Patente', 'Vehículo', 'Área', 'Kilometraje', 'Próx. mantención', ...FECHAS_C], l.map(c => { const mm = mants(c); return {ir: '#camioneta/' + c.id, celdas: [placa(c), [c.nombre, c.anio].filter(Boolean).join(', '), nombreLargo(c.area) || '', (k => k ? [kms(k.km), el('div.sec.chico', {}, haceDias(k.fecha))] : 'Sin anotar')(ultimoKm(c.id)), mm.length ? mm.map(m => el('div.prox', {}, kms(m.p), el('div.sec.chico', {}, [con33() && m.corto, m.t].filter(Boolean).join(', ')), m.e !== 'Vigente' && el('div', {}, luz(m.e)))) : 'Sin definir', ...FECHAS_C.map(t => { const f = fechasDe(c).find(f => f.tipo === t && f.vence); return f ? [fecha(f.vence), estadoDe(f.vence) !== 'Vigente' && el('div', {}, luz(estadoDe(f.vence)))] : ''; })]}; })));
  else vista.append(el('ul.flota', {}, l.map(c => { const p = pendientesCam(c), k = ultimoKm(c.id); return el('li', {}, el('a', {href: '#camioneta/' + c.id}, placa(c), el('span', {}, el('b', {}, c.nombre || 'Camioneta'), el('span.sec', {}, [k ? `${kms(k.km)} ${haceDias(k.fecha)}` : 'Sin kilometraje', c.area && (area(c.area)?.nombre || '')].filter(Boolean).join(', ')), p.slice(0, 2).map(x => el('span.sec' + (x.e === 'Vencido' ? '.vencido' : '.porv'), {}, x.t.replace(/-/g, '-\u2060'))), p.length > 2 && el('span.sec', {}, `y ${p.length - 2} más`)), ico('sigue'))); })));
  vista.append(el('div.pila', {}, g && el('button.btn' + (l.length ? '' : '.pri'), {onclick: () => hojaCamioneta(null)}, 'Agregar camioneta'), l.length > 0 && el('button.btn', {onclick: () => bajarFlota()}, 'Descargar en Excel')));
}
const avisoColaFlota = () => { const n = colaFlota().filter(x => !x.error).length; if (n) vista.append(el('p.envio.falta', {role: 'status'}, el('b', {}, `${n} ${n > 1 ? 'anotaciones' : 'anotación'} sin enviar. `), n > 1 ? 'Se envían' : 'Se envía', ' al abrir la app con internet.')); };

/* una camioneta */
let filtroNota = '';
function vCamioneta(id) {
  const c = laCam(id); if (!CON || !c) return ir('camionetas', true); const g = gestionaFlota(), k = ultimoKm(id), mm = mants(c), todas = notasDe(id), hay = [...new Set(todas.map(n => n.tipo))], l = todas.filter(n => !filtroNota || n.tipo === filtroNota); if (filtroNota && !l.length) { filtroNota = ''; return vCamioneta(id); }
  vista.append(el('div.banda', {}, cabecera(patente(c.patente), g && boton('mas', 'Editar camioneta', () => hojaCamioneta(c))), el('p', {}, [c.nombre, c.anio, nombreLargo(c.area)].filter(Boolean).join(', '))));
  avisoColaFlota();
  const dato = (t, v, s, e) => el('div', {}, el('span.sec', {}, t), el('b', {}, v), s && el('span.sec', {}, s), e && e !== 'Vigente' && luz(e)), fs = [...FECHAS_C.map(t => fechasDe(c).find(f => f.tipo === t)).filter(Boolean), ...fechasDe(c).filter(f => !FECHAS_C.includes(f.tipo))].filter(f => f.vence);
  const izq = [!c.activa && el('p.vencidos', {}, 'Esta camioneta está de baja: se puede consultar, pero no anotar.'), el('div.medidor', {}, dato('Kilometraje actual', k ? kms(k.km) : 'Sin anotar', k && `${haceDias(k.fecha)}${k.nombre ? ', ' + k.nombre : ''}`), mm.length ? mm.map(m => dato(m.corto === 'Filtros' ? 'Próximo cambio de filtros' : m.corto === 'General con filtros' ? 'Próxima mantención general, con filtros' : con33() ? 'Próxima mantención general' : 'Próxima mantención', kms(m.p), m.t, m.e)) : dato('Próxima mantención', 'Sin definir', 'Se calcula con el primer kilometraje')),
    c.activa && con32() && el('button.btn.pri.todo', {onclick: () => hojaRecibir(c)}, 'Recibir en este turno'), c.activa && el('button.btn.todo' + (con32() ? '' : '.pri'), {style: {'margin-top': '10px'}, onclick: () => hojaNota(c)}, 'Anotar en la bitácora'), el('h2', {}, 'Vencimientos'),
    fs.length ? el('ul.vence', {}, fs.map(f => el('li', {}, el('span', {}, el('b', {}, f.tipo), el('span.sec', {}, `${f.vence < hoy() ? 'Venció' : 'Vence'} el ${fecha(f.vence)}`)), luz(estadoDe(f.vence))))) : el('p.sec', {}, 'Sin fechas anotadas.'), g && el('button.btn.todo', {style: {'margin-top': '12px'}, onclick: () => hojaCamioneta(c)}, fs.length ? 'Actualizar fechas' : 'Agregar fechas')];
  const una = n => el('li' + (n.anulada ? '.anulada' : ''), {}, el('div', {}, el('b', {}, n.tipo === 'km' ? kms(n.km) : n.detalle), el('span.sec', {}, [tipoNota(n), n.tipo !== 'km' && kms(n.km), n.taller].filter(Boolean).join(', ')), n.tipo === 'km' && n.detalle && el('span', {}, n.detalle), (n.prox_km || n.prox_filtros) && el('span.sec', {}, [n.prox_km && `Próxima general a los ${kms(n.prox_km)}`, n.prox_filtros && n.prox_filtros !== n.prox_km && `${n.prox_km ? 'filtros' : 'Próximos filtros'} a los ${kms(n.prox_filtros)}`].filter(Boolean).join(', ')), el('span.sec.chico', {}, `${fecha(n.fecha)}, ${n.nombre}`), n.anulada && el('span.sec.chico', {}, `Anulada por ${n.anulo}${n.motivo ? ': ' + n.motivo : ''}`),
    n.falta && el('span.sec.vencido', {}, n.error ? `No se envió: ${n.error}` : 'Sin enviar')), n.error ? el('div.fila', {}, el('button.btn', {onclick: async () => { await ajustar('flotaCola', aj.flotaCola.map(x => x.id === n.id ? {...x, error: undefined} : x)); quieto(); flotaCallada(); }}, 'Reintentar'), el('button.btn.mal', {onclick: async () => { await ajustar('flotaCola', aj.flotaCola.filter(x => x.id !== n.id)); quieto(); }}, 'Descartar')) : !n.anulada && !n.falta && (g || (n.por === ses.id && Date.now() - Date.parse(n.creado) < 1728e5)) && boton('mas', 'Opciones de la anotación', () => hojaAnular(n)));
  const der = [el('h2', {}, 'Bitácora'), hay.length > 1 && el('div.fila', {style: {'margin-bottom': '8px'}}, [['', 'Todo'], ...Object.entries(TIPOS_B).filter(([t]) => hay.includes(t))].map(([t, n]) => el('button.chip', {'aria-pressed': String(filtroNota === t), onclick: () => { filtroNota = t; quieto(); }}, n))),
    l.length ? el('ul.notas', {}, l.slice(0, 200).map(una)) : el('p.sec', {}, 'Todavía no hay anotaciones.'), todas.length > 0 && el('button.btn.todo', {style: {'margin-top': '16px'}, onclick: () => bajarFlota(c)}, 'Descargar en Excel')];
  if (enPc()) vista.append(el('div.dosc.parejas', {}, el('div', {}, izq), el('div', {}, der))); else vista.append(...[...izq, ...der].flat(9).filter(Boolean));
}
function hojaNota(c) {
  let tipo = 'km', visto = '', trab = 'general', elegido = false, auto = ''; const fil = 'cada_filtros' in c && cadaFil(c) > 0, u = ultimoKm(c.id), m = el('p.mal', {role: 'alert'}), km = el('input', {type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: u ? miles(u.km) : '', oninput: () => { const n = soloKm(km.value); km.value = n == null ? '' : miles(n); if (tipo === 'mantencion') pinta(); }}), f = el('input', {type: 'date', value: hoy(), max: hoy()}), de = el('textarea', {rows: 3, maxlength: 1000, oninput: () => { m.textContent = ''; auto = null; }}), ta = el('input', {type: 'text', maxlength: 120, autocomplete: 'off', list: 'talleres'}), campoKm = () => { const i = el('input', {type: 'text', inputmode: 'numeric', autocomplete: 'off', oninput: () => { i.tocada = true; const n = soloKm(i.value); i.value = n == null ? '' : miles(n); }}); return i; }, prox = campoKm(), pf = campoKm();
  const sig = (n, cada) => miles(Math.round(n / cada) * cada + cada), segun = n => { const p = proxKm(c); return n != null && p != null && n < p - avisaKm(c) ? 'filtros' : 'general'; }, calcula = () => { if (tipo !== 'mantencion') return; const n = soloKm(km.value); if (!prox.tocada) prox.value = n == null ? '' : sig(n, cadaKm(c)); if (fil && !pf.tocada) pf.value = n == null ? '' : sig(n, cadaFil(c)); if (auto !== null && fil && (!de.value || de.value === auto)) { const h = n == null ? '' : ` de los ${kms(Math.max(1, Math.round(n / cadaFil(c))) * cadaFil(c))}`; de.value = auto = trab === 'general' ? `Mantención general${h}, con cambio de filtros` : `Cambio de filtros${h}`; } }, ld = el('span', {}), op = el('div.fila', {role: 'group', 'aria-label': 'Tipo de anotación'}), lt = el('label.c', {}, 'Taller (opcional)', ta), lp = el('label.c', {}, fil ? 'Próxima general, en km' : 'Próxima mantención, en km', prox), lf = el('label.c', {}, 'Próximos filtros, en km', pf), ot = el('div.fila', {role: 'group', 'aria-label': 'Trabajo realizado'}), prs = el('div.dos.fechas', {}, lp, lf);
  const pinta = () => { op.replaceChildren(...Object.entries(TIPOS_B).map(([t, n]) => el('button.chip', {type: 'button', 'aria-pressed': String(t === tipo), onclick: () => { tipo = t; pinta(); }}, n))); ld.textContent = tipo === 'km' ? 'Comentario (opcional)' : tipo === 'otro' ? 'Detalle' : 'Qué se hizo'; de.placeholder = {km: '', reparacion: 'Reparación de pértiga, reparación de aire acondicionado', mantencion: `Mantención de ${kms(cadaKm(c))}`, otro: 'Cambio de neumáticos, lavado, choque leve'}[tipo]; lt.hidden = tipo === 'km'; if (fil && !elegido) trab = segun(soloKm(km.value) ?? u?.km); ot.hidden = tipo !== 'mantencion' || !fil; ot.replaceChildren(...[['general', 'General con filtros'], ['filtros', 'Solo filtros']].map(([t, n]) => el('button.chip', {type: 'button', 'aria-pressed': String(t === trab), onclick: () => { trab = t; elegido = true; pinta(); }}, n)));
    prs.hidden = tipo !== 'mantencion'; lp.hidden = fil && trab === 'filtros'; lf.hidden = !fil; if (tipo !== 'mantencion' && auto && de.value === auto) de.value = auto = ''; calcula(); m.textContent = ''; }; pinta();
  const b = el('button.btn.pri', {onclick: async () => {
    const n = soloKm(km.value), d = de.value.trim(), p = tipo === 'mantencion' && !(fil && trab === 'filtros') ? soloKm(prox.value) : null, pfi = tipo === 'mantencion' && fil ? soloKm(pf.value) : null; if (n == null && tipo !== 'otro') { m.textContent = 'Escribe el kilometraje que marca el tablero.'; return km.focus(); } if (tipo !== 'km' && d.length < 3) { m.textContent = tipo === 'otro' ? 'Escribe el detalle.' : 'Escribe qué se hizo.'; return de.focus(); } if (!f.value || f.value > hoy()) { m.textContent = 'Revisa la fecha.'; return f.focus(); } if (p != null && n != null && p <= n) { m.textContent = 'La próxima mantención debe ser mayor que el kilometraje actual.'; return prox.focus(); } if (pfi != null && n != null && pfi <= n) { m.textContent = 'El próximo cambio de filtros debe ser mayor que el kilometraje actual.'; return pf.focus(); }
    const antes = notasDe(c.id).find(x => x.km != null && !x.anulada && x.fecha <= f.value), clave = `${n}|${f.value}`; if (n != null && antes && visto !== clave && (n < antes.km || n > antes.km + 2e4)) { visto = clave; m.textContent = `El ${fecha(antes.fecha)} tenía ${kms(antes.km)}. Si ${kms(n)} es correcto, vuelve a tocar Guardar.`; return; }
    b.disabled = true; await ajustar('flotaCola', [...(aj.flotaCola || []), {id: uid(), por: ses.id, creado: new Date().toISOString(), camioneta: c.id, tipo, fecha: f.value, km: n, detalle: d, taller: tipo === 'km' ? '' : ta.value.trim(), prox_km: p, ...(fil && tipo === 'mantencion' && {trabajo: trab, prox_filtros: pfi})}]); navigator.storage?.persist?.(); cerrarHoja(); quieto(); await flotaCallada();
    avisar(colaFlota().some(x => x.error) ? 'No se pudo enviar. Revisa la anotación.' : colaFlota().length ? 'Guardado. Se enviará al tener internet.' : 'Anotado en la bitácora'); }}, 'Guardar');
  abrirHoja(el('h2', {}, `Anotar en ${patente(c.patente)}`), op, ot, el('div.dos', {}, el('label.c', {}, 'Kilometraje', km), el('label.c', {}, 'Fecha', f)), u && el('p.sec.chico', {}, `Último: ${kms(u.km)}, el ${fecha(u.fecha)}`), el('label.c', {}, ld, de), lt, el('datalist', {id: 'talleres'}, [...new Set((aj.flota?.b || []).map(x => x.taller).filter(Boolean))].slice(0, 12).map(t => el('option', {value: t}))), prs, m, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
/* recibir al entrar a turno: de aquí sale el kilometraje para las alertas */
const miRecepcion = () => [...colaFlota().filter(n => !n.error), ...(aj.flota?.b || [])].filter(n => n.turno && n.por === ses.id && !n.anulada && Date.now() - Date.parse(n.creado) < 432e5 && laCam(n.camioneta)).sort((a, b) => Date.parse(b.creado) - Date.parse(a.creado))[0];
function tarjetaCam() {
  if (!conFlota() || !con32() || !flota().length) return null; const n = miRecepcion(), c = n && laCam(n.camioneta), m = c && porHacer(c)[0];
  return el('div.enmina', {}, el('a', {href: c ? '#camioneta/' + c.id : '#camionetas'}, ico('camioneta'), el('span', {}, el('b', {}, c ? `Recibiste la ${patente(c.patente)}` : '¿Recibes camioneta?'), el('span', {}, c ? [kms(n.km), m && frase(m)].filter(Boolean).join(', ') : 'Anota el kilometraje al entrar a turno'))),
    el('button.btn.todo' + (c ? '' : '.pri'), {style: {'margin-top': '12px'}, onclick: () => hojaRecibir()}, c ? 'Recibir otra' : 'Recibir camioneta'));
}
function hojaRecibir(fija) {
  const orden = c => (deMiArea(c) ? 0 : 1), l = flota().sort((a, b) => orden(a) - orden(b) || a.patente.localeCompare(b.patente)), mias = l.filter(deMiArea); let c = fija || (l.length === 1 ? l[0] : null), t = turnoAhora(), visto = '', todas = !mias.length;
  const m = el('p.mal', {role: 'alert'}), lista = el('div.fila.cams', {role: 'group', 'aria-label': 'Camioneta'}), tu = el('div.fila', {role: 'group', 'aria-label': 'Turno'}), info = el('div', {}), km = el('input', {type: 'text', inputmode: 'numeric', autocomplete: 'off', enterkeyhint: 'done', oninput: () => { const n = soloKm(km.value); km.value = n == null ? '' : miles(n); m.textContent = ''; }}), de = el('textarea', {rows: 2, maxlength: 1000, placeholder: 'Luz trasera quemada, pértiga suelta'});
  const pinta = () => {
    lista.replaceChildren(...(fija ? [] : (todas ? l : l.filter(x => deMiArea(x) || x === c)).map(x => el('button.chip', {type: 'button', 'aria-pressed': String(x === c), onclick: () => { c = x; m.textContent = ''; visto = ''; pinta(); km.focus(); }}, el('b', {}, patente(x.patente)), x.nombre && el('span', {}, x.nombre)))), ...(!fija && !todas && mias.length < l.length ? [el('button.chip', {type: 'button', onclick: () => { todas = true; pinta(); }}, 'Otra área')] : []));
    tu.replaceChildren(...['día', 'noche'].map(x => el('button.chip', {type: 'button', 'aria-pressed': String(x === t), onclick: () => { t = x; pinta(); }}, x === 'día' ? 'Día' : 'Noche')));
    const u = c && ultimoKm(c.id), p = c ? pendientesCam(c) : []; km.placeholder = u ? miles(u.km) : ''; info.replaceChildren(...[u && el('p.sec.chico', {}, `Último: ${kms(u.km)}, ${haceDias(u.fecha)}`), ...p.map(x => el('p.chico' + (x.e === 'Vencido' ? '.mal' : '.sec.porv'), {}, x.t))].filter(Boolean));
  }; pinta();
  const b = el('button.btn.pri', {onclick: async () => {
    const n = soloKm(km.value); if (!c) { m.textContent = 'Elige la camioneta.'; return; } if (n == null) { m.textContent = 'Escribe el kilometraje que marca el tablero.'; return km.focus(); }
    const u = ultimoKm(c.id), clave = c.id + '|' + n; if (u && visto !== clave && (n < u.km || n > u.km + 1000 * (Math.max(0, diasDe(u.fecha)) + 1))) { visto = clave; m.textContent = n < u.km ? `Es menos que la última lectura (${kms(u.km)}). Revisa el tablero. Si está bien, vuelve a tocar Recibir.` : `Son ${kms(n - u.km)} más que la última lectura. Revisa el tablero. Si está bien, vuelve a tocar Recibir.`; return; }
    b.disabled = true; await ajustar('flotaCola', [...(aj.flotaCola || []), {id: uid(), por: ses.id, creado: new Date().toISOString(), camioneta: c.id, tipo: 'km', fecha: t === 'noche' && new Date().getHours() < 8 ? enDias(hoy(), -1) : hoy(), km: n, detalle: de.value.trim(), taller: '', prox_km: null, turno: t}]); navigator.storage?.persist?.(); cerrarHoja(); quieto(); await flotaCallada();
    const err = colaFlota().find(x => x.error), k = porHacer(c), falta = colaFlota().length > 0; if (err) return avisar('No se pudo enviar: ' + err.error, null, null, 9000);
    if (k.length) setTimeout(() => abrirHoja(el('h2', {}, k.some(x => x.e === 'Vencido') ? 'Mantención pendiente' : 'Se acerca la mantención'), k.map(x => el('p', {}, `${patente(c.patente)}: ${frase(x)}, de los ${kms(x.p)}.`)), el('p', {}, 'Avisa a tu jefatura para coordinar el taller.'), falta && el('p.sec', {}, 'El kilometraje quedó guardado y se enviará al tener internet.'), el('div.pila', {}, el('button.btn.pri', {onclick: cerrarHoja}, 'Entendido'))), 350);
    else avisar(falta ? 'Guardado. Se enviará al tener internet.' : `Recibiste la ${patente(c.patente)}`); }}, 'Recibir');
  abrirHoja(el('h2', {}, fija ? `Recibir ${patente(fija.patente)}` : 'Recibir camioneta'), lista, el('label.c', {}, 'Kilometraje del tablero', km), info, el('p.rotulo', {}, 'Turno'), tu, el('label.c', {}, '¿Alguna novedad? (opcional)', de), m, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function hojaAnular(n) {
  const t = el('input', {type: 'text', maxlength: 200, autocomplete: 'off', placeholder: 'Kilometraje mal escrito'}), m = el('p.mal', {role: 'alert'}), b = el('button.btn.mal', {onclick: async () => { if (t.value.trim().length < 3) { m.textContent = 'Escribe el motivo.'; return t.focus(); } b.disabled = true; try { await pedirFlota('/rest/v1/rpc/camioneta_anular', {metodo: 'POST', json: {p_id: n.id, p_motivo: t.value.trim()}}); await sincronizarFlota(false); cerrarHoja(); quieto(); avisar('Anotación anulada'); } catch (e) { b.disabled = false; m.textContent = porQue(e); } }}, 'Anular');
  abrirHoja(el('h2', {}, '¿Anular esta anotación?'), el('p', {}, `${tipoNota(n)} del ${fecha(n.fecha)}${n.km != null ? `, ${kms(n.km)}` : ''}${n.detalle ? `: ${n.detalle}` : ''}`), el('p.sec', {}, 'Queda tachada en la bitácora, con tu nombre y el motivo. Después puedes anotar la correcta.'), el('label.c', {}, 'Motivo', t), m, el('div.pila', {}, b, el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
function hojaCamioneta(c) { // datos y fechas; la guarda jefatura, administración o quien sube documentos
  const pa = el('input', {type: 'text', value: c ? patente(c.patente) : '', autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, maxlength: 12, placeholder: 'ABCD-12'}), no = el('input', {type: 'text', value: c?.nombre || '', maxlength: 80, autocomplete: 'off', placeholder: 'Toyota Hilux'}), an = el('input', {type: 'text', inputmode: 'numeric', value: c?.anio || '', maxlength: 4, autocomplete: 'off'}), ar = el('select', {}, el('option', {value: ''}, 'Sin área asignada'), opArbol(c?.area || '')), num = v => { const i = el('input', {type: 'text', inputmode: 'numeric', autocomplete: 'off', value: v == null ? '' : miles(v), oninput: () => { const n = soloKm(i.value); i.value = n == null ? '' : miles(n); }}); return i; }, kmA = c ? ultimoKm(c.id)?.km : null, km = num(kmA), px = num(c?.prox_km), ca = num(c ? cadaKm(c) : 1e4), cf = num(c ? cadaFil(c) || null : 5000), pf = num(c?.prox_filtros), conF = c ? 'cada_filtros' in c : con33() || !(aj.flota?.c || []).length, av = num(c ? avisaKm(c) : 1000), con = c ? 'cada_km' in c : con32() || !(aj.flota?.c || []).length, m = el('p.mal', {role: 'alert'});
  const fs = c ? fechasDe(c) : [], base = FECHAS_C.map(t => ({t, i: el('input', {type: 'date', value: fs.find(f => f.tipo === t)?.vence || ''})})), extra = [], caja = el('div', {}), agrega = (t = '', v = '') => { const x = {n: el('input', {type: 'text', value: t, maxlength: 40, placeholder: 'Extintor, seguro', autocomplete: 'off'}), i: el('input', {type: 'date', value: v})}; extra.push(x); caja.append(el('div.dos', {}, el('label.c', {}, 'Otro vencimiento', x.n), el('label.c', {}, 'Vence el', x.i))); return x; }; fs.filter(f => !FECHAS_C.includes(f.tipo)).forEach(f => agrega(f.tipo, f.vence || ''));
  const guardar = async (cambio = {}, aviso = 'Camioneta guardada') => {
    const p = pa.value.toUpperCase().replace(/[^A-Z0-9]/g, ''), y = an.value.trim(), ex = extra.map(x => ({tipo: x.n.value.trim(), vence: x.i.value || null})).filter(x => x.tipo || x.vence); if (!/^[A-Z0-9]{4,10}$/.test(p)) { m.textContent = 'Revisa la patente.'; return pa.focus(); } if (y && !(+y >= 1980 && +y <= +hoy().slice(0, 4) + 1)) { m.textContent = 'Revisa el año.'; return an.focus(); } if (ex.some(x => !x.tipo)) { m.textContent = 'Escribe a qué corresponde el otro vencimiento.'; return; } const cada = soloKm(ca.value) ?? 1e4, avisa = soloKm(av.value) ?? 1000; if (con && (cada < 500 || cada > 2e5)) { m.textContent = 'Revisa cada cuántos km toca mantención.'; return ca.focus(); } const cadaF = soloKm(cf.value) || 0; if (conF && cadaF && (cadaF < 500 || cadaF > 2e5)) { m.textContent = 'Revisa cada cuántos km se cambian los filtros.'; return cf.focus(); } if (con && (avisa >= cada || (conF && cadaF && avisa >= cadaF))) { m.textContent = 'El aviso debe ser menor que los km entre mantenciones y entre cambios de filtros.'; return av.focus(); }
    const kN = soloKm(km.value), kA = kN ?? kmA; if (c && c.activa && kmA != null && kN != null && kN < kmA) { m.textContent = `La última lectura es ${kms(kmA)}. Si está mal escrita, anúlala en la bitácora de esta camioneta y vuelve a intentarlo.`; return km.focus(); }
    if (kA != null && soloKm(px.value) != null && soloKm(px.value) <= kA && soloKm(px.value) !== c?.prox_km) { m.textContent = 'La próxima mantención debe ser mayor que el kilometraje actual.'; return px.focus(); }
    if (conF && cadaF && kA != null && soloKm(pf.value) != null && soloKm(pf.value) <= kA && soloKm(pf.value) !== c?.prox_filtros) { m.textContent = 'El próximo cambio de filtros debe ser mayor que el kilometraje actual.'; return pf.focus(); }
    const pkF = !cadaF ? null : soloKm(pf.value) ?? (kA != null ? (Math.floor(kA / cadaF) + 1) * cadaF : null), pk = soloKm(px.value) ?? (con && kA != null ? (Math.floor(kA / cada) + 1) * cada : null);
    const id = c?.id || uid(), fechas = [...base.filter(x => x.i.value).map(x => ({tipo: x.t, vence: x.i.value})), ...ex.filter((x, i) => ex.findIndex(z => norm(z.tipo) === norm(x.tipo)) === i && !FECHAS_C.some(t => norm(t) === norm(x.tipo)))]; m.textContent = ''; b.disabled = true;
    try {
      await areaEnNube(ar.value); await pedirFlota('/rest/v1/camionetas?on_conflict=id', {metodo: 'POST', cab: {Prefer: 'resolution=merge-duplicates,return=minimal'}, json: {id, patente: p, nombre: no.value.trim(), anio: y ? +y : null, area: ar.value || null, fechas, prox_km: pk, activa: c ? c.activa : true, ...(con && {cada_km: cada, avisa_km: avisa}), ...(conF && {cada_filtros: cadaF, prox_filtros: pkF}), ...cambio}});
      if (kN != null && kN !== kmA && (!c || c.activa)) await ajustar('flotaCola', [...(aj.flotaCola || []), {id: uid(), por: ses.id, creado: new Date().toISOString(), camioneta: id, tipo: 'km', fecha: hoy(), km: soloKm(km.value), detalle: kmA == null ? 'Kilometraje inicial' : 'Actualizado al editar la camioneta', taller: '', prox_km: null}]);
      await sincronizarFlota(false).catch(console.warn); cerrarHoja(); if (!c) ir('camioneta/' + id); else quieto(); avisar(aviso);
    } catch (e) { b.disabled = false; m.textContent = sinRed(e) ? 'Necesitas internet para guardar la camioneta.' : porQue(e); }
  };
  const b = el('button.btn.pri', {onclick: () => guardar()}, 'Guardar'), borra = c && !notasDe(c.id).length;
  abrirHoja(el('h2', {}, c ? 'Editar camioneta' : 'Agregar camioneta'), el('div.dos', {}, el('label.c', {}, 'Patente', pa), el('label.c', {}, 'Año', an)), el('label.c', {}, 'Marca y modelo', no), el('label.c', {}, 'Área', ar), (!c || c.activa) && el('label.c', {}, 'Kilometraje actual', km),
    el('h3', {}, 'Mantención por kilometraje'), el('div.dos.fechas', {}, con && el('label.c', {}, conF ? 'General, cada (km)' : 'Mantención cada (km)', ca), el('label.c', {}, conF ? 'Próxima general (km)' : 'Próxima mantención (km)', px), conF && el('label.c', {}, 'Filtros, cada (km)', cf), conF && el('label.c', {}, 'Próximos filtros (km)', pf)), con && el('label.c', {}, 'Avisar cuando falten (km)', av),
    con && el('p.sec.chico', {}, conF ? 'La general incluye los filtros. Si dejas en blanco lo próximo, se calcula con el kilometraje. Si no controlas los filtros, deja en blanco «Filtros, cada».' : 'Si dejas en blanco la próxima mantención, se calcula con el kilometraje.'),
    el('h3', {}, 'Vencimientos'), el('p.sec', {}, 'Deja en blanco los que no correspondan.'), el('div.dos.fechas', {}, base.map(x => el('label.c', {}, x.t, x.i))), caja, el('button.btn.todo', {type: 'button', style: {'margin-top': '14px'}, onclick: () => agrega().n.focus()}, 'Agregar otro vencimiento'), m,
    el('div.pila', {}, b, c && el('button.btn' + (c.activa ? '.mal' : ''), {onclick: () => guardar({activa: !c.activa}, c.activa ? 'Quedó de baja. Su historial se conserva.' : 'Vuelve a estar en uso')}, c.activa ? 'Dar de baja' : 'Volver a usar'), borra && el('button.btn.mal', {onclick: async () => { try { await pedirFlota('/rest/v1/camionetas?id=eq.' + c.id, {metodo: 'DELETE'}); await sincronizarFlota(false); cerrarHoja(); ir('camionetas', true); avisar('Camioneta eliminada'); } catch (e) { m.textContent = porQue(e); } }}, 'Eliminar'), el('button.btn', {onclick: cerrarHoja}, 'Cancelar')));
}
async function bajarFlota(c) { // con internet baja la bitácora completa; sin internet, lo que hay en el equipo
  let b = aj.flota?.b || [], parcial = false; avisar('Preparando el Excel…', null, null, 0);
  try { b = []; for (let i = 0; ; i += 1000) { const x = await pedirFlota(`/rest/v1/camioneta_bitacora?select=*&order=fecha.desc,creado.desc,id&limit=1000&offset=${i}${c ? '&camioneta=eq.' + c.id : ''}`); b.push(...x); if (x.length < 1000) break; } } catch (e) { console.warn(e); b = (aj.flota?.b || []).filter(n => !c || n.camioneta === c.id); parcial = true; }
  const l = c ? [c] : [...flota(), ...flota(true)], otros = [...new Set(l.flatMap(x => fechasDe(x).map(f => f.tipo)).filter(t => !FECHAS_C.includes(t)))], cf = [...FECHAS_C, ...otros];
  await bajarXlsx([{nombre: 'Camionetas', cols: [['Patente', 12], ['Vehículo', 26], ['Año', 8], ['Área', 28], ['Kilometraje', 13], ['Leído el', 13], ['Próx. general km', 17], ['General cada km', 16], ['Próx. filtros km', 16], ['Filtros cada km', 16], ...cf.map(t => [t, 22]), ['Pendiente', 48], ['En uso', 9]], filas: l.map(x => { const k = ultimoKm(x.id); return [patente(x.patente), x.nombre, x.anio || '', nombreLargo(x.area) || '', k ? k.km : '', {f: k?.fecha}, proxKm(x) ?? '', cadaKm(x), proxFil(x) ?? '', 'cada_filtros' in x && cadaFil(x) || '', ...cf.map(t => ({f: fechasDe(x).find(f => f.tipo === t)?.vence})), pendientesCam(x).map(p => p.t).join('; '), x.activa ? 'Sí' : 'De baja']; })},
    {nombre: 'Bitácora', cols: [['Fecha', 13], ['Patente', 12], ['Tipo', 20], ['Turno', 9], ['Kilometraje', 13], ['Detalle', 48], ['Taller', 24], ['Próx. general km', 17], ['Próx. filtros km', 16], ['Anotó', 26], ['Registrado', 18], ['Anulada', 40]], filas: b.map(n => [{f: n.fecha}, patente(laCam(n.camioneta)?.patente || ''), n.turno ? 'Recepción' : TRABAJOS[n.trabajo] || TIPOS_B[n.tipo], n.turno || '', n.km ?? '', n.detalle, n.taller, n.prox_km ?? '', n.prox_filtros ?? '', n.nombre, momento(n.creado), n.anulada ? `${n.anulo}: ${n.motivo}` : ''])}], c ? `Camioneta ${patente(c.patente)} ${hoy()}` : `Camionetas ${hoy()}`);
  avisar(parcial ? 'Descargado con lo guardado en este equipo: no hay internet.' : 'Excel listo');
}


/* ---------- navegación ---------- */
const ruta = () => decodeURIComponent(location.hash.slice(1)).split('/');
const scrolls = {}; let previa = null;
/* "Volver" sube un nivel, no repite el recorrido. El historial del teléfono guarda solo el camino hasta la pantalla actual
   (inicio, área, departamento, documento), así la flecha y el botón del teléfono hacen lo mismo. */
let pila = [], pedida = null, espera = null, propio = false;
const aqui = () => location.hash.slice(1), esta = h => decodeURIComponent(h).split('/').slice(0, 2).join('/');
const DETALLE = 5, ALTURA = {'': 0, terreno: 1, ajustes: 1, control: 2, personas: 2, trabajadores: 2, ficha: 4, charla: 4, ingresos: 4, camioneta: 4, d: DETALLE, salida: DETALLE, historial: DETALLE, lecturas: DETALLE};
const altura = h => { const [v, id] = decodeURIComponent(h).split('/'); return v === 'a' ? area(id)?.padre ? 2 : 1 : ALTURA[v] ?? 3; };
function camino(antes, h) {
  const ya = antes.findIndex(x => esta(x) === esta(h)); if (ya >= 0) return [...antes.slice(0, ya), h];
  const [v, id] = decodeURIComponent(h).split('/'), n = altura(h), p = [...antes];
  while (p.length) {
    const u = p.at(-1), [w, otra] = decodeURIComponent(u).split('/');
    if (altura(u) < n && !(v === 'a' && w === 'a' && otra !== area(id)?.padre)) break;
    if (n === DETALLE && altura(u) === DETALLE && w !== v) break; // historial de un documento, por ejemplo
    p.pop();
  }
  return [...p, h];
}
function anotarPaso(p) { pila = p; history.replaceState({pila: p}, '', p.at(-1) ? '#' + p.at(-1) : location.pathname + location.search + '#'); }
function saltar(n, p) { // retrocede n pasos y deja ahí la pantalla pedida
  const t = setTimeout(() => { if (espera?.t === t) llegar(); }, 1500); espera = {p, t, llega: esta(pila[(p || pila).length - 1])}; history.go(n);
}
function llegar() {
  const {p, t, luego} = espera; clearTimeout(t); espera = null; if (p) { anotarPaso(p); mostrar(); }
  if (luego !== undefined && esta(luego) !== esta(aqui())) location.hash = luego; // tocó otra cosa mientras tanto
}
const cerrarSuelta = () => { if (hoja.open && !hoja.dataset.fija) hoja.close(); };
function mostrar() { pedida = location.hash; cambiar(); }
function ir(r, cambiar) {
  if (!cambiar) { location.hash = r; return; }
  const i = pila.slice(0, -1).findIndex(x => esta(x) === esta(r)); if (i >= 0) return saltar(i + 1 - pila.length, pila.slice(0, i + 1));
  anotarPaso([...pila.slice(0, -1), r]); pedida = location.hash; pintar();
}
const oscuro = matchMedia('(prefers-color-scheme: dark)');
const colorBarra = v => { const o = aj.tema === 'oscuro' || (aj.tema === 'auto' && oscuro.matches); document.querySelector('meta[name=theme-color]').content = v === 'a' ? (o ? '#0b2d57' : '#003068') : o ? '#0d1824' : '#ffffff'; };
oscuro.addEventListener('change', () => colorBarra(ruta()[0]));
function pintar() {
  const [a, b, c] = ruta(), clave = location.hash;
  cerrarVisor?.(); cerrarVisor = null; document.body.classList.remove('visor', 'con-lista'); vista.replaceChildren();
  const fuera = CON && sinAcceso(); $('#nav').hidden = !!fuera; document.body.classList.toggle('sin-menu', !!fuera); if (fuera) { fuera(); colorBarra(''); previa = clave; return; }
  $('#nav-cargar').lastChild.textContent = puedeEditar() ? 'Cargar' : 'Actualizar'; $('#nav-cargar').classList.toggle('gira', !puedeEditar()); $('#nav-cargar svg path').setAttribute('d', puedeEditar() ? 'M12 5v14M5 12h14' : 'M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6');
  ({'': vInicio, a: () => vArea(b), d: () => vDoc(b, +c || 1), revisar: vRevisar, vencidos: vVencidos, ajustes: vAjustes, personas: vPersonas, t: () => vTipo(b), terreno: vTerreno, salida: () => vSalida(b), registros: () => vRegistros(b), contactos: vContactos, porleer: vPorLeer, lecturas: () => vLecturas(b), control: vControl, aprobar: vAprobar, maestro: vMaestro, historial: () => vHistorial(b), observaciones: vObservaciones, vigencias: vVigencias, auditoria: vAuditoria, bitacora: vBitacora, trabajadores: vTrabajadores, mina: vMina, ingresos: vIngresos, camionetas: vCamionetas, camioneta: () => vCamioneta(b), avisos: vAvisos, ficha: () => vFicha(b), charlas: vCharlas, charla: () => vCharla(b), cuadro: vCuadro}[a] || vInicio)();
  const enT = ['terreno', 'salida', 'registros', 'mina', 'ingresos'].includes(a); $('#nav-terreno').toggleAttribute('aria-current', enT); $('#nav-inicio').toggleAttribute('aria-current', a !== 'ajustes' && !enT); $('#nav-ajustes').toggleAttribute('aria-current', a === 'ajustes');
  if (enPc()) pintarLado(a, b);
  colorBarra(a); scrollTo(0, scrolls[clave] || 0); previa = clave;
}
function pintarLado(a, b) { // menú de la vista de computador
  $('#nav-mina').hidden = !conMina(); $('#nav-camionetas').hidden = !(conFlota() && (flota().length || gestionaFlota())); $('#nav-control').hidden = !CON || !(controla() || supervisa());
  const dentro = conMina() ? dentroMina() : [], doc = a === 'd' ? docs.find(d => d.id === b)?.area : '', act = a === 'a' ? b : doc, cual = a === 'mina' || a === 'ingresos' ? 'mina' : a.startsWith('camioneta') ? 'camionetas' : ['terreno', 'salida', 'registros'].includes(a) ? 'terreno' : ['ajustes', 'personas', 'avisos'].includes(a) ? 'ajustes' : ['control', 'aprobar', 'maestro', 'historial', 'lecturas', 'observaciones', 'vigencias', 'auditoria', 'bitacora', 'trabajadores', 'ficha', 'charlas', 'charla', 'cuadro'].includes(a) ? 'control' : 'inicio';
  for (const k of ['inicio', 'mina', 'camionetas', 'terreno', 'control', 'ajustes']) $('#nav-' + k).toggleAttribute('aria-current', k === cual && !act);
  $('#nav-mina i').textContent = dentro.length || '';
  const una = x => { const suyas = idsDe(x.id), n = docs.filter(d => suyas.includes(d.area)).length; return el('a' + (x.padre ? '.sub' : ''), {href: '#a/' + x.id, 'aria-current': x.id === act ? 'true' : null}, el('span.punto', {style: tono(x)}), el('span', {}, x.nombre), !abierta(x) ? ico('candado') : sinBajar(x.id) ? ico('nube') : n > 0 && el('small', {}, String(n))); };
  const y = $('#nav-areas').scrollTop; $('#nav-areas').replaceChildren(...altas().flatMap(x => [una(x), ...hijos(x.id).map(una)])); $('#nav-areas').scrollTop = y;
}
$('#nav-modo').addEventListener('click', () => cambiarModo());
const quietoYa = matchMedia('(prefers-reduced-motion: reduce)');
const nivel = h => altura((h || '#').slice(1));
function cambiar() { // la carpeta tocada se abre en su pantalla; al volver, se cierra en su lugar
  const antes = previa, dir = nivel(location.hash) >= nivel(antes) ? 'entra' : 'sale';
  if (!document.startViewTransition || quietoYa.matches || document.hidden || enPc()) return pintar();
  document.documentElement.dataset.dir = dir;
  const t = document.startViewTransition(() => { pintar(); const m = /^#a\/(.+)$/.exec(decodeURIComponent(antes || '')); if (m && !ruta()[0]) { const f = [...document.querySelectorAll('.sep')].find(x => x.dataset.area === m[1]); if (f) f.style.viewTransitionName = 'area'; } });
  t.ready.catch(() => {}); t.updateCallbackDone.catch(e => { console.error(e); }); t.finished.catch(() => {}).finally(() => document.querySelectorAll('.sep').forEach(f => f.style.viewTransitionName = ''));
}
addEventListener('scroll', () => { if (previa === location.hash && !document.body.classList.contains('visor')) scrolls[previa] = scrollY; }, {passive: true});
addEventListener('popstate', () => {
  const e = history.state, mio = propio;
  if (!e) { if (espera ? esta(aqui()) === espera.llega : location.hash === pedida) espera ? llegar() : anotarPaso(pila); return; } // otra vez la misma pantalla
  propio = false;
  if (espera) return llegar();
  const p = e.pila || [aqui()], abierta = [$('#escaner'), hoja].find(x => x.open);
  if (abierta && !mio && p.length < pila.length) { // con una ventana abierta, "volver" cierra solo la ventana
    if (abierta.dispatchEvent(new Event('cancel', {cancelable: true})) && abierta.open) abierta.close();
    return saltar(pila.length - p.length, null);
  }
  if (pila.length > 1 && (mio || p.length === pila.length) && esta(aqui()) !== esta(pila.at(-2))) { cerrarSuelta(); anotarPaso(pila.slice(0, -1)); return mostrar(); } // el historial traía una pantalla de más
  pila = p; if (!e.pila) anotarPaso(p); if (location.hash !== pedida) { cerrarSuelta(); mostrar(); }
});
document.addEventListener('click', e => { // tocar la pestaña en la que ya está solo sube al comienzo
  const a = e.target.closest?.('a[href^="#"]'); if (a && a.id !== 'nav-inicio' && esta(a.getAttribute('href').slice(1)) === esta(aqui())) { e.preventDefault(); cerrarSuelta(); scrollTo({top: 0, behavior: 'smooth'}); }
});
addEventListener('hashchange', () => {
  if (history.state) return; // solo pantallas nuevas: las demás las muestra popstate
  if (espera) { espera.luego = aqui(); return; }
  cerrarSuelta();
  const h = aqui(), p = camino(pila, h), sobra = pila.length + 1 - p.length; delete scrolls[location.hash];
  if (sobra > 0) saltar(-sobra, p); else { anotarPaso(p); mostrar(); }
});
$('#nav-inicio').addEventListener('click', e => { q = ''; if (ruta()[0] === '') { e.preventDefault(); pintar(); scrollTo({top: 0, behavior: 'smooth'}); } });
$('#nav-cargar').addEventListener('click', () => puedeEditar() ? hojaCargar() : sincronizar(true));
$('#in-archivos').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; cargar(f, {area: destino}); });
for (const id of ['in-papel', 'in-galeria']) $('#' + id).addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; recibirPapeles(f); });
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
/* ---------- notificaciones al teléfono ---------- */
const AVISOS = [
  ['Camionetas', [['mant', 'Mantención general y filtros', 'Al acercarse el kilometraje y al pasarse. Llega a jefatura y al área de la camioneta.'], ['camdoc', 'Papeles por vencer', 'Revisión técnica, gases, permiso y SOAP. Llega a jefatura.', 'Días de anticipación'], ['cam_sinkm', 'Sin kilometraje reciente', 'Llega a jefatura y al área de la camioneta.', 'Días sin anotar'], ['cam_novedad', 'Novedades y reparaciones', 'Lo que se anota al recibirla o en la bitácora. Llega a jefatura y al área.'], ['cam_hecha', 'Mantención realizada', 'Llega a jefatura.'], ['cam_recibida', 'Cada recepción de turno', 'Son varias al día. Llega a jefatura.']]],
  ['Documentos', [['aprobar', 'Documento espera aprobación', 'Llega a quienes aprueban.'], ['resuelta', 'Aprobado o rechazado', 'Llega a quien lo envió.'], ['leer', 'Nuevo con «Leí y entendí»', 'Llega a quienes deben confirmarlo.'], ['leer_rec', 'Recordar lecturas pendientes', 'Una vez por documento, a quien no ha confirmado.', 'Días sin confirmar'], ['aprobar_rec', 'Recordar aprobaciones pendientes', 'Llega a quienes aprueban.', 'Días esperando'], ['doc_nuevo', 'Todo documento nuevo o actualizado', 'Llega a quienes ven esa área.'], ['doc_vence', 'Documentos por vencer', 'Llega a jefatura y a quienes suben documentos.', 'Días de anticipación'], ['observacion', 'Observación desde terreno', 'Llega a quienes suben o aprueban documentos.'], ['obs_resp', 'Respuesta a una observación', 'Llega a quien la hizo.']]],
  ['Mina y terreno', [['mina_horas', 'Muchas horas marcado dentro', 'Puede ser una salida sin marcar. Llega a jefatura. No reemplaza el control de emergencia.', 'Horas dentro'], ['mina_mov', 'Cada entrada y salida', 'Son muchas al día. Llega a jefatura.'], ['registro', 'Registro de terreno subido', 'ARO, check list y otros. Llega a jefatura.']]],
  ['Personas e instrumentos', [['vig_persona', 'Licencias, cursos y exámenes por vencer', 'Cada persona recibe lo suyo. A jefatura le llega el nombre, sin decir qué vence.', 'Días de anticipación'], ['vig_instr', 'Instrumentos por vencer', 'Llega a jefatura y a quienes suben documentos.', 'Días de anticipación'], ['cuenta', 'Cuenta por activar', 'Llega al encargado de la app.']]]];
const puedeAvisos = 'serviceWorker' in navigator && 'PushManager' in self && 'Notification' in self, dioPermiso = () => puedeAvisos && Notification.permission === 'granted'; let sin34 = false;
const conAvisos = () => CON && !sin34 && (aj.avisosC || []).length > 0, avisosPuestos = () => dioPermiso() && !!aj.avisosOn;
const pedirAvisos = async j => { try { return await pedir('/functions/v1/avisos', {metodo: 'POST', json: j}); } catch (e) { if (e.estado === 404) throw new ErrApi('Falta crear la función «avisos» en Supabase.', 404); if (e.estado === 401) throw new ErrApi('En Supabase, abre la función «avisos» y desactiva «Verify JWT».', 401); throw e; } };
const porQueAviso = e => sinRed(e) ? 'Necesitas internet.' : faltaTabla(e) && !/función/.test(e.message) ? 'Falta ejecutar supabase_v3.4.sql en Supabase.' : e instanceof ErrApi ? e.message : 'El teléfono no pudo registrarse. Revisa internet y vuelve a intentarlo.';
const suscrito = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
const esteEquipo = () => { const u = navigator.userAgent, n = /Firefox|FxiOS/.test(u) ? 'Firefox' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Edg/.test(u) ? 'Edge' : /Chrome|CriOS/.test(u) ? 'Chrome' : 'Safari'; return `${n} en ${esIOS ? 'iPhone' : /Android/.test(u) ? 'Android' : 'computador'}`; };
async function registrarEquipo() { // deja este teléfono anotado a nombre de quien tiene la sesión
  const llave = aj.avisosLlave || (await pedirAvisos({accion: 'llave'})).llave; if (llave !== aj.avisosLlave) await ajustar('avisosLlave', llave);
  const k = Uint8Array.from(atob(llave.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)), g = (await navigator.serviceWorker.ready).pushManager; let x = await g.getSubscription();
  if (x?.options?.applicationServerKey && new Uint8Array(x.options.applicationServerKey).join() !== k.join()) { await x.unsubscribe(); x = null; }
  x ||= await g.subscribe({userVisibleOnly: true, applicationServerKey: k}); const j = x.toJSON();
  await pedir('/rest/v1/rpc/push_alta', {metodo: 'POST', json: {p_endpoint: x.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_equipo: esteEquipo()}}); const vieja = aj.avisosOn?.e; if (vieja && vieja !== x.endpoint) await pedir('/rest/v1/rpc/push_baja', {metodo: 'POST', json: {p_endpoint: vieja}}).catch(console.warn); await ajustar('avisosOn', {e: x.endpoint, t: Date.now()});
}
async function ponerAvisos(b) {
  const p = Notification.requestPermission(); b && (b.disabled = true); // el permiso se pide apenas se toca el botón: iPhone lo exige así
  try { if (await p !== 'granted') { pintar(); return avisar('No se dio el permiso. Puedes cambiarlo en los ajustes del teléfono.', null, null, 7000); } avisar('Activando…', null, null, 0); await registrarEquipo(); quieto(); avisar('Notificaciones activadas', 'Probar', probarAviso, 9000); }
  catch (e) { console.warn(e); b && (b.disabled = false); avisar(porQueAviso(e), null, null, 9000); }
}
async function quitarAvisos() {
  if (!puedeAvisos || !aj.avisosOn) return; const e = aj.avisosOn.e; await ajustar('avisosOn', undefined);
  if (navigator.onLine) await pedir('/rest/v1/rpc/push_baja', {metodo: 'POST', json: {p_endpoint: e}}).catch(console.warn); await (await suscrito())?.unsubscribe();
}
async function probarAviso() { try { await pedir('/rest/v1/rpc/push_prueba', {metodo: 'POST', json: {p_endpoint: aj.avisosOn?.e || ''}}); avisar('Enviada. Debería llegar en unos segundos.', null, null, 6000); pedirAvisos({accion: 'enviar'}).catch(e => avisar(porQueAviso(e), null, null, 9000)); } catch (e) { avisar(porQueAviso(e), null, null, 8000); } }
async function sincronizarAvisos() { // qué avisos hay, y que este teléfono siga anotado aunque el navegador le cambie la dirección
  const antes = conAvisos(); try { await ajustar('avisosC', await pedir('/rest/v1/avisos_config?select=*&order=orden')); sin34 = false; } catch (e) { if (!faltaTabla(e)) throw e; sin34 = true; if (aj.avisosC) await ajustar('avisosC', undefined); }
  if (conAvisos() && avisosPuestos()) { const x = await suscrito(); if (!x || x.endpoint !== aj.avisosOn.e || Date.now() - aj.avisosOn.t > 6048e5) await registrarEquipo(); }
  if (antes !== conAvisos() && ['', 'ajustes'].includes(ruta()[0]) && !hoja.open && !q) quieto();
}
const invitaAvisos = () => conAvisos() && puedeAvisos && Notification.permission === 'default' && !aj.avisosNo && el('div.invita', {}, el('b', {}, 'Recibe avisos en este teléfono'), el('p', {}, puedeEditar() || esJef() || esAdmin() ? 'Mantenciones, documentos por aprobar y vencimientos, aunque la app esté cerrada.' : 'Documentos por confirmar y mantenciones de tu camioneta, aunque la app esté cerrada.'),
  el('div.fila', {}, el('button.btn.pri', {onclick: e => ponerAvisos(e.currentTarget)}, 'Activar'), el('button.btn', {onclick: async () => { await ajustar('avisosNo', true); quieto(); avisar('Puedes activarlas en Ajustes'); }}, 'Ahora no')));
function seccionAvisos() {
  if (sin34) return esAdmin() && [el('h2', {}, 'Notificaciones'), el('p.mal', {}, 'Falta ejecutar supabase_v3.4.sql en Supabase.')]; if (!conAvisos()) return null; const tel = enPc() ? 'este equipo' : 'este teléfono';
  return [el('h2', {}, 'Notificaciones'), ...(!puedeAvisos ? [el('p.sec', {}, esIOS ? 'En iPhone se necesita iOS 16.4 o superior y tener la app en la pantalla de inicio: en Safari toca Compartir y luego «Agregar a inicio». Ábrela desde ahí y actívalas aquí.' : 'Este navegador no permite notificaciones. Prueba con Chrome o Firefox.')]
    : Notification.permission === 'denied' ? [el('p', {}, `Están bloqueadas en ${tel}. Para permitirlas, abre los ajustes del teléfono, busca esta app o tu navegador, entra a Notificaciones y actívalas. Después vuelve aquí.`)]
    : avisosPuestos() ? [el('p', {}, `Activas en ${tel}.`), el('div.pila', {}, el('button.btn', {onclick: probarAviso}, 'Enviar prueba'), el('button.btn', {onclick: async e => { e.currentTarget.disabled = true; await quitarAvisos().catch(console.warn); quieto(); avisar('Notificaciones desactivadas'); }}, `Desactivar en ${tel}`))]
    : [el('p.sec', {}, 'Llegan aunque la app esté cerrada. Se activan en cada teléfono por separado.'), el('button.btn.pri.todo', {onclick: e => ponerAvisos(e.currentTarget)}, `Activar en ${tel}`)]),
    esAdmin() && el('a.btn.todo', {href: '#avisos', style: {'margin-top': '10px'}}, 'Elegir qué se avisa')];
}
async function vAvisos() { // administración decide qué avisos existen
  if (!CON || !esAdmin()) return ir('', true); const c = el('div', {}, el('p.sec', {}, 'Cargando…')); vista.append(el('div.banda', {}, cabecera('Notificaciones')), c); let e;
  try { await sincronizarAvisos(); if (sin34) throw new ErrApi('Falta ejecutar supabase_v3.4.sql en Supabase.'); e = await pedir('/rest/v1/rpc/avisos_estado', {metodo: 'POST', json: {}}); } catch (x) { console.warn(x); return c.replaceChildren(el('p.mal', {}, porQueAviso(x))); }
  let falta = ''; if (!e.funcion) try { await pedirAvisos({accion: 'llave'}); } catch (x) { falta = porQueAviso(x); } if (ruta()[0] !== 'avisos') return;
  const de = Object.fromEntries(aj.avisosC.map(x => [x.tipo, x])), nombre = Object.fromEntries(AVISOS.flatMap(g => g[1].map(x => [x[0], x[1]])));
  const poner = async (t, j, deshacer) => { try { const f = await pedir('/rest/v1/avisos_config?tipo=eq.' + t, {metodo: 'PATCH', json: j, cab: {Prefer: 'return=representation'}}); if (!f?.length) throw new ErrApi('No tienes permiso para cambiarlo.'); Object.assign(de[t], j); await ajustar('avisosC', aj.avisosC); avisar('activo' in j ? j.activo ? 'Aviso encendido' : 'Aviso apagado' : 'Guardado'); } catch (x) { console.warn(x); deshacer(); avisar(porQueAviso(x), null, null, 7000); } };
  const fila = ([t, n, d, u]) => { const x = de[t]; if (!x) return null; const num = u && el('input', {type: 'number', inputmode: 'numeric', min: 1, max: 365, value: x.valor, onchange: () => { const k = Math.round(+num.value); if (!(k >= 1 && k <= 365)) { num.value = x.valor; return avisar('Usa un número entre 1 y 365'); } num.value = k; const a = x.valor; poner(t, {valor: k}, () => { num.value = a; }); }}), aj1 = u && el('label.cuanto', {hidden: !x.activo}, el('span', {}, u), num);
    const ck = el('input', {type: 'checkbox', checked: x.activo, onchange: () => { const v = ck.checked; if (aj1) aj1.hidden = !v; poner(t, {activo: v}, () => { ck.checked = !v; if (aj1) aj1.hidden = v; }); }}); return el('li', {}, el('label.op', {}, ck, el('span', {}, n, el('span.sec', {}, d))), aj1); };
  const p = e.personas || [], ul = e.ultimos || [];
  c.replaceChildren(...[falta && el('p.mal', {}, falta), !e.programado && el('p.mal', {}, 'El envío automático no está programado. Vuelve a ejecutar supabase_v3.4.sql.'), el('p', {}, 'Lo que marques aquí vale para todos. Cada persona decide si activa las notificaciones en su teléfono. Donde dice jefatura, también llega al encargado de la app.'),
    AVISOS.map(([g, l]) => [el('h2', {}, g), el('ul.avs', {}, l.map(fila))]),
    el('h2', {}, 'Quiénes las tienen activas'), el('p', {}, p.length ? `${p.length} de ${e.activas} personas: ${p.join(', ')}.` : 'Nadie todavía. Se activan en Ajustes, en cada teléfono.'),
    el('h2', {}, 'Últimos envíos'), ul.length ? el('ul.envios', {}, ul.map(x => el('li', {}, el('b', {}, x.titulo), el('span.sec', {}, `${nombre[x.tipo] || 'Prueba'}, ${momento(x.creado)}`), el('span.sec' + (x.enviado && !x.ok ? '.porv' : ''), {}, !x.enviado ? 'En espera' : x.ok ? `Entregado en ${x.ok} ${x.ok === 1 ? 'equipo' : 'equipos'}` + (x.mal ? `, ${x.mal} sin respuesta` : '') : 'No llegó a ningún equipo')))) : el('p.sec', {}, 'Todavía no se ha enviado ninguno.')].flat(9).filter(Boolean));
}
async function abrirAviso(r) { // al tocar una notificación
  if (typeof r !== 'string' || !/^[a-z]*(\/[\w-]{1,80})?$/i.test(r) || !CON || sinAcceso()) return; const [a, b] = r.split('/'), falta = () => a === 'd' ? !docs.some(d => d.id === b) : a === 'camioneta' ? !laCam(b) : false; if (hoja.open) { if (hoja.dataset.fija) return; cerrarHoja(); }
  if (falta() && navigator.onLine) { avisar('Buscando…', null, null, 0); try { if (a === 'camioneta') await sincronizarFlota(); else { for (let i = 0; sinc.va && i < 80; i++) await new Promise(k => setTimeout(k, 250)); if (falta()) await sincronizar(); for (let i = 0; sinc.va && i < 80; i++) await new Promise(k => setTimeout(k, 250)); } } catch (e) { console.warn(e); } aviso.hidden = true; }
  if (falta()) { ir(a === 'camioneta' ? 'camionetas' : ''); return avisar(navigator.onLine ? 'Ese documento no está descargado en este teléfono.' : 'Necesitas internet para abrirlo.', null, null, 6000); }
  ir(r); if (navigator.onLine) { sincronizar(); if (a.startsWith('camioneta')) flotaCallada(); }
}
async function recibirCompartidos() {
  const c = await caches.open('carpeta-terreno-compartido'), fs = [];
  for (const k of await c.keys()) { const r = await c.match(k); fs.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-nombre') || 'Archivo'), {type: r.headers.get('content-type') || ''})); }
  const ar = sessionStorage.getItem('cargaArea') || ''; sessionStorage.removeItem('cargaArea'); if (fs.length && !(CON && sinAcceso())) { await cargar(fs, ar ? {area: ar} : undefined); for (const k of await c.keys()) await c.delete(k); }
}
const compartido = new URLSearchParams(location.search).has('compartido');
const desdeAviso = new URLSearchParams(location.search).get('ir'); if (compartido || desdeAviso !== null) history.replaceState(null, '', location.pathname);
if (history.state?.pila) pila = history.state.pila; else anotarPaso([aqui()]);
pedida = location.hash;
pintar();
if (window.caches) recibirCompartidos().catch(console.warn);
if (CON) {
  const cada = () => alDiaMina() && (colaMina().length || ['', 'mina'].includes(ruta()[0])) ? sincronizarMina().catch(e => sinRed(e) || console.warn(e)) : !document.hidden && ruta()[0] === 'mina' && repintarMina();
  addEventListener('online', () => colaFlota().length && alDiaMina() && flotaCallada());
  setInterval(cada, 6e4); setInterval(() => colaMina().length && alDiaMina() && cada(), 15e3); addEventListener('online', cada); document.addEventListener('visibilitychange', () => !document.hidden && cada());
}
if (CON) { sincronizar(); addEventListener('online', () => sincronizar()); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ultimoIntento > 6e4) sincronizar(); }); }
if (CON && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && typeof e.data.ir === 'string') abrirAviso(e.data.ir); }); if (desdeAviso !== null) setTimeout(() => abrirAviso(desdeAviso), 0);
  const cada = () => navigator.onLine && ses?.perfil?.activo && !sinAcceso() && sincronizarAvisos().catch(e => sinRed(e) || console.warn(e)); setTimeout(cada, 2500); setInterval(cada, 36e5); addEventListener('online', cada);
}

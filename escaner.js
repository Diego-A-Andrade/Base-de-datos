// Convierte la foto de un papel en una página limpia y arma el PDF. Todo ocurre en el teléfono.
export async function abrirFoto(archivo) {
  const b = await createImageBitmap(archivo, {imageOrientation: 'from-image'}), k = Math.min(1, 2600 / Math.max(b.width, b.height)), c = lienzo(Math.round(b.width * k), Math.round(b.height * k));
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return c;
}
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Busca la hoja: la zona clara más grande. Devuelve 4 esquinas (0 a 1) o un marco por defecto.
export function esquinas(foto) {
  const m = 0.03, defecto = [[m, m], [1 - m, m], [1 - m, 1 - m], [m, 1 - m]], k = 220 / Math.max(foto.width, foto.height), w = Math.round(foto.width * k), h = Math.round(foto.height * k), c = lienzo(w, h), g = c.getContext('2d', {willReadFrequently: true});
  g.filter = 'blur(1.5px)'; g.drawImage(foto, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, L = new Uint8Array(w * h), H = new Array(256).fill(0);
  for (let i = 0; i < L.length; i++) { L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; H[L[i]]++; }
  let sum = 0; H.forEach((n, i) => sum += n * i); let sb = 0, wb = 0, mejor = 0, u = 128; // umbral de Otsu
  for (let i = 0; i < 256; i++) { wb += H[i]; if (!wb) continue; const wf = L.length - wb; if (!wf) break; sb += i * H[i]; const v = wb * wf * (sb / wb - (sum - sb) / wf) ** 2; if (v > mejor) { mejor = v; u = i; } }
  const visto = new Uint8Array(L.length); let zona = null;
  for (let s = 0; s < L.length; s++) {
    if (visto[s] || L[s] <= u) continue; const pila = [s]; visto[s] = 1; let n = 0; const e = [[1e9], [-1e9], [-1e9], [1e9]]; // x+y mín, x-y máx, x+y máx, x-y mín
    while (pila.length) { const p = pila.pop(), x = p % w, y = p / w | 0; n++;
      if (x + y < e[0][0]) e[0] = [x + y, x, y]; if (x - y > e[1][0]) e[1] = [x - y, x, y]; if (x + y > e[2][0]) e[2] = [x + y, x, y]; if (x - y < e[3][0]) e[3] = [x - y, x, y];
      for (const q of [x > 0 && p - 1, x < w - 1 && p + 1, y > 0 && p - w, y < h - 1 && p + w]) if (q !== false && !visto[q] && L[q] > u) { visto[q] = 1; pila.push(q); } }
    if (!zona || n > zona.n) zona = {n, e};
  }
  if (!zona) return defecto;
  const p = zona.e.map(([, x, y]) => [x / w, y / h]), area = Math.abs(p.reduce((a, [x, y], i) => { const [x2, y2] = p[(i + 1) % 4]; return a + x * y2 - x2 * y; }, 0)) / 2;
  return area > .2 && area < .97 && zona.n / L.length > area * .72 ? p : defecto;
}

function homografia(q, w, h) { // lleva el rectángulo w×h a los puntos q
  const o = [[0, 0], [w, 0], [w, h], [0, h]], A = [];
  o.forEach(([x, y], i) => { const [u, v] = q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let i = 0; i < 8; i++) { let p = i; for (let j = i + 1; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 9; k++) A[j][k] -= f * A[i][k]; } }
  return A.map((r, i) => r[8] / r[i]);
}
export function enderezar(foto, esq, limpiar = true, max = 1700) {
  const q = esq.map(([x, y]) => [x * (foto.width - 1), y * (foto.height - 1)]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let w = Math.max(dist(q[0], q[1]), dist(q[3], q[2])), h = Math.max(dist(q[0], q[3]), dist(q[1], q[2])); const k = Math.min(1.3, max / Math.max(w, h)); w = Math.max(40, Math.round(w * k)); h = Math.max(40, Math.round(h * k));
  const H = homografia(q, w, h), S = foto.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, foto.width, foto.height).data, W = foto.width, HH = foto.height, sal = lienzo(w, h), g = sal.getContext('2d'), out = g.createImageData(w, h), D = out.data;
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
    const z = H[6] * x + H[7] * y + 1, u = Math.min(W - 2, Math.max(0, (H[0] * x + H[1] * y + H[2]) / z)), v = Math.min(HH - 2, Math.max(0, (H[3] * x + H[4] * y + H[5]) / z)), x0 = u | 0, y0 = v | 0, a = u - x0, b = v - y0, i = (y0 * W + x0) * 4, j = i + W * 4;
    for (let c = 0; c < 3; c++) D[o + c] = (S[i + c] * (1 - a) + S[i + 4 + c] * a) * (1 - b) + (S[j + c] * (1 - a) + S[j + 4 + c] * a) * b; D[o + 3] = 255;
  }
  if (limpiar) blanquear(D, w, h);
  g.putImageData(out, 0, 0); return sal;
}
// Quita sombras y luz pareja de la lámpara: divide por la luz del papel alrededor. Conserva el color de lápices y timbres.
function blanquear(D, w, h) {
  const T = 24, gw = Math.ceil(w / T), gh = Math.ceil(h / T); let F = new Float32Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const v = []; for (let y = gy * T; y < Math.min(h, gy * T + T); y += 3) for (let x = gx * T; x < Math.min(w, gx * T + T); x += 3) { const i = (y * w + x) * 4; v.push(D[i] * .3 + D[i + 1] * .59 + D[i + 2] * .11); } v.sort((a, b) => a - b); F[gy * gw + gx] = v[v.length * .85 | 0]; }
  for (const op of ['max', 'media', 'media']) { const N = new Float32Array(F.length); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let m = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue; const v = F[Y * gw + X]; if (op === 'max') m = Math.max(m, v); else { m += v; n++; } } N[y * gw + x] = op === 'max' ? m : m / n; } F = N; }
  const tono = [0, 0, 0]; let nt = 0; // color de la luz sobre el papel, para que quede blanco y no amarillento
  for (let y = 0; y < h; y += 7) for (let x = 0; x < w; x += 7) { const f = F[(y / T | 0) * gw + (x / T | 0)], i = (y * w + x) * 4; if (D[i] * .3 + D[i + 1] * .59 + D[i + 2] * .11 > f * .9) { for (let c = 0; c < 3; c++) tono[c] += D[i + c] / f; nt++; } }
  for (let c = 0; c < 3; c++) tono[c] = nt ? Math.min(1.35, Math.max(.65, tono[c] / nt)) : 1;
  for (let y = 0; y < h; y++) { const fy = Math.min(gh - 1, Math.max(0, y / T - .5)), y0 = fy | 0, y1 = Math.min(gh - 1, y0 + 1), b = fy - y0;
    for (let x = 0; x < w; x++) { const fx = Math.min(gw - 1, Math.max(0, x / T - .5)), x0 = fx | 0, x1 = Math.min(gw - 1, x0 + 1), a = fx - x0, f = Math.max(28, (F[y0 * gw + x0] * (1 - a) + F[y0 * gw + x1] * a) * (1 - b) + (F[y1 * gw + x0] * (1 - a) + F[y1 * gw + x1] * a) * b), i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) { const r = (D[i + c] / (f * tono[c]) - .3) / .6; D[i + c] = r <= 0 ? 0 : r >= 1 ? 255 : 255 * r; } } }
}
export const aJpeg = (c, q = .62) => new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('No se pudo guardar la página')), 'image/jpeg', q));
export function miniatura(c) { const k = 150 / c.width, m = lienzo(150, Math.min(220, Math.round(c.height * k))); m.getContext('2d').drawImage(c, 0, 0, 150, c.height * k); return m.toDataURL('image/jpeg', .7); }

export async function hacerPdf(paginas, pie, titulo) { // paginas: [{blob JPEG, w, h}]
  const L = s => Uint8Array.from([...s].map(c => c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 45)), esc = s => s.normalize('NFC').replace(/[\\()]/g, '\\$&').replace(/[\r\n]+/g, ' '), out = [], pos = []; let off = 0;
  const pon = x => { const b = typeof x === 'string' ? L(x) : x; out.push(b); off += b.length; }, obj = (n, ...x) => { pos[n] = off; pon(n + ' 0 obj\n'); x.forEach(pon); pon('\nendobj\n'); };
  pon('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'); const N = paginas.length;
  obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${paginas.map((_, i) => 5 + i * 3 + ' 0 R').join(' ')}]>>`); obj(3, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'); obj(4, `<</Title(${esc(titulo)})/Producer(Control Documental WF)>>`);
  for (const [i, p] of paginas.entries()) {
    const [W, H] = p.w > p.h ? [842, 595] : [595, 842], j = new Uint8Array(await p.blob.arrayBuffer()), k = Math.min(W / p.w, (H - 22) / p.h), w = p.w * k, h = p.h * k, s = L(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((W - w) / 2).toFixed(2)} ${(22 + (H - 22 - h) / 2).toFixed(2)} cm /I Do Q\nBT /F 8 Tf .35 g 18 8 Td (${esc(pie + (N > 1 ? `   Página ${i + 1} de ${N}` : ''))}) Tj ET`), n = 5 + i * 3;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${n + 1} 0 R>>/Font<</F 3 0 R>>>>/Contents ${n + 2} 0 R>>`);
    obj(n + 1, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`, j, '\nendstream');
    obj(n + 2, `<</Length ${s.length}>>stream\n`, s, '\nendstream');
  }
  const x = off, T = 5 + N * 3; pon(`xref\n0 ${T}\n0000000000 65535 f \n`); for (let i = 1; i < T; i++) pon(String(pos[i]).padStart(10, '0') + ' 00000 n \n'); pon(`trailer<</Size ${T}/Root 1 0 R/Info 4 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(out, {type: 'application/pdf'});
}

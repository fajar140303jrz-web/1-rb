// builds web/toon.js (figures) and web/ucap.js (lip sync). node build.mjs
import fs from 'node:fs'; import m from 'node:module';
const edit = (t, list) => { for (const [a, b] of list) { const n = t.split(a).length - 1; if (n !== 1) throw new Error(`${n} matches for ${a.slice(0, 90)}`); t = t.replace(a, () => b); } return t; };
let c = fs.readFileSync('web/cast.js', 'utf8');
c = edit(c, [
  ['export const CAST = {\n', `export const CAST = {
  istri: { shoe: "#ff7a9a", dress: "#12907f", dots: ["#fff0d0", "#ffd257", "#ff9f8f"], hair: "#2b1a2c", sanggul: 1, skin: "#f2bf95" },
`],
  ['export const POSE = {\n', `export const POSE = {
  corong: [30, 4, 20, -40, 1], corongL: [26, 0, 6, -30, 1], peluk: [24, 34, -8, 22, 1], tepis: [32, -6, 58, -40, 1], angkat: [30, -30, 40, -86, 0], pasrah: [28, 34, 50, 34, 1], dada: [22, 34, -10, 18, 1], suap: [28, 14, 8, -30, 1], santun: [22, 36, -8, 34, 1],
  silang1: [24, 34, -30, 26, 1], silang2: [24, 40, -26, 38, 1], sandar: [34, -14, 14, -58, 0], piring: [24, 34, 26, 18, 1], tolak: [30, 8, 52, -28, 1], jidat: [28, -4, 6, -58, 1], tulis: [22, 34, -6, 14, 1], nota: [24, 34, 8, 18, 1], senterU: [28, 16, 52, -14, 1], senterD: [26, 26, 44, 16, 1], buang: [32, 12, 60, -12, 1], meja: [26, 34, 6, 38, 1],
`],
  ['if (dress) p.band(pts, O.bun ? skin :', 'if (dress) p.band(pts, O.bun || O.sanggul ? skin :'],
  // hair of Pak Budi's wife: a bun and a smooth fringe
  ['  if (O.bun) { p.ell(cx + 4 * u, hc - H.b * 1.2,', `  if (O.sanggul) { p.ell(cx + 10 * u, hc - H.b * 1.16, 25 * u, 21 * u, O.hair, ow * 0.9); p.arc(cx + 10 * u, hc - H.b * 1.18, 13 * u, 10 * u, 200, 430, 2.2 * u, "#6a4a68"); p.band([[cx - 14 * u, hc - H.b * 1.14], [cx + 32 * u, hc - H.b * 0.98]], "#ff7a9a", 5 * u, 1.8 * u, "round"); p.poly(blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.1, b: H.b * 1.08 }), O.hair, ow * 0.9); }
  if (O.bun) { p.ell(cx + 4 * u, hc - H.b * 1.2,`],
  ['    if (O.hair) { const hb = blobPts(', '    if (O.hair && !O.sanggul) { const hb = blobPts('],
  ['    if (O.hair) { // curly mop', `    if (O.sanggul) { const y1 = hc - 0.1 * H.b, k = 6 * u * facing; const f1 = smoothPts([[cx - H.a * 1.06, y1 + 16 * u], [cx - H.a * 1.04, hc - 0.62 * H.b], [cx - H.a * 0.6, hc - 1.04 * H.b], [cx, hc - 1.12 * H.b], [cx + H.a * 0.6, hc - 1.04 * H.b], [cx + H.a * 1.04, hc - 0.62 * H.b], [cx + H.a * 1.06, y1 + 16 * u], [cx + H.a * 0.9, y1 - 4 * u], [cx + H.a * 0.62, hc - 0.44 * H.b], [cx + 0.12 * H.a + k, hc - 0.7 * H.b], [cx - 0.2 * H.a + k, hc - 0.5 * H.b], [cx - H.a * 0.78, hc - 0.3 * H.b]], 7);
      p.gradFill(f1, "#4a2f4c", O.hair, light); p.poly(f1, null, ow * 0.62); p.stroke(curve([cx + 0.12 * H.a + k, hc - 0.7 * H.b], [cx + 0.3 * H.a, hc - 0.92 * H.b], [cx + 0.16 * H.a, hc - 1.08 * H.b]), 2 * u, "#6a4a68"); p.stroke(ellPts(cx - 18 * u, hc - 0.8 * H.b, 0.34 * H.a, 0.14 * H.b, 195, 290, 0, 12), 3.2 * u, "#ffffff44"); for (const s of [-1, 1]) p.ell(cx + s * 1.02 * H.a, hc + 0.26 * H.b, 3.6 * u, 4.4 * u, "#ffd257", 1.6 * u); }
    if (O.hair && !O.sanggul) { // curly mop`],
  ['  else if (kind === "sapu") {', `  else if (kind === "sate") { sateP(p, hx + side * 4 * u, hy - 8 * u, u); }
  else if (kind === "tusukp") { sateP(p, hx + side * 4 * u, hy - 8 * u, u, 1); }
  else if (kind === "tusuk1") { p.band([[hx - 3 * u, hy + 12 * u], [hx + 6 * u, hy - 62 * u]], "#e8b878", 3.4 * u, 1.6 * u, "round"); }
  else if (kind === "sate1") { p.band([[hx - 3 * u, hy + 14 * u], [hx + 6 * u, hy - 66 * u]], "#e8b878", 3.2 * u, 1.6 * u, "round"); for (let i = 0; i < 4; i++) p.poly(smoothPts([[hx - 7 * u + i * 1.6 * u, hy - 14 * u - i * 12 * u], [hx + 8 * u + i * 1.6 * u, hy - 16 * u - i * 12 * u], [hx + 9 * u + i * 1.6 * u, hy - 25 * u - i * 12 * u], [hx - 6 * u + i * 1.6 * u, hy - 24 * u - i * 12 * u]], 4), i % 2 ? "#a4501f" : "#8a3f1a", 2 * u); }
  else if (kind === "tisu") { p.poly(smoothPts([[hx - 16 * u, hy - 14 * u], [hx - 2 * u, hy - 24 * u], [hx + 14 * u, hy - 16 * u], [hx + 17 * u, hy + 2 * u], [hx + 3 * u, hy + 12 * u], [hx - 13 * u, hy + 6 * u]], 5), "#fffdf6", 2.2 * u); p.stroke([[hx - 8 * u, hy - 10 * u], [hx + 2 * u, hy - 2 * u], [hx + 9 * u, hy - 8 * u]], 1.8 * u, "#c9c2cf"); }
  else if (kind === "irus") { p.band([[hx, hy + 14 * u], [hx, hy - 46 * u]], "#8a5a3a", 5 * u, 2 * u, "round"); p.ell(hx, hy - 58 * u, 15 * u, 13 * u, "#c98a52", 2.4 * u); p.ell(hx, hy - 60 * u, 10 * u, 8 * u, "#8a5630", 0); }
  else if (kind === "buku") { p.poly(rrect(hx - 21 * u, hy - 46 * u, hx + 21 * u, hy + 10 * u, 3 * u), "#c4332b", 2.8 * u); p.poly(rrect(hx - 17 * u, hy - 41 * u, hx + 17 * u, hy + 5 * u, 1 * u), "#fffaf0", 1.6 * u); for (let i = 0; i < 5; i++) p.stroke([[hx - 12 * u, hy - 32 * u + i * 7.4 * u], [hx + (i % 2 ? 5 : 12) * u, hy - 32 * u + i * 7.4 * u]], 2 * u, "#8f98ad"); }
  else if (kind === "pena") { p.band([[hx - 3 * u, hy + 5 * u], [hx - 15 * u, hy + 24 * u]], "#2f6fe0", 5 * u, 1.8 * u, "round"); }
  else if (kind === "kopi") { p.poly([[hx - 12 * u, hy - 26 * u], [hx + 12 * u, hy - 26 * u], [hx + 9 * u, hy + 4 * u], [hx - 9 * u, hy + 4 * u]], "#eaf6ff", 2.4 * u); p.poly([[hx - 11 * u, hy - 19 * u], [hx + 11 * u, hy - 19 * u], [hx + 8.6 * u, hy + 2 * u], [hx - 8.6 * u, hy + 2 * u]], "#5a2f1c", 0); p.stroke([[hx - 6 * u, hy - 16 * u], [hx - 5 * u, hy - 4 * u]], 2 * u, "#a8683e"); }
  else if (kind === "sapu") {`],
  ['const heldProp =', `/** plate of sate on a banana leaf, in the hand. bare = skewers only */
export const sateP = (p, x, y, u, bare = 0) => { p.ell(x, y + 4 * u, 47 * u, 13 * u, "#f7f1e6", 2.8 * u); p.ell(x, y + 2 * u, 37 * u, 9 * u, "#4fa84a", 2 * u); for (let i = 0; i < 6; i++) { const a = -0.62 + i * 0.25, bx = x - 30 * u + i * 7 * u, by = y + 1 * u, L = 60 * u, X = (t) => bx + Math.sin(a) * L * t + 10 * u * t, Y = (t) => by - Math.cos(a) * L * t * 0.72; p.band([[bx, by], [X(1.05), Y(1.05)]], "#e8b878", 2.6 * u, 1.4 * u, "round"); if (!bare) for (let k = 0; k < 4; k++) p.ell(X(0.26 + k * 0.2), Y(0.26 + k * 0.2), 6.4 * u, 5.4 * u, k % 2 ? "#a8521f" : "#8a3f1a", 1.8 * u); } if (!bare) p.ell(x + 22 * u, y + 1 * u, 13 * u, 5 * u, "#c97a34", 1.8 * u); };
const heldProp =`],
]);
// brighter wide mouth when a figure speaks loudly: teeth and tongue are in bicara() already
c += `
/** a dish or thing drawn flat for a card */
export const hatiP = (p, col = "#ff5c8a") => { p.poly(smoothPts([[300, 760], [90, 560], [60, 420], [140, 310], [240, 320], [300, 420], [360, 320], [460, 310], [540, 420], [510, 560]], 6), col, 26); p.stroke([[150, 440], [180, 380], [230, 370]], 22, "#ffffffaa"); };
export const mataP = (p, blink) => { for (const s of [-1, 1]) { if (blink > 0.5) p.stroke([[300 + s * 74 - 36, 500], [300 + s * 74 + 36, 500]], 16); else { p.ell(300 + s * 74, 500, 52, 58, "#fff8e8", 14); p.ell(300 + s * 74 + 8, 508, 20, 24, "#1b1226", 0); } } };
export const tetesK = (p) => p.poly(smoothPts([[300, 300], [380, 520], [360, 640], [300, 680], [240, 640], [220, 520]], 5), "#8fdcff", 22);
export const asap = (p, k) => { const g = p.g; g.save(); g.globalAlpha = 0.5 * Math.max(0, 1 - k); const q = g.createRadialGradient(300, 500, 20, 300, 500, 280); q.addColorStop(0, "rgba(255,246,232,.9)"); q.addColorStop(0.55, "rgba(255,240,222,.45)"); q.addColorStop(1, "rgba(255,240,222,0)"); g.fillStyle = q; g.fillRect(0, 200, 600, 600); g.restore(); };
`;
fs.writeFileSync('web/toon.js', m.stripTypeScriptTypes(fs.readFileSync('work/toon.ts', 'utf8')) + '\n' + c);

// ---------- lip sync ----------
const words = JSON.parse(fs.readFileSync('work/kata.json', 'utf8').replace(/^\uFEFF/, '')).segments.flatMap((s) => s.words).filter((w) => w.text.trim());
if (process.argv[2] === 'kata') { console.log(words.map((w, i) => `${i}:${w.text}@${w.start_time}`).join(' ')); process.exit(0); }
const D = JSON.parse(fs.readFileSync('work/dialog.json', 'utf8'));
const bersih = (t) => t.toLowerCase().replace(/[^a-z]/g, '');
const V = { a: [11.5, 17, 2.2], e: [11.5, 10, 2], i: [13, 6.5, 2], o: [7.5, 14, 2.2], u: [5.5, 9, 2] }, tutup = [8, 0, 1.1], bibir = [9.5, 2.5, 0.9], lidah = [10, 5, 0.8], bulat = [6, 5, 0.9];
const bunyi = (w) => { const s = { rt: 'erte' }[w] || w, o = []; for (let i = 0; i < s.length; i++) { const d = s.slice(i, i + 2); if (d === 'ng' || d === 'ny' || d === 'kh' || d === 'sy') { o.push(lidah); i++; continue; } const k = s[i]; o.push(V[k] || ('mbp'.includes(k) ? tutup : 'fv'.includes(k) ? bibir : k === 'w' ? bulat : k === 'h' ? [10, 7, 0.6] : lidah)); } return o; };
const out = [], r = (x) => Math.round(x * 100) / 100;
for (const [who, a, b, k, ta, tb] of D) {
  if (bersih(words[a].text) !== ta || bersih(words[b].text) !== tb) throw new Error(`word index: ${words[a].text} / ${words[b].text}`);
  const keys = [[r(words[a].start_time * 30 - 2.5), 8, 0]];
  for (let i = a; i <= b; i++) { const s = words[i].start_time * 30, e = words[i].end_time * 30, ph = bunyi(bersih(words[i].text)), n = ph.reduce((x, y) => x + y[2], 0); let t = s; for (const [w, h, g] of ph) { const d = (e - s) * g / n; keys.push([r(t + d * 0.45), r(w * (0.85 + 0.15 * k)), r(h * k)]); t += d; } if (i === b || words[i + 1].start_time * 30 - e > 3.5) keys.push([r(e + 1.5), 8, 0]); if (i < b && words[i + 1].start_time * 30 - e > 6) keys.push([r(words[i + 1].start_time * 30 - 1.5), 8, 0]); }
  out.push([who.split(','), keys]);
}
fs.writeFileSync('web/ucap.js', `// made by build.mjs from the word timings; [speakers, [[frame, half width, opening], ...]]
const D = ${JSON.stringify(out)};
/** mouth of a speaker at frame f: [half width, opening] or null while silent */
export const omong = (who, f) => { for (const [w, k] of D) { if (!w.includes(who) || f < k[0][0] || f > k[k.length - 1][0]) continue; let i = 0; while (i < k.length - 2 && f >= k[i + 1][0]) i++; const a = k[i], b = k[i + 1], t = Math.max(0, Math.min(1, (f - a[0]) / Math.max(0.01, b[0] - a[0]))), e = t * t * (3 - 2 * t); return [Math.round((a[1] + (b[1] - a[1]) * e) * 2) / 2, Math.round(a[2] + (b[2] - a[2]) * e)]; } return null; };
`);
console.log('ok', out.length, 'dialog');

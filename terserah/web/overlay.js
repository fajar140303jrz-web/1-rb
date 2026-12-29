// Motion graphics on top of the 3D picture: one small glass panel with icons at a time, near the top. No captions; the lower part stays free for subtitles.
import { M, clamp, lerp, ramp } from './motion.js';
import { omong } from './ucap.js';
import { lari, lari2, NYALA, KETUK, gawatK } from './story.js';
const W = 1080, H = 1920, INK = '#1b1226', CREAM = '#fff4e0', OR = '#ff7a4a', YE = '#ffc94d', TE = '#2fd3c0', RE = '#ff3b4e', GR = '#6be08a';
const HV = '"Segoe UI Black","Arial Black",sans-serif', CD = 'Bahnschrift,"Segoe UI",sans-serif';
let g;
const inn = (f, a, n = 10) => M.back(ramp(f, a, a + n), 1.3), eo = (f, a, n = 10) => M.easeOut(ramp(f, a, a + n)), gone = (f, b, n = 7) => 1 - M.easeIn(ramp(f, b - n, b)), on = (f, a, b) => f >= a && f < b;
const at = (x, y, s, r, fn, al = 1) => { if (al <= 0.003 || Math.abs(s) < 0.003) return; g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.globalAlpha *= clamp(al); fn(); g.restore(); };
const rr = (x, y, w, h, r, fill, stroke, lw = 8) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } };
const txt = (s, x, y, size, col, fam = HV, w = 900) => { g.font = `${w} ${size}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
const dot = (x, y, r, c) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fillStyle = c; g.fill(); };
const garis = (pts, c, w) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineCap = g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
const busur = (x, y, r, a, b, c, w) => { g.beginPath(); g.arc(x, y, Math.max(0, r), a, b); g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
/** the glass: dark, translucent, a light rim, a sheen that crosses once */
const kaca = (f, a, b, x, y, w, h, fn, { r = 54, tint = 'rgba(12,18,44,.66)' } = {}) => { if (!on(f, a, b)) return; const k = inn(f, a, 11), o = gone(f, b); at(x, y - (1 - k) * 70 - (1 - o) * 60 + 4 * Math.sin(f * 0.05), 0.72 + 0.28 * k, 0, () => {
  g.save(); g.shadowColor = 'rgba(4,6,24,.55)'; g.shadowBlur = 50; g.shadowOffsetY = 18; rr(-w / 2, -h / 2, w, h, r, tint); g.restore();
  g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.clip(); const q = g.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(0.5, 'rgba(255,255,255,.02)'); g.fillStyle = q; g.fillRect(-w / 2, -h / 2, w, h); const sx = lerp(-w, w * 1.2, eo(f, a + 5, 26)); const z = g.createLinearGradient(sx - 90, 0, sx + 90, 0); z.addColorStop(0, 'rgba(255,255,255,0)'); z.addColorStop(0.5, 'rgba(255,255,255,.2)'); z.addColorStop(1, 'rgba(255,255,255,0)'); g.transform(1, 0, -0.35, 1, 0, 0); g.fillStyle = z; g.fillRect(-w, -h / 2, w * 2.4, h); g.restore();
  const e = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); e.addColorStop(0, 'rgba(255,255,255,.7)'); e.addColorStop(0.5, 'rgba(255,255,255,.12)'); e.addColorStop(1, 'rgba(255,255,255,.42)'); rr(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, r - 1, null, e, 3); fn(k); }, clamp(k * 1.3) * o); };

// ---------- icons, about 100 px high, centred ----------
const senyumI = (x, y, s, k = 1, col = YE, r = 0) => at(x, y, s, r, () => { dot(0, 0, 52, col); dot(-18, -13, 6.5, INK); dot(18, -13, 6.5, INK); g.beginPath(); g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = INK; g.moveTo(-26, 12); g.quadraticCurveTo(0, 12 + 34 * k, 26, 12); g.stroke(); });
const sateI = (x, y, s, r = 0, n = 4, al = 1) => at(x, y, s, r, () => { garis([[0, 64], [0, -62]], '#e8b878', 7); for (let i = 0; i < 4; i++) if (i < n) { rr(-17, -54 + i * 26, 34, 23, 9, i % 2 ? '#c9652a' : '#a8481c'); rr(-11, -50 + i * 26, 14, 5, 3, 'rgba(255,220,170,.55)'); } }, al);
const nasiI = (x, y, s) => at(x, y, s, 0, () => { g.beginPath(); g.arc(0, 2, 44, Math.PI, 0); g.fillStyle = '#fffdf4'; g.fill(); g.beginPath(); g.moveTo(-58, 2); g.lineTo(58, 2); g.quadraticCurveTo(50, 50, 22, 52); g.lineTo(-22, 52); g.quadraticCurveTo(-50, 50, -58, 2); g.fillStyle = '#4a8cff'; g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-52, 12, 104, 7); });
const baksoI = (x, y, s) => at(x, y, s, 0, () => { for (const [a, b] of [[-24, -12], [2, -20], [27, -10]]) { dot(a, b, 18, '#b98a6a'); dot(a - 5, b - 6, 5, '#e2bd9c'); } g.beginPath(); g.moveTo(-58, 0); g.lineTo(58, 0); g.quadraticCurveTo(50, 50, 22, 52); g.lineTo(-22, 52); g.quadraticCurveTo(-50, 50, -58, 0); g.fillStyle = OR; g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-52, 10, 104, 7); });
const mieI = (x, y, s) => at(x, y, s, 0, () => { for (let i = 0; i < 4; i++) busur(-30 + i * 20, 2, 17, Math.PI, 0, YE, 8); garis([[6, -4], [40, -56]], '#e8b878', 6); garis([[20, -4], [54, -48]], '#e8b878', 6); g.beginPath(); g.moveTo(-58, 0); g.lineTo(58, 0); g.quadraticCurveTo(50, 50, 22, 52); g.lineTo(-22, 52); g.quadraticCurveTo(-50, 50, -58, 0); g.fillStyle = TE; g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-52, 10, 104, 7); });
const ikanI = (x, y, s) => at(x, y, s, -0.15, () => { g.beginPath(); g.ellipse(-8, 0, 46, 26, 0, 0, 7); g.fillStyle = '#ff9a5a'; g.fill(); g.beginPath(); g.moveTo(30, 0); g.lineTo(62, -28); g.lineTo(62, 28); g.closePath(); g.fill(); dot(-34, -6, 5.5, INK); busur(-16, 0, 18, -0.9, 0.9, 'rgba(120,50,20,.6)', 5); });
const rumahI = (x, y, s, c = TE) => at(x, y, s, 0, () => { g.beginPath(); g.moveTo(-54, -4); g.lineTo(0, -52); g.lineTo(54, -4); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = OR; g.stroke(); g.fillStyle = OR; g.fill(); rr(-40, -4, 80, 54, 6, c); rr(-13, 14, 26, 36, 5, INK); });
const gerobakI = (x, y, s) => at(x, y, s, 0, () => { g.fillStyle = OR; g.beginPath(); g.moveTo(-54, -34); g.lineTo(-42, -56); g.lineTo(42, -56); g.lineTo(54, -34); g.closePath(); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = CREAM; g.fillRect(-36 + i * 32, -56, 14, 22); } garis([[-40, -34], [-40, 0]], CREAM, 6); garis([[40, -34], [40, 0]], CREAM, 6); rr(-50, -4, 100, 36, 8, TE); dot(-26, 40, 14, INK); dot(26, 40, 14, INK); dot(-26, 40, 5, CREAM); dot(26, 40, 5, CREAM); });
const tanya = (x, y, s, r = 0, c = YE, al = 1) => at(x, y, s, r, () => txt('?', 0, 4, 128, c), al);
const silang = (x, y, s, t, c = RE, w = 17) => { if (t <= 0) return; const a = clamp(t * 2), b = clamp(t * 2 - 0.9); at(x, y, s, 0, () => { for (const [cc, ww] of [['rgba(12,10,34,.75)', w + 12], [c, w]]) { garis([[-52, -52], [-52 + 104 * a, -52 + 104 * a]], cc, ww); if (b > 0) garis([[52, -52], [52 - 104 * b, -52 + 104 * b]], cc, ww); } }); };
const centang = (x, y, s, t, c = GR) => { if (t <= 0) return; const a = clamp(t * 2.6), b = clamp((t - 0.38) * 1.7), p = [[-40, 4], [-40 + 28 * a, 4 + 28 * a]]; if (b > 0) p.push([-12 + 56 * b, 32 - 66 * b]); at(x, y, s, 0, () => garis(p, c, 17)); };
const orang = (x, y, s, c, r = 0) => at(x, y, s, r, () => { dot(0, -24, 24, c); g.beginPath(); g.moveTo(-42, 48); g.quadraticCurveTo(-42, 8, 0, 8); g.quadraticCurveTo(42, 8, 42, 48); g.closePath(); g.fillStyle = c; g.fill(); });
const sanggul = (x, y, s, c) => at(x, y, s, 0, () => { dot(0, -54, 13, c); orang(0, 0, 1, c); });
const sirene = (x, y, s, f) => at(x, y, s, 0, () => { const p = Math.sin(f * 0.42), l = p > 0 ? RE : '#4a7bff'; g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(0, -8, 8, 0, -8, 135); q.addColorStop(0, p > 0 ? `rgba(255,60,80,${0.75 * p})` : `rgba(80,120,255,${-0.75 * p})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-140, -150, 280, 290); g.restore(); g.beginPath(); g.moveTo(-36, 26); g.lineTo(-36, -8); g.arc(0, -8, 36, Math.PI, 0); g.lineTo(36, 26); g.closePath(); g.fillStyle = l; g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-14, -20, 7, 15, 0.4, 0, 7); g.fill(); rr(-50, 24, 100, 24, 9, CREAM); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.72, r0 = 58, r1 = 78 + 6 * Math.abs(p); garis([[Math.cos(a) * r0, -8 + Math.sin(a) * r0], [Math.cos(a) * r1, -8 + Math.sin(a) * r1]], l, 8); } });
/** danger gauge, v 0..1, a smiling face rides under the needle */
const meter = (x, y, s, v, f, face) => at(x, y, s, 0, () => { const R = 150, a0 = Math.PI * 1.06, a1 = Math.PI * 1.94, n = 5, cs = [GR, '#c4e05a', YE, OR, RE]; for (let i = 0; i < n; i++) { const p = lerp(a0, a1, i / n) + 0.045, q = lerp(a0, a1, (i + 1) / n) - 0.045; g.beginPath(); g.arc(0, 0, R, p, q); g.lineCap = 'butt'; g.lineWidth = 34; g.strokeStyle = cs[i]; g.globalAlpha = v >= i / n - 0.02 ? 1 : 0.25; g.stroke(); g.globalAlpha = 1; } const w = lerp(a0, a1, clamp(v)) + (v > 0.9 ? 0.028 * Math.sin(f * 2.3) : 0); garis([[Math.cos(w) * 66, Math.sin(w) * 66], [Math.cos(w) * 122, Math.sin(w) * 122]], '#fff', 13); senyumI(0, -8, 0.92, face, v > 0.86 ? RE : YE); });
/** plain food slot reel */
const REEL = [baksoI, mieI, nasiI, ikanI, (x, y, s) => sateI(x, y, s * 0.86, 0.3)];
const reel = (x, y, v, w = 150, h = 170) => { g.save(); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 34); g.fillStyle = 'rgba(255,255,255,.09)'; g.fill(); g.clip(); const i0 = Math.floor(v), u = v - i0; for (const d of [-1, 0, 1]) REEL[((i0 - d) % 5 + 5) % 5](x, y + (d + u) * h, 1); g.restore(); };
const gelombang = (x, y, f, a, col, n = 3, r1 = 520, gap = 5, lw = 13, r0 = 200) => { for (let i = 0; i < n; i++) { const t = ramp(f, a + i * gap, a + i * gap + 22); if (t <= 0 || t >= 1) continue; g.save(); g.globalAlpha *= 0.85 * (1 - t) ** 1.2; busur(x, y, r0 + r1 * M.easeOut(t), 0, 6.2832, col, lw * (1 - t) + 2); g.restore(); } };
/** soft shade at the top and the bottom so that faces stay the brightest thing */
const sinema = () => { let q = g.createLinearGradient(0, H * 0.7, 0, H); q.addColorStop(0, 'rgba(10,10,34,0)'); q.addColorStop(1, 'rgba(10,10,34,.34)'); g.fillStyle = q; g.fillRect(0, H * 0.7, W, H * 0.3); q = g.createLinearGradient(0, 0, 0, H * 0.22); q.addColorStop(0, 'rgba(10,12,40,.3)'); q.addColorStop(1, 'rgba(10,12,40,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H * 0.22); };
const tepi = (c, k) => { if (k <= 0.004) return; const q = g.createRadialGradient(W / 2, H * 0.46, 520, W / 2, H * 0.46, 1230); q.addColorStop(0, c + '0)'); q.addColorStop(1, c + k + ')'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
const HARI = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];

export const drawOverlay = (ctx, f, { project }) => {
  g = ctx; g.save(); if (!on(f, 1123, 1170)) sinema(); const Y = 330;
  const kepala = (x, z) => project(x, 1.55, z);
  // the shout
  if (on(f, 48, 71)) { const p = kepala(...lari(f)); gelombang(p[0], p[1], f, 49, CREAM, 3, 460, 4, 10, 240); }
  // the word that starts it all
  if (on(f, 71, 129)) { const p = kepala(-2.9, 3.1); gelombang(p[0], p[1], f, 99, YE, 3, 620, 5, 20, 400); }
  if (on(f, 74, 131)) kaca(f, 74, 129, W / 2, 300, 600, 168, () => { const m = omong('budi', f), e = (m ? m[1] : 0) / 17, big = f >= 99 ? Math.exp(-(f - 99) / 13) : 0; for (let i = 0; i < 25; i++) { const c = 1 - Math.abs(i - 12) / 13, h = 10 + 118 * clamp(c ** 0.8 * (0.62 * e + 0.6 * big) * (0.5 + 0.5 * Math.abs(Math.sin(i * 1.9 + f * 0.55)))); rr(-252 + i * 21 - 5, -h / 2, 10, h, 5, big > 0.12 ? (i % 2 ? OR : YE) : CREAM); } });
  // radar: help is on its way
  if (on(f, 143, 186)) kaca(f, 143, 188, W / 2, 330, 270, 270, () => { for (const r of [40, 76, 112]) busur(0, 0, r, 0, 6.2832, 'rgba(120,230,220,.32)', 2.5); const a = f * 0.16; g.save(); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 112, a - 0.9, a); g.closePath(); const q = g.createConicGradient(a - 0.9, 0, 0); q.addColorStop(0, 'rgba(47,211,192,0)'); q.addColorStop(0.143, 'rgba(47,211,192,.6)'); q.addColorStop(0.1431, 'rgba(47,211,192,0)'); g.fillStyle = q; g.fill(); g.restore(); [[2.6, 147], [4.0, 152], [5.4, 157]].forEach(([an, s]) => { const k = inn(f, s, 7), r = lerp(108, 40, M.smooth(ramp(f, s, s + 34))); if (f > s) dot(Math.cos(an) * r, Math.sin(an) * r, 11 * k, YE); }); dot(0, 0, 15 + 3 * Math.sin(f * 0.5), RE); }, { r: 135 });
  // what to eat
  if (on(f, 290, 347)) kaca(f, 290, 346, W / 2, Y, 640, 230, () => { const s = [312, 322, 330]; for (let i = 0; i < 3; i++) { const t = ramp(f, 292, s[i]), v = [11, 15, 19][i] * M.easeOut(t); reel(-204 + i * 162, 0, v); } const k = inn(f, 332, 8); tanya(262, 0, 0.9 * k, 0.12 * Math.sin(f * 0.3)); });
  // emergency
  if (on(f, 388, 428)) { const p = Math.sin((f - 388) * 0.42); tepi(p > 0 ? 'rgba(255,30,60,' : 'rgba(50,90,255,', Math.round(38 * Math.abs(p)) / 100); }
  if (on(f, 387, 430)) kaca(f, 387, 428, W / 2, 320, 230, 230, () => sirene(0, 12, 1.18, f), { r: 115 });
  // did she smile when she said it
  if (on(f, 500, 523)) kaca(f, 500, 527, W / 2, Y, 370, 200, () => { senyumI(-74, 0, 1.2 * inn(f, 502, 8), 1); tanya(86, 0, 0.95 * inn(f, 507, 8), 0.1 * Math.sin(f * 0.35)); });
  if (on(f, 556, 583)) kaca(f, 552, 584, W / 2, Y, 230, 200, () => { senyumI(0, 0, 1.2, 1, '#8b90a8'); silang(0, 0, 1.02, ramp(f, 559, 567)); });
  // the more she smiles, the worse it is
  if (on(f, 652, 706)) kaca(f, 652, 704, W / 2, 330, 430, 280, () => { const v = lerp(0.08, 0.5, M.smooth(ramp(f, 656, 670))) + 0.5 * M.back(ramp(f, 682, 691), 1.2); meter(0, 74, 1, v, f, lerp(0.25, 1.05, ramp(f, 656, 690))); });
  if (on(f, 676, 706)) tepi('rgba(255,30,50,', Math.round(30 * M.smooth(ramp(f, 678, 690)) * (0.75 + 0.25 * Math.sin(f * 0.5))) / 100);
  // easy
  if (on(f, 742, 770)) kaca(f, 742, 771, W / 2, Y, 230, 220, () => { const k = inn(f, 746, 9); for (let i = 0; i < 3; i++) sateI((i - 1) * 46 * k, 0, 1.2 * k, (i - 1) * 0.34 * k); });
  // from the cart to the front door
  if (on(f, 806, 843)) kaca(f, 806, 843, W / 2, Y, 640, 180, () => { gerobakI(-236, 4, 1.05); rumahI(236, 4, 1.05); const t = M.smooth(ramp(f, 822, 841)); for (let i = 0; i < 9; i++) { const u = i / 8; dot(-140 + 280 * u, 0, u <= t ? 8 : 5, u <= t ? YE : 'rgba(255,255,255,.35)'); } sateI(-140 + 280 * t, -4, 0.85, 0.5 + 0.1 * Math.sin(f * 0.9)); });
  // on a diet
  if (on(f, 880, 910)) kaca(f, 880, 909, W / 2, Y, 230, 220, () => { for (const i of [-1, 0, 1]) sateI(i * 48, 0, 1.2, i * 0.3); silang(0, 0, 1.2, ramp(f, 888, 896), RE, 13); });
  // ten, nine, ... none
  if (on(f, 944, 986)) kaca(f, 942, 984, W / 2, 310, 620, 200, () => { for (let i = 0; i < 9; i++) { const a = 947 + i * 2.2, n = f < a ? 4 : Math.max(0, 4 - Math.floor((f - a) / 1.3) - 1); sateI(-248 + i * 62, 0, 1.02, 0, n); } });
  // every single evening
  if (on(f, 990, 1064)) kaca(f, 990, 1064, W / 2, 300, 250, 260, () => { const T0 = [1006, 1015, 1024, 1033, 1042, 1051], n = T0.filter((a) => f >= a).length, l = n ? T0[n - 1] : -99, u = clamp((f - l) / 5); rr(-92, -88, 184, 182, 26, CREAM); g.save(); g.beginPath(); g.roundRect(-92, -88, 184, 182, 26); g.clip(); g.fillStyle = RE; g.fillRect(-92, -88, 184, 54); g.save(); g.beginPath(); g.rect(-92, -34, 184, 130); g.clip(); if (u < 1 && n) txt(HARI[n - 1], 0, 32 - 130 * M.easeOut(u), 78, INK); txt(HARI[n], 0, 32 + (n ? 130 * (1 - M.easeOut(u)) : 0), 78, INK); g.restore(); g.restore(); for (const s of [-1, 1]) rr(s * 46 - 7, -106, 14, 40, 7, CREAM, INK, 5); });
  if (on(f, 1088, 1123)) { const p = kepala(-11.0, 0); gelombang(p[0], p[1], f, 1089, CREAM, 3, 520, 5, 12, 150); }
  // what would she like
  if (on(f, 1222, 1264)) kaca(f, 1222, 1266, W / 2, Y, 330, 200, () => { sanggul(-66, 6, 1.05, TE); tanya(78, 0, 0.95 * inn(f, 1230, 8), 0.1 * Math.sin(f * 0.3)); });
  // looking back
  if (on(f, 1354, 1452)) kaca(f, 1354, 1452, W / 2, 320, 380, 200, () => { const m = f >= 1396; at(-84, 0, 1, 0, () => { const u = ((f - 1354) * 0.05) % 1; for (const d of [0, 1]) { const x = -56 + d * 52 - 9 * u; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 48, -36); g.lineTo(x + 48, 36); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 8; g.fillStyle = g.strokeStyle = CREAM; g.fill(); g.stroke(); } }); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-3, -54, 3, 108); if (!m) tanya(92, 0, 0.92 * inn(f, 1358, 8) * gone(f, 1396, 5), 0.1 * Math.sin(f * 0.3)); else { ikanI(92, 0, 1.12 * inn(f, 1398, 8)); silang(92, 0, 0.92, ramp(f, 1430, 1438)); } });
  // now it is her turn
  if (on(f, 1458, 1492)) kaca(f, 1458, 1494, W / 2, 330, 420, 230, () => { const t = M.back(ramp(f, 1465, 1481), 1.1) * Math.PI, R = 118; for (const [d, fn] of [[0, (x, y) => orang(x, y, 1, YE)], [Math.PI, (x, y) => sanggul(x, y, 1, TE)]]) fn(-Math.cos(t + d) * R, -Math.sin(t + d) * 30 + 4); const k = inn(f, 1474, 9); for (const s of [-1, 1]) at(0, s * 17, k, 0, () => { garis([[-s * 34, 0], [s * 34, 0]], CREAM, 9); garis([[s * 18, -13], [s * 34, 0], [s * 18, 13]], CREAM, 9); }); });
  // the next day, the same question, the other way round
  if (on(f, 1550, 1592)) kaca(f, 1550, 1592, W / 2, Y, 640, 230, () => { const s = [1566, 1574, 1581]; for (let i = 0; i < 3; i++) reel(-204 + i * 162, 0, [8, 12, 16][i] * M.easeOut(ramp(f, 1551, s[i]))); tanya(262, 0, 0.9 * inn(f, 1580, 7), 0.12 * Math.sin(f * 0.3)); });
  if (on(f, 1634, 1666)) kaca(f, 1634, 1666, W / 2, 300, 600, 168, () => { const m = omong('budi', f), e = (m ? m[1] : 0) / 14, big = f >= 1642 ? Math.exp(-(f - 1642) / 13) : 0; for (let i = 0; i < 25; i++) { const c = 1 - Math.abs(i - 12) / 13, h = 10 + 96 * clamp(c ** 0.8 * (0.62 * e + 0.55 * big) * (0.5 + 0.5 * Math.abs(Math.sin(i * 1.9 + f * 0.45)))); rr(-252 + i * 21 - 5, -h / 2, 10, h, 5, big > 0.12 ? (i % 2 ? TE : CREAM) : CREAM); } });
  // rice, and?
  if (on(f, 1700, 1801)) kaca(f, 1700, 1800, W / 2, 310, 470, 200, () => { nasiI(-140, -2, 1.12 * inn(f, 1703, 9)); garis([[-18, 0], [18, 0]], CREAM, 10); garis([[0, -18], [0, 18]], CREAM, 10); const k = inn(f, 1712, 9); at(140, 0, k, 0, () => { g.setLineDash([20, 15]); g.lineDashOffset = -f * 0.8; busur(0, 0, 60, 0, 6.2832, f > 1770 ? YE : 'rgba(255,255,255,.7)', 7); g.setLineDash([]); if (f > 1770) tanya(0, 0, 0.72 * inn(f, 1770, 8), 0.1 * Math.sin(f * 0.35)); }); });
  // the gauge again
  if (on(f, 1822, 1891)) { const v = 0.06 + 0.4 * M.smooth(ramp(f, 1826, 1842)) + 0.54 * M.back(ramp(f, 1856, 1866), 1.2); kaca(f, 1822, 1890, W / 2, 300, 430, 280, () => meter(0, 74, 1, v, f, lerp(0.2, 1.05, ramp(f, 1826, 1862)))); tepi('rgba(255,30,50,', Math.round(38 * gawatK(f) * (0.72 + 0.28 * Math.sin(f * 0.42))) / 100); }
  if (on(f, 1903, 1927)) { const p = kepala(...lari2(f)); gelombang(p[0], p[1], f, 1903, CREAM, 3, 460, 4, 10, 240); }
  g.restore();
};

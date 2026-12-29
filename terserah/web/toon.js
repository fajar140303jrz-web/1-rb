// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
                                   
const SH_SKIN     = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH     = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT     = [0.62, 0.62, 0.7];

                                              
                      
                                                                                                                             
                                                                                                                                
                
  
                           

const rad = (d        ) => (d * Math.PI) / 180;
const clamp = (x        , a        , b        ) => Math.max(a, Math.min(b, x));
export const mul = (c        , m    ) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v        , k        ) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c        , k        ) => mul(c, [k, k, k]);
export const mix = (a        , b        , t        ) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s        ) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed        , k        ) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts      , a        , cx        , cy        )       =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q    , a        , c    )     => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a    , b    , t        )     => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a    , k    , b    , n = 10)       => {
  const c     = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out       = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN         = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER         = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID         = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT         = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra                  = {})         => {
  const o         = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0)         => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o         = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g                          ;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot                  = null;
  constructor(g                          ) { this.g = g; }
  P(x        , y        )     {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts      , close         ) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts      , fill               , ol         ) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx        , cy        , rx        , ry        , fill               , ol         , a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts      , fill        , w        , ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts      , w        , fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx        , cy        , rx        , ry        , a0        , a1        , w        , fill = INK) {
    const pts       = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx        , cy        , r        , fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts      , fn            ) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts      , base        , shadow        , light        , R        , shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts      , base        , shadow        , light        , flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts      , w0        , thick        , k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out       = [], inn       = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r      ) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts      , fill        , w        , rim        , cap                = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx        , cy        , rx        , ry        , a0 = 0, a1 = 360, rot = 0, n = 48)       => {
  const r = rad(rot), pts       = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0        , y0        , x1        , y1        , r        , n = 8)       => {
  const pts       = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p     , a    , b    , wa        , wb        , col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
                                                                                                                                             

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx        , cy        , B      , n = 72)       => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts       = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed        , a = 118, facing = 0)       => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light        ) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
                                                                                                                                
                                                 
                                                                                                               
                                                                                                                            
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE                                                                             = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
};
const halfLid = (k      )       => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k      , lid        )       =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b                              ) => (b === true ? 1 : Number(b) || 0);

const eye = (p     , kind      , x        , ey        , u        , side        , look        , skin        ) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s       = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p     , mx        , y        , rx        , ry        , u        , tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p     , kind        , mx        , my        , u        , k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s       = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p     , cx        , cy        , W        , expr      , facing        , look        , lid        , brim         ,
  skin        , moustache         , stout = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p     , hx        , hy        , W        , expr      , lid        , brim         , skin        , moustache         , stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p     , o        , H      , cx        , hc        , light        , thick        , ow        , side         ) => {
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p     , o        , hp      , H      , cx        , hc        , light        , seed        , facing        , side         ) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts      ) => rotPts(pts, a, cx, hc);
  const sag = (yb        , wb        )       => {
    const base       = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x        , y        ) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03]      );
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap  : o.hair ;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
                                
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
                                                                    

const BUILD                                                                        = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

                         
                                                                                                                                            
                                                               
                                                                                      
                                                     
  

const footStroke = (p     , a    , b    , w        , col        ) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p     , o        , opts           ) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h     = [300 + side * 15 * u, hipY], k     = [300 + side * 36 * u, hipY + 0.2 * HH], f     = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs                 = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]]         ) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k     = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T       = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side        )     => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side        , fwd        )               => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0     = [300 + 47 * u, torsoBot + 0.12 * HH], R1     = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
                                                   
  const arms        = [];
  if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a     ) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0     = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D       = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress , mul(o.dress , SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw       = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt , 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
  }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts      ) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
};

                        
                                                                                                                                    
                                                                                                                         
                                                 
                                                                                                     
                          
  

/** two-bone leg, knee bending forward (+x) */
const ik = (hip    , ank    , l1        , l2        )     => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p     , o        , opts          ) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H       = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
                                                        
  const legs         = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph        ) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]]         )
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]]         ) {
      const knee     = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip     = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u]      ) : ik(hip, L.ank, l1, l2);
    const hp0     = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T       = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S     = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang        )               => {
    const e     = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0     = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1     = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near              , far                     ;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN     = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg     = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt , 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol); p.dot(near[2][0], near[2][1], 5.5 * u);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p     , o        , kick        , expr      , light = DEF_LIGHT, blink         = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p     , kind        , col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p     , t        , col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p     , t        ) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts       = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p     , t        ) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p     , t        ) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts       = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p     , t        ) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p     , t        ) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p     ) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]]                                          ) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p     , seed        ) => {
  const blobs                             = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p     , col        ) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p     , col        ) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]]         ) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p     ) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p     ) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p     , col        ) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]]         ) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};


// ---------------- kampung cast (original designs) on top of the Pen / blob / face helpers above ----------------
FACE.glare = { eye: ["lid", "lid"], brow: [7, -5], mouth: "frown" };
FACE.sly = { eye: ["lid", "lid"], brow: [2, -6], mouth: "smirk" };
FACE.sad = { eye: ["small", "small"], brow: [-6, 3], mouth: "frown" };
FACE.moved = { eye: ["happy", "happy"], brow: [-6, 3], mouth: "wave" };
FACE.blow = { eye: ["dot", "dot"], brow: [-4, -5], mouth: "none" };
FACE.cool = { eye: ["lid", "lid"], brow: [-3, -5], mouth: "smirk" };
FACE.proud = { eye: ["happy", "happy"], brow: [-4, -5], mouth: "smileWide" };
FACE.plain = { eye: ["dot", "dot"], brow: [-2, -2], mouth: "dash" };

FACE.scared = { eye: ["shock", "shock"], brow: [-7, 3], mouth: "wave" };
FACE.shout = { eye: ["lid", "lid"], brow: [7, -5], mouth: "laugh" };
export const CAST = {
  istri: { shoe: "#ff7a9a", dress: "#12907f", dots: ["#fff0d0", "#ffd257", "#ff9f8f"], hair: "#2b1a2c", sanggul: 1, skin: "#f2bf95" },
  tukang: { shirt: "#fff1d8", stripe: "#d8323c", pants: "#2a2740", hair: "#1d1524", skin: "#b98560", moustache: "#1d1524", shoe: "#5a3a2a" },
  tini: { shoe: "#ff6b4a", dress: "#6a3fb0", dots: ["#ffd66b", "#ffffff", "#ff9fb8"], hijab: "#ff7a5c", skin: "#eab48a" },
  pakrt: { shirt: "#c8833a", pants: "#34405e", skin: "#d39a6c", moustache: "#5a5364", collar: "#fff0d0", peci: "#1c1a2a", shoe: "#5a3a2a" },
  petugas: { shirt: "#e9f1ff", pants: "#24335f", hair: "#241a26", skin: "#e0a878", cap: "#2f5fd0", capD: "#1c3a8c", capB: "#234cae", vest: "#2f7bea", collar: "#ffd9a8", shoe: "#3a3550" },
  joko: { shirt: "#17a398", pants: "#2c3560", hair: "#241a26", skin: "#c98f64", cap: "#ff7a2f", badge: "#fff4e0", shoe: "#ffc94d" },
  rini: { shoe: "#ff5c9a", dress: "#d63a6a", dots: ["#ffd66b", "#ffffff", "#ff9fb8"], hijab: "#ffb02e", skin: "#f3c096" },
  tuti: { shoe: "#2fbf71", dress: "#3556c4", dots: ["#8fe8ff", "#ffd66b"], hijab: "#35c7a6", skin: "#e2ab7c" },
  lilis: { dress: "#7b4a2e", dots: ["#ffcf8f"], hijab: "#9b6bff", skin: "#e8b48a" },
  nenek: { shoe: "#2fbf71", dress: "#7a3fd0", dots: ["#ffd66b", "#ff9fd0", "#ffffff"], hair: "#dcd8e6", bun: 1, skin: "#d9a57c" },
  mertua: { shoe: "#ffc533", dress: "#b3174f", dots: ["#ffd66b", "#ffffff"], hair: "#6f6880", bun: 1, skin: "#e0ae84" },
  lastri: { shoe: "#ff5c9a", dress: "#e8862a", dots: ["#fff0c8", "#ffd66b", "#c2452d"], hair: "#8f8494", bun: 1, skin: "#e2ad84" },
  maling: { shirt: "#f3efe6", stripe: "#2a2740", pants: "#2a2740", beanie: "#34304e", skin: "#c98f64", topeng: 1, shoe: "#e8364f" },
  budi: { shirt: "#e8542f", pants: "#3b3f5c", skin: "#cf9a6c", moustache: "#241a26", shoe: "#2f8fe0", collar: "#ffd9a8" },
  penagih: { shirt: "#22212f", pants: "#2c2b3d", hair: "#17131f", skin: "#b98560", shades: 1, collar: "#4a4862", moustache: "#17131f", shoe: "#e9e4f2" },
  slamet: { shirt: "#6f8f3a", pants: "#4a4458", beanie: "#c7402f", skin: "#c98f64", moustache: "#241a26", shoe: "#ffc94d" },
  darmo: { shirt: "#8a93a8", pants: "#5a4a3e", hair: "#8d8798", skin: "#d9a273", moustache: "#8d8798", collar: "#e6ebf5", shoe: "#c73a3a" },
};
// arm poses: elbow dx,dy, hand dx,dy (in u, relative to the shoulder, x outward), front flag
export const POSE = {
  corong: [30, 4, 20, -40, 1], corongL: [26, 0, 6, -30, 1], peluk: [24, 34, -8, 22, 1], tepis: [32, -6, 58, -40, 1], angkat: [30, -30, 40, -86, 0], pasrah: [28, 34, 50, 34, 1], dada: [22, 34, -10, 18, 1], suap: [28, 14, 8, -30, 1], santun: [22, 36, -8, 34, 1],
  silang1: [24, 34, -30, 26, 1], silang2: [24, 40, -26, 38, 1], sandar: [34, -14, 14, -58, 0], piring: [24, 34, 26, 18, 1], tolak: [30, 8, 52, -28, 1], jidat: [28, -4, 6, -58, 1], tulis: [22, 34, -6, 14, 1], nota: [24, 34, 8, 18, 1], senterU: [28, 16, 52, -14, 1], senterD: [26, 26, 44, 16, 1], buang: [32, 12, 60, -12, 1], meja: [26, 34, 6, 38, 1],
  jepit: [10, -44, 4, -102, 1], pegang: [21, 32, 2, 16, 1], sapa: [30, -8, 40, -52, 1], saku: [22, 40, 2, 62, 1], garuk: [30, -22, 6, -66, 1], tepuk: [24, 34, -2, 66, 1], belakang: [20, 40, -2, 54, 0], tunjukA: [28, -26, 44, -78, 0],
  joran: [22, 30, 47, 2, 1], lutut: [27, 32, 22, 54, 1], sentak: [26, 6, 42, -30, 1], lihat: [30, 22, 52, 30, 1],
  bawa: [24, 28, 36, 40, 1], cubit: [36, -4, 80, -52, 1], colek: [36, 22, 82, 34, 1], tarik: [34, 20, 74, 26, 1], perutL: [30, 34, 6, 52, 1], siku: [30, 26, 40, -4, 1], makan: [27, 18, -4, -26, 1],
  hang: [13, 45, 12, 86, 0], hip: [33, 28, 5, 50, 0], point: [37, -2, 71, -9, 0], up: [23, -28, 31, -72, 0], fly: [34, -22, 62, -56, 0],
  mouth: [24, 14, -20, -37, 1], offer: [26, 24, 56, 10, 1], grip: [15, 20, 19, 5, 0], cheek: [27, 6, 21, -36, 1], belly: [17, 42, -20, 48, 1],
  acung: [36, -16, 57, -72, 0], bentang: [44, -14, 80, -56, 0], phone: [15, 40, -16, 28, 1], show: [22, 26, 34, -14, 1], wag: [22, 20, 34, -26, 1], temple: [28, 4, 25, -58, 1], cross: [15, 36, -40, 30, 1],
  reach: [34, 14, 66, 22, 0], hold: [20, 40, -14, 30, 1], read: [22, 36, -10, 12, 1], lift: [22, -20, 14, -62, 0], push: [30, 10, 58, 4, 1], knockA: [26, 2, 44, -30, 1], knockB: [28, 6, 56, -24, 1], tip: [30, 18, 44, 44, 0], shy: [12, 40, -24, 60, 1], carry: [27, 28, 27, 58, 0], beg: [20, 38, 6, 44, 1],
};
export const poseMix = (a, b, t) => { const A = POSE[a] || a, B = POSE[b] || b; return A.map((v, i) => i === 4 ? (t < 0.5 ? A[4] : B[4]) : Math.round((v + (B[i] - v) * t) * 10) / 10); };
const smoothPts = (pts, n = 6) => { // closed Catmull-Rom
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) { const p0 = pts[(i + N - 1) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t))); } }
  return out;
};
const label = (p, s, x, y, font, fill, ol = 0, rot = 0) => {
  const g = p.g, [X, Y] = p.P(x, y); g.save(); g.translate(X, Y); g.rotate((p.rot ? p.rot[0] : 0) + rot); g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (ol) { g.lineWidth = ol; g.strokeStyle = INK; g.strokeText(s, 0, 0); } g.fillStyle = fill; g.fillText(s, 0, 0); g.restore();
};
const leafShape = (p, x, y, r, a, col) => { const c = Math.cos(a), s = Math.sin(a), R = (dx, dy) => [x + dx * c - dy * s, y + dx * s + dy * c];
  p.poly(smoothPts([R(-r, 0), R(0, -r * 0.45), R(r, 0), R(0, r * 0.45)], 5), col, 3.5); p.stroke([R(-r * 0.7, 0), R(r * 0.7, 0)], 2); };

const toothAt = (p, x, y, k) => { p.poly(smoothPts([[x - 15 * k, y - 14 * k], [x - 6 * k, y - 18 * k], [x, y - 14 * k], [x + 6 * k, y - 18 * k], [x + 15 * k, y - 14 * k], [x + 14 * k, y + 4 * k], [x + 9 * k, y + 20 * k], [x + 4 * k, y + 8 * k], [x, y + 6 * k], [x - 4 * k, y + 8 * k], [x - 9 * k, y + 20 * k], [x - 14 * k, y + 4 * k]], 5), "#ffc21f", 2.8 * k); p.stroke([[x - 8 * k, y - 9 * k], [x - 9 * k, y + 3 * k]], 3.4 * k, "#fff6c8"); };
export const gigi = (p) => toothAt(p, 300, 850, 6);
/** kue mangkok: paper cup with a bloomed top. gg = one bite taken */
export const kueM = (p, x, y, u, col, gg) => { p.poly([[x - 14 * u, y - 2 * u], [x + 14 * u, y - 2 * u], [x + 9 * u, y + 15 * u], [x - 9 * u, y + 15 * u]], "#fff4e0", 2.2 * u); for (const i of [-1, 0, 1]) p.stroke([[x + i * 6 * u, y + 1 * u], [x + i * 4.4 * u, y + 13 * u]], 1.4 * u, "#d9b98c");
  const t = smoothPts([[x - 17 * u, y - 1 * u], [x - 18 * u, y - 10 * u], [x - 10 * u, y - 13 * u], [x - 7 * u, y - 22 * u], [x + 1 * u, y - 16 * u], [x + 8 * u, y - 22 * u], [x + 11 * u, y - 13 * u], [x + 18 * u, y - 10 * u], [x + 17 * u, y - 1 * u], [x, y + 3 * u]], 5); p.poly(t, col, 2.4 * u); p.stroke([[x - 10 * u, y - 6 * u], [x - 6 * u, y - 13 * u]], 2.6 * u, "#ffffffaa"); if (gg) { p.ell(x + 12 * u, y - 13 * u, 9 * u, 9 * u, "#fff0d6", 2 * u); } };
/** checkered cloth fill */
const kotak = (p, pts, u, x0, y0, ink = 2.6) => { p.poly(pts, "#fff6ea", 0); p.clip(pts, () => { for (let i = -7; i <= 7; i++) { p.stroke([[x0 + i * 13 * u, y0 - 70 * u], [x0 + i * 13 * u, y0 + 90 * u]], 6 * u, "#ef4d5ecc"); p.stroke([[x0 - 90 * u, y0 + i * 13 * u], [x0 + 90 * u, y0 + i * 13 * u]], 6 * u, "#ef4d5e88"); } }); p.poly(pts, null, ink * u); };
/** woven basket hanging from (x, y). isi: 0 covered with cloth, 1 cakes, 2 jamu bottles */
export const keranjang = (p, x, y, u, isi = 0) => { const T0 = y + 36 * u, B0 = y + 70 * u; const h = ellPts(x, T0, 31 * u, 37 * u, 180, 360); p.stroke(h, 9.5 * u); p.stroke(h, 5.4 * u, "#c98643"); for (let i = 1; i < 9; i++) { const a = Math.PI + i * Math.PI / 9; p.stroke([[x + Math.cos(a) * 28 * u, T0 + Math.sin(a) * 34 * u], [x + Math.cos(a + 0.06) * 34 * u, T0 + Math.sin(a + 0.06) * 40 * u]], 1.8 * u, "#7d4a1f"); }
  if (isi === 1) { [[-23, -5, "#7ed36a"], [23, -5, "#ffd257"], [-9, -10, "#ff7fb0"], [9, -11, "#a98bff"], [-15, 1, "#ffd257"], [16, 1, "#ff7fb0"], [0, 0, "#7ed36a"]].forEach(([a, b, c]) => kueM(p, x + a * u, T0 + b * u, u * 0.82, c, 0)); }
  if (isi === 2) { [[-21, "#f0a62a", 0], [21, "#7fae3a", 0], [-7, "#c9551f", 5], [8, "#f2c531", 6]].forEach(([a, c, d]) => { const X = x + a * u, t = T0 - (34 + d) * u; p.poly(smoothPts([[X - 4 * u, t], [X + 4 * u, t], [X + 4.5 * u, t + 11 * u], [X + 9.5 * u, t + 19 * u], [X + 9.5 * u, T0 + 8 * u], [X - 9.5 * u, T0 + 8 * u], [X - 9.5 * u, t + 19 * u], [X - 4.5 * u, t + 11 * u]], 4), c, 2.3 * u); p.poly(rrect(X - 5 * u, t - 6 * u, X + 5 * u, t + 2 * u, 2 * u), "#e8364f", 1.8 * u); p.stroke([[X - 5 * u, t + 22 * u], [X - 5 * u, T0 - 2 * u]], 2.4 * u, "#ffffff99"); }); }
  const b = [[x - 38 * u, T0], [x + 38 * u, T0], [x + 30 * u, B0 - 4 * u], [x + 25 * u, B0], [x - 25 * u, B0], [x - 30 * u, B0 - 4 * u]]; p.poly(b, "#dfa153", 0); p.clip(b, () => { for (let j = 0; j < 5; j++) for (let i = -5; i <= 5; i++) if ((i + j) % 2) p.poly(rrect(x + (i * 8 - 4) * u, T0 + j * 7.4 * u, x + (i * 8 + 4) * u, T0 + (j * 7.4 + 7.4) * u, 1.5 * u), "#b8702c", 1 * u); }); p.poly(b, null, 2.8 * u);
  if (isi === 2) { p.poly(rrect(x - 21 * u, T0 + 10 * u, x + 21 * u, T0 + 27 * u, 3 * u), "#fffaf0", 2.2 * u); label(p, "JAMU", x, T0 + 19 * u, `900 ${13.5 * u}px "Segoe UI Black", Arial`, "#2f8a3e"); }
  p.band([[x - 38 * u, T0 + 1 * u], [x + 38 * u, T0 + 1 * u]], "#c98643", 6.4 * u, 2.2 * u, "round");
  if (!isi) kotak(p, smoothPts([[x - 41 * u, T0 + 8 * u], [x - 36 * u, T0 - 9 * u], [x - 20 * u, T0 - 18 * u], [x, T0 - 16 * u], [x + 20 * u, T0 - 19 * u], [x + 36 * u, T0 - 9 * u], [x + 41 * u, T0 + 8 * u], [x + 24 * u, T0 + 11 * u], [x + 1 * u, T0 + 23 * u], [x - 22 * u, T0 + 11 * u]], 6), u, x, T0); };
/** the flying cloth */
export const kainT = (p, t) => { const w = (k) => 26 * Math.sin(t * 1.3 + k); kotak(p, smoothPts([[60, 330 + w(0)], [220, 300 + w(1)], [380, 320 + w(2)], [540, 300 + w(3)], [530, 520 + w(3.5)], [545, 690 + w(4)], [380, 680 + w(5)], [220, 700 + w(6)], [55, 670 + w(7)], [75, 500 + w(8)]], 6), 5.4, 300, 500); };
/** standing scale on a 600x1000 card: plate at the bottom, dial on a post at the left. v 0..1 needle, rs 0..1 spring out */
export const timbangan = (p, v, rs = 0) => { p.poly([[70, 906], [540, 906], [580, 958], [30, 958]], "#4aa7d8", 9); p.poly(rrect(30, 950, 580, 976, 8), "#2a6f9e", 8); for (let i = 0; i < 5; i++) p.stroke([[150 + i * 82, 916], [146 + i * 86, 948]], 7, "#8fd6f4"); p.poly(rrect(96, 300, 136, 912, 10), "#e9eef6", 8); p.stroke([[108, 330], [108, 890]], 7, "#ffffff");
  const X = 116, Y = 220; p.ell(X, Y, 108, 108, "#e8364f", 10); p.ell(X, Y, 86, 86, "#fffaf0", 7); for (let i = 0; i < 13; i++) { const a = (-220 + i * 260 / 12) * Math.PI / 180, r = i % 3 ? 68 : 60; p.stroke([[X + Math.cos(a) * 78, Y + Math.sin(a) * 78], [X + Math.cos(a) * r, Y + Math.sin(a) * r]], i % 3 ? 4 : 7, i > 8 ? "#e8364f" : INK); } label(p, "KG", X, Y + 48, '900 32px "Segoe UI Black", Arial', INK);
  const a = (-220 + 260 * v) * Math.PI / 180; p.stroke([[X, Y], [X + Math.cos(a) * 62, Y + Math.sin(a) * 62]], 10, "#e8364f"); p.ell(X, Y, 12, 12, INK, 0);
  if (rs > 0) { p.stroke([[X - 60, Y - 58], [X - 20, Y - 20], [X - 34, Y + 10], [X + 6, Y + 30]], 5); p.stroke([[X - 20, Y - 20], [X + 24, Y - 46], [X + 56, Y - 40]], 5); const c = []; for (let i = 0; i <= 44; i++) { const t = i / 44; c.push([X + 74 + t * 150 * rs + Math.cos(t * 38) * 24, Y - 62 - t * 118 * rs + Math.sin(t * 38) * 15]); } p.stroke(c, 13); p.stroke(c, 6, "#dfe7f2"); } };
/** catfish on a 600x440 canvas, mouth at (40, 224), tail to the right. w = wiggle phase, gy: 1 = crown and sunglasses, 2 = offended */
export const lele = (p, w = 0, gy = 0) => { const D = (x) => 26 * Math.sin(x * 0.0105 - w) * Math.max(0, (x - 150) / 400) ** 1.3, F = (a) => a.map(([x, y]) => [x, y + D(x)]);
  p.poly(smoothPts(F([[188, 176], [214, 118], [262, 128], [330, 138], [420, 164], [470, 206], [330, 206]]), 6), "#39415c", 8);
  p.poly(smoothPts(F([[262, 268], [300, 312], [380, 300], [470, 262], [478, 234], [360, 240]]), 6), "#39415c", 8);
  p.poly(smoothPts(F([[474, 214], [540, 160], [574, 172], [560, 222], [576, 280], [540, 290], [474, 236]]), 6), "#39415c", 8);
  const B = smoothPts(F([[40, 226], [52, 190], [104, 162], [180, 160], [270, 172], [370, 192], [490, 214], [492, 236], [370, 256], [270, 280], [180, 292], [104, 288], [54, 262]]), 7);
  p.poly(B, "#535e7f", 0); p.clip(B, () => { p.poly(smoothPts(F([[30, 236], [110, 252], [240, 246], [400, 236], [500, 230], [500, 300], [240, 320], [30, 300]]), 6), "#d9d3c8", 0); p.stroke(F([[110, 178], [200, 176], [300, 190], [400, 205]]), 12, "#8d99bb88"); for (let i = 0; i < 9; i++) p.ell(210 + i * 31, 206 + (i % 3) * 9 + D(210 + i * 31), 7, 5, "#39415c99", 0); }); p.poly(B, null, 9);
  p.poly(smoothPts(F([[168, 266], [196, 318], [232, 316], [212, 262]]), 6), "#6b769a", 7); p.stroke(F([[150, 188], [162, 226], [150, 268]]), 6);
  for (const [a, b, c] of [[[58, 204], [10, 150], [30 + 8 * Math.sin(w), 92]], [[84, 186], [70, 120], [118 + 8 * Math.cos(w), 92]], [[58, 252], [20, 300], [44 + 8 * Math.cos(w), 352]], [[92, 270], [88, 330], [136 + 8 * Math.sin(w), 356]]]) { p.stroke(curve(a, b, c), 12, INK); p.stroke(curve(a, b, c), 5, "#8d99bb"); }
  if (gy === 1) { p.poly(smoothPts([[76, 192], [156, 186], [152, 222], [118, 230], [84, 222]], 5), "#1b1226", 6); p.stroke([[90, 200], [112, 198]], 6, "#ffffffaa"); p.stroke([[152, 198], [186, 190]], 8); p.stroke([[52, 240], [70, 246], [92, 240]], 7); p.poly([[96, 160], [84, 92], [116, 122], [136, 74], [156, 120], [190, 90], [178, 158]], "#ffc533", 8); for (const [x, y] of [[84, 92], [136, 74], [190, 90]]) p.ell(x, y, 9, 9, "#ff4d7d", 5); }
  else { p.ell(116, 206, 25, 25, "#fffaf0", 7); if (gy === 2) { p.poly(ellPts(116, 206, 25, 25, 180, 360), "#535e7f", 6); p.dot(104, 214, 8, INK); p.stroke([[50, 252], [68, 240], [90, 250]], 8); } else { p.dot(111, 206, 11, INK); p.dot(107, 201, 4, "#ffffff"); p.ell(56, 234, 12, 9, "#a8435a", 5); } } };
/** thought bubble on a 600x1000 card. m: 0 proud catfish, 1 dirty gutter crossed out. t 0..1 pop */
export const pikir = (p, m, t, w) => { const g = p.g, k = Math.max(0.01, t); for (const [x, y, r] of [[330, 880, 22], [306, 945, 13]]) p.ell(x, y, r * k, r * k, "#fffaf0", 8); g.save(); g.translate(300, 560); g.scale(k, k); g.translate(-300, -560);
  const N = 11, c = []; for (let i = 0; i < N; i++) { const a = i / N * 6.283; c.push([300 + Math.cos(a) * 222, 560 + Math.sin(a) * 196]); } for (const [x, y] of c) p.ell(x, y, 78, 78, "#fffaf0", 11); p.ell(300, 560, 236, 208, "#fffaf0", 0); for (const [x, y] of c) p.ell(x, y, 71, 71, "#fffaf0", 0);
  if (m === 0) { for (let i = 0; i < 10; i++) { const a = i * 0.628 + w * 0.05; p.poly([[300 + Math.cos(a - 0.09) * 120, 560 + Math.sin(a - 0.09) * 120], [300 + Math.cos(a) * 246, 560 + Math.sin(a) * 246], [300 + Math.cos(a + 0.09) * 120, 560 + Math.sin(a + 0.09) * 120]], "#ffe39a", 0); } g.save(); g.translate(300, 570); g.scale(0.86, 0.86); g.translate(-306, -206); lele(p, w, 1); g.restore(); }
  else { p.poly(rrect(110, 560, 490, 690, 20), "#8a8794", 9); p.poly(rrect(128, 574, 472, 674, 12), "#66713a", 6); for (const [x, y, r, col] of [[180, 604, 24, "#e8364f"], [250, 636, 20, "#f5f0e6"], [330, 606, 26, "#2f8fe0"], [410, 634, 22, "#ffb02e"]]) p.ell(x, y, r, r * 0.7, col, 6); for (const x of [200, 300, 400]) p.stroke(curve([x, 540], [x + 24, 505], [x, 470]), 9, "#7c8a44"); const e = Math.max(0, Math.min(1, w)); p.stroke([[150, 440], [150 + 300 * Math.min(1, e * 2), 440 + 250 * Math.min(1, e * 2)]], 40); p.stroke([[150, 440], [150 + 300 * Math.min(1, e * 2), 440 + 250 * Math.min(1, e * 2)]], 24, "#ff3b4e"); if (e > 0.5) { const q = e * 2 - 1; p.stroke([[450, 440], [450 - 300 * q, 440 + 250 * q]], 40); p.stroke([[450, 440], [450 - 300 * q, 440 + 250 * q]], 24, "#ff3b4e"); } } g.restore(); };
/** market receipt, 600x1000 card */
export const bon = (p) => { const P = [[120, 330], [480, 330], [480, 900]]; for (let i = 0; i <= 12; i++) P.push([480 - i * 30, i % 2 ? 926 : 900]); p.poly(P, "#fffaf0", 10); const F = '"Segoe UI Black", Arial'; p.poly(rrect(120, 330, 480, 430, 2), "#ff7a2f", 0); p.poly(P, null, 10); label(p, "PASAR PAGI", 300, 384, "900 52px " + F, "#fffaf0"); p.stroke([[150, 460], [450, 460]], 5, "#cbbfae");
  label(p, "LELE", 300, 536, "900 104px " + F, INK); label(p, "3 EKOR", 300, 624, "900 56px " + F, "#6b5f7a"); p.stroke([[150, 676], [450, 676]], 5, "#cbbfae"); const g = p.g; g.save(); g.translate(300, 780); g.rotate(-0.12); g.lineWidth = 11; g.strokeStyle = "#e8364f"; g.strokeRect(-142, -58, 284, 116); label(p, "LUNAS", 0, 5, "900 78px " + F, "#e8364f"); g.restore(); };
/** one sandal on the hook, 600x1000 card. hook ring at y = 380. side -1 left, 1 right */
export const sandalK = (p, side) => { const g = p.g; p.arc(300, 392, 26, 30, 0, 360, 9, "#cfd9ea"); g.save(); g.translate(300, 640); g.rotate(side * 0.1); g.translate(-300, -640); sandalTop(p, 300, 640, 4.4, "#2fbf71", side); g.restore(); for (let i = 0; i < 3; i++) p.stroke([[250 + i * 50, 905], [250 + i * 50, 940 + (i % 2) * 22]], 9, "#8d9a52"); };
/** pink dipper on the hook, 600x1000 card */
export const gayungK = (p) => { p.arc(300, 392, 26, 30, 0, 360, 9, "#cfd9ea"); p.band([[300, 420], [300, 650]], "#ff4d9a", 34, 9, "round"); p.poly(smoothPts([[200, 650], [400, 650], [386, 840], [360, 868], [240, 868], [214, 840]], 5), "#ff4d9a", 11); p.ell(300, 650, 101, 26, "#c92f74", 9); p.stroke([[232, 700], [242, 810]], 14, "#ff9cc6"); };
/** a diaper seen from above, 600x440 canvas */
export const popok = (p) => { const b = smoothPts([[70, 70], [300, 96], [530, 70], [548, 160], [400, 200], [392, 250], [540, 320], [520, 388], [300, 366], [80, 388], [60, 320], [208, 250], [200, 200], [52, 160]], 6); p.poly(b, "#fffaf0", 13); p.poly(smoothPts([[210, 130], [390, 130], [350, 225], [390, 320], [210, 320], [250, 225]], 6), "#d8ecf6", 8); for (const s of [-1, 1]) p.poly(rrect(300 + s * 200 - 40, 86, 300 + s * 200 + 40, 144, 10), "#3fc1e8", 8); for (const [x, y, r] of [[250, 200, 22], [330, 246, 28], [292, 290, 17]]) p.ell(x, y, r, r * 0.8, "#8a7a45", 0); };
FACE.grin_ngiler = { eye: ["shock", "shock"], brow: [-8, -7], mouth: "laugh" };
/** play money drawn with the pen. sisi 1 = printed back */
export const uangP = (p, x, y, w, a = 0, sisi = 0) => { const h = w / 2, C = Math.cos(a), S = Math.sin(a), R = (dx, dy) => [x + dx * w * C - dy * h * S, y + dx * w * S + dy * h * C], q = (x0, y0, x1, y1) => [R(x0, y0), R(x1, y0), R(x1, y1), R(x0, y1)], F = (s) => "900 " + s * w + 'px "Segoe UI Black", Arial';
  p.poly(q(-0.5, -0.5, 0.5, 0.5), sisi ? "#fff4dd" : "#f4566f", w * 0.04); if (sisi) { p.poly(q(-0.48, -0.46, 0.48, -0.26), "#127c86", 0); label(p, "CUCI KILOAN", ...R(0, 0.02), F(0.125), "#e8432f", 0, a); p.band([R(-0.32, 0.3), R(0.32, 0.3)], "#127c86", w * 0.11, 0, "round"); label(p, "SEHARI JADI", ...R(0, 0.3), F(0.08), "#ffd257", 0, a); return; }
  const b = q(-0.44, -0.38, 0.44, 0.38); p.stroke([...b, b[0]], w * 0.016, "#ffe9d6"); p.ell(...R(-0.25, 0.02), w * 0.145, w * 0.165, "#ffe9d6", w * 0.018); p.ell(...R(-0.25, 0.02), w * 0.108, w * 0.108, "#ffc94d", w * 0.012); for (const s of [-1, 1]) { p.dot(...R(-0.25 + s * 0.04, -0.04), w * 0.013); } p.stroke([R(-0.29, 0.1), R(-0.25, 0.15), R(-0.21, 0.1)], w * 0.014); label(p, "100.000", ...R(0.19, 0.02), F(0.125), "#fff6e8", w * 0.03, a); };
/** talking mouth: w half width, h opening (in u), m mood -1..1 lifts or drops the corners */
export const bicara = (p, mx, my, u, w, h, m = 0) => { const y0 = my - 2.5 * u, c = -2.2 * m * u; if (h < 1.5) { p.stroke(curve([mx - w * 0.85 * u, y0 + 1.5 * u + c], [mx, y0 + 1.5 * u - c * 0.9], [mx + w * 0.85 * u, y0 + 1.5 * u + c], 10), 3.8 * u); return; }
  const top = Math.min(2.4, h * 0.2) * u, S = []; for (let i = 0; i <= 14; i++) { const a = Math.PI + Math.PI * i / 14; S.push([mx + Math.cos(a) * w * u, y0 + Math.sin(a) * top + c * Math.cos(a) ** 2]); } for (let i = 1; i < 18; i++) { const a = Math.PI * i / 18; S.push([mx + Math.cos(a) * w * u, y0 + Math.sin(a) ** 0.85 * h * u + c * Math.cos(a) ** 2]); }
  p.poly(S, "#5a1e28", 0); p.clip(S, () => { if (h > 3) p.ell(mx, y0 - top * 0.4, w * 0.92 * u, Math.min(4.2, h * 0.42) * u, "#ffffff", 0); if (h > 8) p.ell(mx + 0.6 * u, y0 + h * 0.98 * u, w * 0.6 * u, h * 0.34 * u, "#e8697c", 0); }); p.poly(S, null, 3 * u); };
/** insert: a note slides into a trouser pocket. t 0..1 depth, k 0..1 hand pulled away */
export const sakuC = (p, t, k = 0) => { const J = "#3f6fc0", D = "#2c4f94", g = p.g; g.save(); g.translate(-100, 300); p.poly([[62, 190], [538, 190], [606, 1150], [350, 1150], [300, 690], [250, 1150], [-6, 1150]], J, 13);
  p.clip([[62, 190], [538, 190], [606, 1150], [350, 1150], [300, 690], [250, 1150], [-6, 1150]], () => { p.poly([[4, 190], [150, 190], [80, 1150], [-10, 1150]], "#355fa8", 0); for (let i = 0; i < 26; i++) p.stroke([[40 + i * 22, 260], [28 + i * 23.2, 1150]], 2, "#ffffff16"); }); p.stroke([[300, 250], [302, 690]], 7, D); p.stroke([[332, 256], [334, 500], [304, 560]], 4.5, "#ffc94d"); p.stroke([[66, 270], [120, 330], [196, 268]], 0.1);
  p.stroke(curve([84, 262], [128, 380], [54, 430]), 8, D); p.stroke(curve([100, 262], [144, 392], [56, 448]), 4, "#ffc94d");
  const op = curve([386, 262], [420, 398], [562, 452], 18); p.poly([...op, [556, 330], [540, 262]], "#22407c", 7);
  const y = 52 + 346 * t, x = 500 - 32 * t; uangP(p, x, y, 216, -0.16 + 0.1 * t); const dn = [...op, [610, 1150], [362, 1150], [330, 700], [330, 262]]; p.poly(dn, J, 0); p.clip(dn, () => { for (let i = 13; i < 26; i++) p.stroke([[40 + i * 22, 260], [28 + i * 23.2, 1150]], 2, "#ffffff16"); p.stroke([[332, 256], [334, 500], [304, 560]], 4.5, "#ffc94d"); }); p.stroke(op, 9, INK); p.stroke(op.map(([a, b]) => [a - 7, b + 19]), 4.5, "#ffc94d"); p.ell(394, 276, 8, 8, "#ffc94d", 3); p.ell(556, 456, 8, 8, "#ffc94d", 3);
  p.poly([[56, 178], [544, 178], [552, 262], [48, 262]], "#4a7cd0", 12); for (const X of [126, 474]) p.poly(rrect(X - 17, 168, X + 17, 274, 5), J, 7); p.ell(300, 220, 21, 21, "#ffc94d", 8); p.ell(300, 220, 9, 9, "#e0a02a", 3);
  const hy = y - 74 - 170 * k, hx = x + 26 + 210 * k; p.band(curve([hx + 330, hy - 168], [hx + 170, hy - 96], [hx + 40, hy - 14]), "#e8542f", 66, 11, "round"); p.stroke([[hx + 62, hy - 66], [hx + 96, hy - 10]], 7); p.ell(hx + 6, hy, 52, 48, "#cf9a6c", 11); for (let i = 0; i < 3; i++) p.stroke([[hx - 30 + i * 21, hy + 14], [hx - 34 + i * 21, hy + 42]], 6); p.band(curve([hx - 34, hy - 8], [hx - 58, hy + 18], [hx - 40, hy + 46]), "#cf9a6c", 24, 9, "round"); g.restore(); };
/** trousers hanging from two pegs */
export const celanaJ = (p, kotor = 0) => { const J = "#4a74bd", B = [[120, 90], [480, 90], [520, 930], [336, 930], [300, 380], [264, 930], [80, 930]]; p.poly(B, J, 13); p.clip(B, () => { p.poly([[60, 90], [190, 90], [160, 930], [60, 930]], "#3c62a4", 0); if (kotor) for (const [x, y, r] of [[130, 840, 90], [250, 900, 70], [360, 880, 80], [480, 820, 90], [200, 640, 40], [430, 600, 46], [340, 720, 30], [160, 480, 26]]) p.poly(smoothPts(Array.from({ length: 9 }, (_, i) => { const a = i * 0.698, q = r * (0.78 + 0.4 * Math.abs(Math.sin(i * 2.3 + x))); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 1.15]; }), 5), "#7a5434", 4); }); p.poly(B, null, 13); p.poly([[114, 78], [486, 78], [490, 150], [110, 150]], "#5a88d4", 11); p.ell(300, 114, 17, 17, "#ffc94d", 7); p.stroke([[300, 150], [300, 380]], 7); p.stroke(curve([136, 152], [176, 250], [112, 290]), 6); p.stroke(curve([464, 152], [424, 250], [488, 290]), 6); for (const [x, c] of [[176, "#19c3b3"], [424, "#ffc533"]]) { p.poly(rrect(x - 17, 20, x + 17, 128, 6), c, 8); p.stroke([[x - 17, 66], [x + 17, 66]], 6); } };
const cucianH = (p, x, y, u, v) => { const C = [["#ff8a9a", "#ffc94d", "#4fb7b0", "#fff4e0"], ["#4d7cff", "#fff4e0", "#ff8a4c", "#8fd14f"], ["#ffc94d", "#c07bff", "#ff6b4a", "#7fd6e0"]][v]; [[-26, -30, 17, 13], [24, -31, 18, 13], [-4, -40, 20, 14], [-14, -26, 18, 12], [13, -25, 18, 12]].forEach(([a, b, r, s], i) => p.poly(smoothPts([[x + (a - r) * u, y + b * u], [x + (a - r * 0.4) * u, y + (b - s) * u], [x + (a + r * 0.6) * u, y + (b - s * 0.9) * u], [x + (a + r) * u, y + (b + 2) * u], [x + a * u, y + (b + s) * u]], 5), C[i % 4], 2.4 * u)); };
export const sandalB = (p, side) => { sandalTop(p, 300, 640, 4.4, "#2f8fe0", side); p.poly(rrect(282, 330, 318, 450, 6), "#ffc533", 9); p.stroke([[282, 384], [318, 384]], 7); for (let i = 0; i < 2; i++) p.stroke([[275 + i * 50, 905], [275 + i * 50, 935 + i * 20]], 9, "#9be4ff"); };
/** plate of sate on a banana leaf, in the hand. bare = skewers only */
export const sateP = (p, x, y, u, bare = 0) => { p.ell(x, y + 4 * u, 47 * u, 13 * u, "#f7f1e6", 2.8 * u); p.ell(x, y + 2 * u, 37 * u, 9 * u, "#4fa84a", 2 * u); for (let i = 0; i < 6; i++) { const a = -0.62 + i * 0.25, bx = x - 30 * u + i * 7 * u, by = y + 1 * u, L = 60 * u, X = (t) => bx + Math.sin(a) * L * t + 10 * u * t, Y = (t) => by - Math.cos(a) * L * t * 0.72; p.band([[bx, by], [X(1.05), Y(1.05)]], "#e8b878", 2.6 * u, 1.4 * u, "round"); if (!bare) for (let k = 0; k < 4; k++) p.ell(X(0.26 + k * 0.2), Y(0.26 + k * 0.2), 6.4 * u, 5.4 * u, k % 2 ? "#a8521f" : "#8a3f1a", 1.8 * u); } if (!bare) p.ell(x + 22 * u, y + 1 * u, 13 * u, 5 * u, "#c97a34", 1.8 * u); };
const heldProp = (p, kind, hx, hy, u, side, skin) => {
  if (kind === "bag") { // kresek
    p.stroke([[hx - 6 * u, hy + 16 * u], [hx, hy], [hx + 6 * u, hy + 16 * u]], 2.4 * u, INK);
    p.poly(smoothPts([[hx - 9 * u, hy + 14 * u], [hx + 9 * u, hy + 14 * u], [hx + 15 * u, hy + 38 * u], [hx, hy + 44 * u], [hx - 15 * u, hy + 38 * u]]), "#e9f4ff", 2.6 * u);
  } else if (kind === "garam" || kind === "micin") {
    const c = kind === "garam" ? "#2f7fe0" : "#e8364f";
    p.poly(rrect(hx - 15 * u, hy - 34 * u, hx + 15 * u, hy + 4 * u, 3 * u), "#fffaf0", 2.6 * u);
    p.poly(rrect(hx - 15 * u, hy - 26 * u, hx + 15 * u, hy - 8 * u, 1 * u), c, 1.4 * u);
    label(p, kind === "garam" ? "GARAM" : "MICIN", hx, hy - 17 * u, `900 ${8 * u}px "Segoe UI Black", Arial`, "#fff");
  } else if (kind === "phone") {
    p.poly(rrect(hx - 10 * u, hy - 26 * u, hx + 10 * u, hy + 10 * u, 4 * u), "#232838", 2.4 * u);
    p.ell(hx - 4 * u, hy - 19 * u, 3 * u, 3 * u, "#6fd8ff", 1.2 * u);
  } else if (kind === "money") {
    const pts = [[hx - 4 * u, hy - 16 * u], [hx + side * 44 * u, hy - 21 * u], [hx + side * 46 * u, hy + 1 * u], [hx - 2 * u, hy + 7 * u]];
    p.poly(pts, "#d7dde4", 2.6 * u); p.ell(hx + side * 21 * u, hy - 7 * u, 7 * u, 7 * u, "#b3bcc8", 1.2 * u);
    label(p, "2.000", hx + side * 21 * u, hy - 7 * u, `900 ${9.5 * u}px "Segoe UI Black", Arial`, INK, 0, side * -0.1);
  }
  else if (kind === "hp") {
    p.poly(rrect(hx - 13 * u, hy - 40 * u, hx + 13 * u, hy + 8 * u, 5 * u), "#1a1e30", 2.6 * u); p.poly(rrect(hx - 10.5 * u, hy - 37 * u, hx + 10.5 * u, hy + 5 * u, 3 * u), "#49e0ff", 0);
    p.poly([[hx - 10.5 * u, hy - 12 * u], [hx + 10.5 * u, hy - 30 * u], [hx + 10.5 * u, hy + 5 * u], [hx - 10.5 * u, hy + 5 * u]], "#ff5c9a", 0); p.dot(hx, hy - 34 * u, 1.8 * u, "#1a1e30");
  } else if (kind === "map") {
    p.poly([[hx - 26 * u, hy - 26 * u], [hx - 6 * u, hy - 26 * u], [hx - 2 * u, hy - 20 * u], [hx + 26 * u, hy - 20 * u], [hx + 26 * u, hy + 20 * u], [hx - 26 * u, hy + 20 * u]], "#ff3b4e", 2.8 * u);
    p.poly(rrect(hx - 21 * u, hy - 19 * u, hx + 21 * u, hy - 8 * u, 2 * u), "#fff4e0", 1.4 * u); label(p, "TAGIHAN", hx, hy - 13 * u, `900 ${6 * u}px "Segoe UI Black", Arial`, INK);
  } else if (kind === "mapopen") {
    p.poly([[hx - 38 * u, hy - 22 * u], [hx, hy - 14 * u], [hx + 38 * u, hy - 22 * u], [hx + 38 * u, hy + 22 * u], [hx, hy + 30 * u], [hx - 38 * u, hy + 22 * u]], "#ff3b4e", 2.8 * u); p.stroke([[hx, hy - 14 * u], [hx, hy + 30 * u]], 2.2 * u);
  } else if (kind === "buku" || kind === "bukuopen") {
    if (kind === "buku") { p.poly(rrect(hx - 21 * u, hy - 52 * u, hx + 21 * u, hy + 4 * u, 3 * u), "#2f6fe0", 2.8 * u); p.poly(rrect(hx - 21 * u, hy - 52 * u, hx - 14 * u, hy + 4 * u, 1 * u), "#1b3f9a", 1.4 * u); p.poly(rrect(hx - 10 * u, hy - 43 * u, hx + 17 * u, hy - 25 * u, 2 * u), "#fff4e0", 1.6 * u); label(p, "TITIPAN", hx + 3.5 * u, hy - 33.5 * u, `900 ${5.6 * u}px "Segoe UI Black", Arial`, INK); }
    else { p.poly([[hx - 40 * u, hy - 24 * u], [hx, hy - 16 * u], [hx + 40 * u, hy - 24 * u], [hx + 40 * u, hy + 14 * u], [hx, hy + 22 * u], [hx - 40 * u, hy + 14 * u]], "#2f6fe0", 2.8 * u); p.poly([[hx - 35 * u, hy - 26 * u], [hx, hy - 18 * u], [hx, hy + 17 * u], [hx - 35 * u, hy + 10 * u]], "#fffaf0", 1.6 * u); p.poly([[hx + 35 * u, hy - 26 * u], [hx, hy - 18 * u], [hx, hy + 17 * u], [hx + 35 * u, hy + 10 * u]], "#fffaf0", 1.6 * u); }
  } else if (kind === "pen") { p.band([[hx + side * 3 * u, hy - 20 * u], [hx - side * 7 * u, hy + 14 * u]], "#ffc533", 4 * u, 1.6 * u, "round"); }
  else if (kind === "klip") { p.poly(rrect(hx - 22 * u, hy - 50 * u, hx + 22 * u, hy + 10 * u, 3 * u), "#a8703e", 2.8 * u); p.poly(rrect(hx - 17 * u, hy - 43 * u, hx + 17 * u, hy + 5 * u, 1 * u), "#fffaf0", 1.6 * u); p.poly(rrect(hx - 9 * u, hy - 55 * u, hx + 9 * u, hy - 45 * u, 2 * u), "#cfd9ea", 2 * u); label(p, "BANSOS", hx, hy - 35 * u, `900 ${7.6 * u}px "Segoe UI Black", Arial`, "#d3263c"); for (let i = 0; i < 4; i++) p.stroke([[hx - 13 * u, hy - 25 * u + i * 7 * u], [hx + (i % 2 ? 7 : 13) * u, hy - 25 * u + i * 7 * u]], 1.8 * u, "#8f98ad"); }
  else if (kind === "duit") { for (let i = -2; i <= 2; i++) { const a = i * 0.3, C = Math.cos(a), S = Math.sin(a), R = (dx, dy) => [hx + dx * C - dy * S, hy + dx * S + dy * C]; p.poly([R(-9 * u, -47 * u), R(9 * u, -47 * u), R(9 * u, 0), R(-9 * u, 0)], i % 2 ? "#ff6b6b" : "#ff8585", 2 * u); p.ell(...R(0, -34 * u), 4.5 * u, 4.5 * u, "#ffd9d0", 1.1 * u); } }
  else if (kind === "kentong") { p.band([[hx, hy - 30 * u], [hx, hy + 26 * u]], "#d9a34e", 19 * u, 2.6 * u, "round"); p.band([[hx, hy - 16 * u], [hx, hy + 14 * u]], "#4a2c18", 4.6 * u, 0, "round"); for (const j of [-24, 20]) p.stroke([[hx - 9 * u, hy + j * u], [hx + 9 * u, hy + j * u]], 2 * u, "#8a5a2a"); }
  else if (kind === "palu") { p.band([[hx, hy + 12 * u], [hx, hy - 34 * u]], "#a8703e", 5 * u, 2 * u, "round"); p.poly(rrect(hx - 15 * u, hy - 46 * u, hx + 15 * u, hy - 31 * u, 3 * u), "#8b94a6", 2.4 * u); }
  else if (kind === "sandal") sandalTop(p, hx, hy - 34 * u, 0.8 * u, "#2fbf71", 1);
  else if (kind === "bendera") { p.band([[hx, hy + 14 * u], [hx, hy - 58 * u]], "#8a5a3a", 3.6 * u, 1.6 * u, "round"); p.poly([[hx, hy - 58 * u], [hx + side * 44 * u, hy - 50 * u], [hx + side * 40 * u, hy - 26 * u], [hx, hy - 30 * u]], "#e8364f", 2.4 * u); }
  else if (kind === "piala" || kind === "pion") { const G = kind === "pion" ? "#fff4e0" : "#ffc21f", D = kind === "pion" ? "#d8c3a0" : "#d9920f";
    p.poly(rrect(hx - 17 * u, hy - 8 * u, hx + 17 * u, hy + 6 * u, 2 * u), "#5a3a2a", 2.4 * u); if (kind === "pion") { p.poly(smoothPts([[hx - 16 * u, hy - 8 * u], [hx - 7 * u, hy - 22 * u], [hx - 6 * u, hy - 40 * u], [hx + 6 * u, hy - 40 * u], [hx + 7 * u, hy - 22 * u], [hx + 16 * u, hy - 8 * u]], 5), G, 2.4 * u); p.ell(hx, hy - 40 * u, 12 * u, 4 * u, D, 2 * u); p.ell(hx, hy - 52 * u, 11 * u, 11 * u, G, 2.4 * u); }
    else { for (const s of [-1, 1]) p.arc(hx + s * 19 * u, hy - 46 * u, 10 * u, 12 * u, 0, 360, 4 * u, D); p.poly(smoothPts([[hx - 21 * u, hy - 62 * u], [hx + 21 * u, hy - 62 * u], [hx + 17 * u, hy - 38 * u], [hx + 5 * u, hy - 24 * u], [hx + 5 * u, hy - 8 * u], [hx - 5 * u, hy - 8 * u], [hx - 5 * u, hy - 24 * u], [hx - 17 * u, hy - 38 * u]], 5), G, 2.6 * u); label(p, "1", hx, hy - 46 * u, `900 ${20 * u}px "Segoe UI Black", Arial`, "#8a4a0a"); p.stroke([[hx - 13 * u, hy - 56 * u], [hx - 10 * u, hy - 42 * u]], 3 * u, "#fff6c8"); } }
  else if (kind === "godam") { p.band([[hx, hy + 34 * u], [hx, hy - 52 * u]], "#a8703e", 6 * u, 2.2 * u, "round"); p.poly(rrect(hx - 27 * u, hy - 76 * u, hx + 27 * u, hy - 46 * u, 5 * u), "#59627a", 2.8 * u); p.poly(rrect(hx - 27 * u, hy - 76 * u, hx - 18 * u, hy - 46 * u, 3 * u), "#8b94a6", 2 * u); p.stroke([[hx - 11 * u, hy - 69 * u], [hx + 14 * u, hy - 69 * u]], 3 * u, "#aab3c8"); }
  else if (kind === "resi") { p.poly(rrect(hx - 19 * u, hy - 46 * u, hx + 19 * u, hy + 4 * u, 2 * u), "#fffaf0", 2.4 * u); p.poly(rrect(hx - 19 * u, hy - 46 * u, hx + 19 * u, hy - 36 * u, 1 * u), "#ff7a2f", 0); for (let i = 0; i < 3; i++) p.stroke([[hx - 13 * u, hy - 28 * u + i * 9 * u], [hx + (i === 1 ? 5 : 13) * u, hy - 28 * u + i * 9 * u]], 2.2 * u, "#8f98ad"); }
  else if (kind === "selang") { p.band([[hx - side * 16 * u, hy + 5 * u], [hx + side * 6 * u, hy]], "#2fae5f", 8 * u, 2 * u, "round"); p.band([[hx + side * 5 * u, hy], [hx + side * 24 * u, hy - 1 * u]], "#ffc533", 9 * u, 2.2 * u, "butt"); p.band([[hx + side * 23 * u, hy - 1 * u], [hx + side * 31 * u, hy - 1 * u]], "#e8364f", 6 * u, 2 * u, "butt"); }
  else if (kind === "ember") { p.stroke(curve([hx - 17 * u, hy + 16 * u], [hx, hy - 12 * u], [hx + 17 * u, hy + 16 * u]), 2.6 * u, "#cfd9ea"); p.poly([[hx - 20 * u, hy + 14 * u], [hx + 20 * u, hy + 14 * u], [hx + 15 * u, hy + 48 * u], [hx - 15 * u, hy + 48 * u]], "#2f8fe0", 2.8 * u); p.ell(hx, hy + 14 * u, 20 * u, 5.5 * u, "#a9e6ff", 2.4 * u); p.stroke([[hx - 12 * u, hy + 24 * u], [hx - 10 * u, hy + 40 * u]], 3 * u, "#7cc4ff"); }
  else if (kind === "sekop") { p.band([[hx, hy - 34 * u], [hx, hy + 44 * u]], "#c98d4e", 5 * u, 2 * u, "round"); p.poly([[hx - 14 * u, hy + 42 * u], [hx + 14 * u, hy + 42 * u], [hx + 13 * u, hy + 66 * u], [hx, hy + 78 * u], [hx - 13 * u, hy + 66 * u]], "#9aa6ba", 2.6 * u); p.band([[hx - 8 * u, hy - 35 * u], [hx + 8 * u, hy - 35 * u]], "#e8364f", 6 * u, 2 * u, "round"); }
  else if (kind === "spons") { p.poly(rrect(hx - 15 * u, hy - 20 * u, hx + 17 * u, hy + 3 * u, 4 * u), "#ffc533", 2.6 * u); p.poly(rrect(hx - 15 * u, hy - 4 * u, hx + 17 * u, hy + 3 * u, 2 * u), "#2fbf71", 1.6 * u); for (const [a, b, r] of [[-12, -23, 8], [2, -27, 10], [14, -22, 7], [20, -10, 6]]) p.ell(hx + a * u, hy + b * u, r * u, r * u, "#ffffff", 1.8 * u); }
  else if (kind === "karung") { p.poly(smoothPts([[hx - 22 * u, hy - 44 * u], [hx, hy - 38 * u], [hx + 22 * u, hy - 44 * u], [hx + 30 * u, hy - 8 * u], [hx + 24 * u, hy + 12 * u], [hx - 24 * u, hy + 12 * u], [hx - 30 * u, hy - 8 * u]], 6), "#e8d3a2", 2.8 * u); p.band([[hx - 13 * u, hy - 34 * u], [hx + 13 * u, hy - 34 * u]], "#a8703e", 4 * u, 1.4 * u, "round"); label(p, "PASIR", hx, hy - 12 * u, "900 " + 14 * u + 'px "Segoe UI Black", Arial', "#8a5a32"); }
  else if (kind === "putih") { p.band([[hx, hy + 16 * u], [hx, hy - 62 * u]], "#8a5a3a", 4 * u, 1.8 * u, "round"); p.poly(smoothPts([[hx, hy - 62 * u], [hx + side * 24 * u, hy - 57 * u], [hx + side * 48 * u, hy - 63 * u], [hx + side * 46 * u, hy - 32 * u], [hx + side * 23 * u, hy - 27 * u], [hx, hy - 33 * u]], 5), "#ffffff", 2.4 * u); }
  else if (kind === "gulung") { for (const r of [30, 23, 16]) p.ell(hx, hy - 8 * u, r * u, r * 1.05 * u, null, 9 * u); for (const r of [30, 23, 16]) { const e = ellPts(hx, hy - 8 * u, r * u, r * 1.05 * u, 0, 360); p.stroke(e, 5.4 * u, r === 23 ? "#3fc873" : "#2fae5f"); } p.band([[hx + side * 26 * u, hy + 10 * u], [hx + side * 34 * u, hy + 24 * u]], "#ffc533", 7 * u, 2 * u, "butt"); }
  else if (kind === "payung") { const X = hx - side * 24 * u, Y = hy - 34 * u; p.band([[hx, hy + 12 * u], [X, Y - 6 * u]], "#8a5a3a", 4 * u, 1.8 * u, "round"); const top = ellPts(X, Y, 66 * u, 40 * u, 180, 360); p.poly(top, "#e8364f", 0); p.clip(top, () => { for (const i of [-1, 0, 1]) if (i) p.poly([[X, Y - 42 * u], [X + i * 14 * u, Y], [X + i * 40 * u, Y]], "#fff4e0", 0); }); p.poly(top, null, 3 * u); p.band([[X, Y - 40 * u], [X, Y - 47 * u]], "#8a5a3a", 3.4 * u, 1.4 * u, "round"); }
  else if (kind === "gepok") { for (let i = 0; i < 3; i++) { const Y = hy - (6 + i * 9) * u; p.poly(rrect(hx - 24 * u, Y - 10 * u, hx + 24 * u, Y, 1.6 * u), "#e2506a", 2.2 * u); p.poly(rrect(hx - 6 * u, Y - 10 * u, hx + 6 * u, Y, 0.6 * u), "#fffaf0", 1.2 * u); } }
  else if (kind === "keranjang" || kind === "keranjangk" || kind === "keranjangj") keranjang(p, hx, hy, u, kind === "keranjangk" ? 1 : kind === "keranjangj" ? 2 : 0);
  else if (kind === "kue" || kind === "kueg") kueM(p, hx, hy - 12 * u, u * 0.95, "#ff7fb0", kind === "kueg");
  else if (kind === "kueh") kueM(p, hx, hy - 12 * u, u * 0.95, "#7ed36a", 0);
  else if (kind === "celana" || kind === "celanar") { const c = "#5b7fd6", rob = kind === "celanar"; const Y = hy - 4 * u, x = hx - side * 20 * u; p.poly([[x - 21 * u, Y], [x + 21 * u, Y], [x + 24 * u, Y + 58 * u], [x + 6 * u, Y + 58 * u], [x, Y + 24 * u], [x - 6 * u, Y + 58 * u], [x - 24 * u, Y + 58 * u]], c, 2.6 * u); p.band([[x - 21 * u, Y + 3 * u], [x + 21 * u, Y + 3 * u]], "#3f5fb0", 5 * u, 1.8 * u, "butt"); p.ell(x, Y + 3 * u, 2.6 * u, 2.6 * u, "#ffc533", 1.4 * u); p.stroke([[x, Y + 6 * u], [x, Y + 22 * u]], 1.8 * u); if (rob) p.poly([[x - 3 * u, Y + 14 * u], [x + 6 * u, Y + 19 * u], [x + 1 * u, Y + 26 * u], [x + 9 * u, Y + 33 * u], [x + 2 * u, Y + 46 * u], [x - 5 * u, Y + 36 * u], [x - 9 * u, Y + 27 * u]], "#fff4e0", 2.2 * u); }
  else if (kind === "jamu") { p.poly([[hx - 11 * u, hy - 30 * u], [hx + 11 * u, hy - 30 * u], [hx + 8.5 * u, hy + 5 * u], [hx - 8.5 * u, hy + 5 * u]], "#eaf6ff", 2.4 * u); p.poly([[hx - 9.6 * u, hy - 21 * u], [hx + 9.6 * u, hy - 21 * u], [hx + 8 * u, hy + 3 * u], [hx - 8 * u, hy + 3 * u]], "#e08a1e", 0); p.ell(hx, hy - 21 * u, 9.6 * u, 3 * u, "#ffb84a", 1.2 * u); p.stroke([[hx - 6 * u, hy - 16 * u], [hx - 5 * u, hy - 2 * u]], 2.2 * u, "#ffd89a"); }
  else if (kind === "dua") { for (const s of [-1, 1]) p.band([[hx + s * 2.5 * u, hy - 3 * u], [hx + s * 8 * u, hy - 20 * u]], skin, 4.6 * u, 1.8 * u, "round"); }
  else if (kind === "joranp" || kind === "joranmas") { const mas = kind === "joranmas", a = [hx - side * 7 * u, hy + 26 * u], b = [hx + side * 10 * u, hy - 42 * u], c = [hx + side * 40 * u, hy - 112 * u]; p.band(curve(a, b, c), mas ? "#ffc533" : "#a8703e", 3.8 * u, 1.8 * u, "round"); p.band([a, [hx - side * 1 * u, hy + 4 * u]], mas ? "#c9820e" : "#3a3550", 6 * u, 1.8 * u, "round"); p.stroke([c, [c[0] + side * 3 * u, c[1] + 46 * u]], 1.5 * u, "#fffaf0"); p.ell(c[0] + side * 3 * u, c[1] + 50 * u, 4 * u, 5 * u, "#ff3b4e", 1.6 * u); if (mas) { p.ell(hx + side * 9 * u, hy + 4 * u, 8.5 * u, 8.5 * u, "#ff4d7d", 2.2 * u); p.ell(hx + side * 9 * u, hy + 4 * u, 3 * u, 3 * u, "#fff4e0", 1.4 * u); } }
  else if (kind === "sikat") { p.band([[hx - side * 14 * u, hy - 5 * u], [hx + side * 22 * u, hy - 5 * u]], "#ff4d9a", 9 * u, 2.2 * u, "round"); for (let i = 0; i < 6; i++) p.stroke([[hx + side * (-10 + i * 6) * u, hy + 1 * u], [hx + side * (-10 + i * 6) * u, hy + 13 * u]], 3.6 * u, "#fff4e0"); p.poly(rrect(hx + (side > 0 ? -13 : -25) * u, hy + 1 * u, hx + (side > 0 ? 25 : 13) * u, hy + 13 * u, 2 * u), null, 2 * u); }
  else if (kind === "bonk") { p.poly([[hx - 15 * u, hy - 44 * u], [hx + 15 * u, hy - 44 * u], [hx + 15 * u, hy], [hx + 9 * u, hy + 4 * u], [hx + 3 * u, hy], [hx - 3 * u, hy + 4 * u], [hx - 9 * u, hy], [hx - 15 * u, hy + 3 * u]], "#fffaf0", 2.2 * u); p.poly(rrect(hx - 15 * u, hy - 44 * u, hx + 15 * u, hy - 34 * u, 1), "#ff7a2f", 1.4 * u); for (let i = 0; i < 3; i++) p.stroke([[hx - 9 * u, hy - (27 - i * 8) * u], [hx + 9 * u, hy - (27 - i * 8) * u]], 2 * u, i === 1 ? "#e8364f" : "#8a7f98"); }
  else if (kind === "uang" || kind === "brosur") uangP(p, hx + side * 19 * u, hy - 13 * u, 60 * u, side * -0.12, kind === "brosur" ? 1 : 0);
  else if (kind === "kusut") { const KU = (l) => l.map(([a, b]) => [hx + a * u, hy + b * u]); p.poly(KU([[-15, -7], [-12, -17], [-14, -22], [-4, -23], [1, -30], [8, -24], [17, -22], [15, -12], [20, -4], [11, 0], [7, 7], [-2, 3], [-10, 6], [-11, -2]]), "#f4566f", 2.6 * u); p.poly(KU([[-14, -22], [-4, -23], [-6, -13]]), "#c93a5c", 1.4 * u); p.poly(KU([[15, -12], [20, -4], [9, -5]]), "#c93a5c", 1.4 * u); p.stroke([[hx - 7 * u, hy - 17 * u], [hx + 2 * u, hy - 9 * u], [hx + 10 * u, hy - 14 * u]], 1.8 * u); p.stroke([[hx - 9 * u, hy - 4 * u], [hx + 1 * u, hy - 9 * u], [hx + 6 * u, hy + 1 * u]], 1.8 * u); p.poly([[hx - 2 * u, hy - 20 * u], [hx + 6 * u, hy - 19 * u], [hx + 2 * u, hy - 12 * u]], "#fff0d8", 1.4 * u); }
  else if (kind === "cabai") { for (const [a, b, r] of [[-13, -58, -0.4], [-4, -68, -0.1], [6, -64, 0.15], [15, -56, 0.45]]) { p.band(curve([hx + a * 0.6 * u, hy - 36 * u], [hx + a * u, hy + (b + 12) * u], [hx + (a + r * 10) * u, hy + b * u]), a === 6 ? "#ff8a2a" : "#e3263f", 7.5 * u, 2 * u, "round"); p.band([[hx + (a + r * 10) * u, hy + b * u], [hx + (a + r * 16) * u, hy + (b - 8) * u]], "#4fae4a", 3 * u, 1.4 * u, "round"); }
    const K = [[hx - 27 * u, hy - 46 * u], [hx + 27 * u, hy - 46 * u], [hx + 3 * u, hy + 14 * u], [hx - 3 * u, hy + 14 * u]]; p.poly(K, "#fff4dd", 0); p.clip(K, () => { p.poly([[hx - 30 * u, hy - 47 * u], [hx + 30 * u, hy - 47 * u], [hx + 30 * u, hy - 38 * u], [hx - 30 * u, hy - 38 * u]], "#127c86", 0); }); p.poly(K, null, 2.6 * u); label(p, "CUCI", hx, hy - 28 * u, "900 " + 14 * u + 'px "Segoe UI Black", Arial', "#e8432f"); label(p, "KILOAN", hx, hy - 16 * u, "900 " + 7.4 * u + 'px "Segoe UI Black", Arial', "#127c86"); }
  else if (kind === "catat") { p.poly(rrect(hx - 23 * u, hy - 50 * u, hx + 23 * u, hy + 8 * u, 3 * u), "#127c86", 2.8 * u); p.poly(rrect(hx - 18 * u, hy - 44 * u, hx + 18 * u, hy + 3 * u, 1 * u), "#fffaf0", 1.6 * u); for (let i = 0; i < 5; i++) p.band([[hx - 14 * u + i * 7 * u, hy - 54 * u], [hx - 14 * u + i * 7 * u, hy - 46 * u]], "#cfd9ea", 2.6 * u, 1.1 * u, "round"); label(p, "CUCIAN", hx, hy - 36 * u, "900 " + 7.4 * u + 'px "Segoe UI Black", Arial', "#e8432f"); for (let i = 0; i < 4; i++) p.stroke([[hx - 13 * u, hy - 27 * u + i * 7 * u], [hx + (i % 2 ? 6 : 13) * u, hy - 27 * u + i * 7 * u]], 1.8 * u, "#8f98ad"); }
  else if (kind === "kausk") { const X = hx, Y = hy + 38 * u; p.poly(smoothPts([[X - 10 * u, Y - 42 * u], [X + 10 * u, Y - 42 * u], [X + 10 * u, Y - 12 * u], [X + 26 * u, Y - 4 * u], [X + 27 * u, Y + 8 * u], [X + 8 * u, Y + 10 * u], [X - 9 * u, Y + 3 * u]], 5), "#ffc533", 2.6 * u); for (const j of [-34, -24]) p.stroke([[X - 10 * u, Y + j * u], [X + 10 * u, Y + j * u]], 5 * u, "#e8432f"); }
  else if (kind === "lup") { p.band([[hx, hy + 12 * u], [hx, hy - 14 * u]], "#8a5a3a", 6 * u, 2 * u, "round"); const LK = ellPts(hx, hy - 36 * u, 24 * u, 24 * u, 0, 360); p.poly(LK, "#e8f8ff", 3 * u); p.clip(LK, () => { uangP(p, hx - 14 * u, hy - 36 * u, 104 * u, side * -0.06); }); p.stroke(ellPts(hx, hy - 36 * u, 22 * u, 22 * u, 0, 360), 5 * u, "#ffc533"); p.arc(hx, hy - 36 * u, 14 * u, 14 * u, 200, 270, 3 * u, "#ffffff"); }
  else if (kind === "sate") { sateP(p, hx + side * 4 * u, hy - 8 * u, u); }
  else if (kind === "tusukp") { sateP(p, hx + side * 4 * u, hy - 8 * u, u, 1); }
  else if (kind === "tusuk1") { p.band([[hx - 3 * u, hy + 12 * u], [hx + 6 * u, hy - 62 * u]], "#e8b878", 3.4 * u, 1.6 * u, "round"); }
  else if (kind === "sate1") { p.band([[hx - 3 * u, hy + 14 * u], [hx + 6 * u, hy - 66 * u]], "#e8b878", 3.2 * u, 1.6 * u, "round"); for (let i = 0; i < 4; i++) p.poly(smoothPts([[hx - 7 * u + i * 1.6 * u, hy - 14 * u - i * 12 * u], [hx + 8 * u + i * 1.6 * u, hy - 16 * u - i * 12 * u], [hx + 9 * u + i * 1.6 * u, hy - 25 * u - i * 12 * u], [hx - 6 * u + i * 1.6 * u, hy - 24 * u - i * 12 * u]], 4), i % 2 ? "#a4501f" : "#8a3f1a", 2 * u); }
  else if (kind === "tisu") { p.poly(smoothPts([[hx - 16 * u, hy - 14 * u], [hx - 2 * u, hy - 24 * u], [hx + 14 * u, hy - 16 * u], [hx + 17 * u, hy + 2 * u], [hx + 3 * u, hy + 12 * u], [hx - 13 * u, hy + 6 * u]], 5), "#fffdf6", 2.2 * u); p.stroke([[hx - 8 * u, hy - 10 * u], [hx + 2 * u, hy - 2 * u], [hx + 9 * u, hy - 8 * u]], 1.8 * u, "#c9c2cf"); }
  else if (kind === "irus") { p.band([[hx, hy + 14 * u], [hx, hy - 46 * u]], "#8a5a3a", 5 * u, 2 * u, "round"); p.ell(hx, hy - 58 * u, 15 * u, 13 * u, "#c98a52", 2.4 * u); p.ell(hx, hy - 60 * u, 10 * u, 8 * u, "#8a5630", 0); }
  else if (kind === "buku") { p.poly(rrect(hx - 21 * u, hy - 46 * u, hx + 21 * u, hy + 10 * u, 3 * u), "#c4332b", 2.8 * u); p.poly(rrect(hx - 17 * u, hy - 41 * u, hx + 17 * u, hy + 5 * u, 1 * u), "#fffaf0", 1.6 * u); for (let i = 0; i < 5; i++) p.stroke([[hx - 12 * u, hy - 32 * u + i * 7.4 * u], [hx + (i % 2 ? 5 : 12) * u, hy - 32 * u + i * 7.4 * u]], 2 * u, "#8f98ad"); }
  else if (kind === "pena") { p.band([[hx - 3 * u, hy + 5 * u], [hx - 15 * u, hy + 24 * u]], "#2f6fe0", 5 * u, 1.8 * u, "round"); }
  else if (kind === "kopi") { p.poly([[hx - 12 * u, hy - 26 * u], [hx + 12 * u, hy - 26 * u], [hx + 9 * u, hy + 4 * u], [hx - 9 * u, hy + 4 * u]], "#eaf6ff", 2.4 * u); p.poly([[hx - 11 * u, hy - 19 * u], [hx + 11 * u, hy - 19 * u], [hx + 8.6 * u, hy + 2 * u], [hx - 8.6 * u, hy + 2 * u]], "#5a2f1c", 0); p.stroke([[hx - 6 * u, hy - 16 * u], [hx - 5 * u, hy - 4 * u]], 2 * u, "#a8683e"); }
  else if (kind === "sapu") { p.band([[hx, hy + 46 * u], [hx, hy - 48 * u]], "#c98d4e", 4.6 * u, 1.9 * u, "round"); p.poly([[hx - 8 * u, hy - 46 * u], [hx + 8 * u, hy - 46 * u], [hx + 25 * u, hy - 90 * u], [hx - 25 * u, hy - 90 * u]], "#f0b440", 2.6 * u); for (const i of [-1, 0, 1]) p.stroke([[hx + i * 4 * u, hy - 52 * u], [hx + i * 13 * u, hy - 87 * u]], 1.7 * u, "#a8661c"); p.band([[hx - 11 * u, hy - 55 * u], [hx + 11 * u, hy - 55 * u]], "#e8364f", 5 * u, 1.8 * u, "round"); }
  else if (kind === "panci") { p.band([[hx, hy + 6 * u], [hx, hy - 22 * u]], "#3a3550", 6 * u, 2 * u, "round"); p.ell(hx, hy - 47 * u, 30 * u, 29 * u, "#aebad0", 3 * u); p.ell(hx, hy - 47 * u, 21 * u, 20 * u, "#7d8aa6", 2 * u); p.arc(hx, hy - 47 * u, 25 * u, 24 * u, 200, 280, 2.8 * u, "#f4f8ff"); }
  else if (kind === "gelas") { p.poly([[hx - 12 * u, hy - 30 * u], [hx + 12 * u, hy - 30 * u], [hx + 9 * u, hy + 4 * u], [hx - 9 * u, hy + 4 * u]], "#eaf6ff", 2.4 * u); p.poly([[hx - 11 * u, hy - 22 * u], [hx + 11 * u, hy - 22 * u], [hx + 8.6 * u, hy + 2 * u], [hx - 8.6 * u, hy + 2 * u]], "#5a2f1c", 0); p.stroke([[hx - 6 * u, hy - 18 * u], [hx - 5 * u, hy - 4 * u]], 2 * u, "#a8683e"); p.arc(hx + side * 13 * u, hy - 15 * u, 6 * u, 7 * u, side > 0 ? -90 : 90, side > 0 ? 90 : 270, 2.6 * u, "#eaf6ff"); }
  else if (kind === "spidol") { p.band([[hx, hy + 10 * u], [hx, hy - 24 * u]], "#e8364f", 7 * u, 2 * u, "round"); p.band([[hx, hy - 24 * u], [hx, hy - 31 * u]], "#2a2036", 3.6 * u, 1 * u, "butt"); }
  else if (kind === "krupuk") { p.ell(hx + side * 6 * u, hy - 14 * u, 17 * u, 16 * u, "#fff0c4", 2.4 * u); for (const r of [11, 6]) p.arc(hx + side * 6 * u, hy - 14 * u, r * u, r * 0.9 * u, 20, 330, 2 * u, "#e2b96e"); }
  else if (kind === "obeng") { p.band([[hx, hy + 14 * u], [hx, hy - 12 * u]], "#ff3b4e", 9 * u, 2.2 * u, "round"); p.band([[hx, hy - 14 * u], [hx, hy - 44 * u]], "#cfd9ea", 4 * u, 1.8 * u, "butt"); }
  else if (kind === "senter" || kind === "senterx") { if (kind === "senter") p.poly([[hx + side * 14 * u, hy - 12 * u], [hx + side * 125 * u, hy - 50 * u], [hx + side * 125 * u, hy + 34 * u], [hx + side * 14 * u, hy + 4 * u]], "#fff0a855", 0); p.band([[hx - side * 10 * u, hy - 4 * u], [hx + side * 10 * u, hy - 4 * u]], "#3a3550", 10 * u, 2.2 * u, "round"); p.band([[hx + side * 11 * u, hy - 4 * u], [hx + side * 16 * u, hy - 4 * u]], "#ffd23f", 17 * u, 2.2 * u, "butt"); }
  else if (kind === "gigi") toothAt(p, hx, hy - 18 * u, u * 1.05);
  else if (kind === "api") { // long lighter with a live flame
    p.band([[hx, hy + 14 * u], [hx, hy - 30 * u]], "#e3263f", 7 * u, 2.2 * u, "round"); p.band([[hx, hy - 28 * u], [hx, hy - 44 * u]], "#cfd9ea", 4 * u, 1.8 * u, "round");
    p.poly(smoothPts([[hx - 7 * u, hy - 48 * u], [hx - 5 * u, hy - 62 * u], [hx + 1 * u, hy - 76 * u], [hx + 6 * u, hy - 60 * u], [hx + 7 * u, hy - 48 * u], [hx, hy - 43 * u]], 6), "#ff8a2a", 2 * u); p.poly(smoothPts([[hx - 3.5 * u, hy - 48 * u], [hx, hy - 62 * u], [hx + 3.5 * u, hy - 48 * u], [hx, hy - 45 * u]], 6), "#fff3b0", 0);
  } else if (kind === "gayung") { p.band([[hx, hy], [hx + side * 20 * u, hy - 4 * u]], "#ff4d9a", 5 * u, 2 * u, "round"); p.poly([[hx + side * 17 * u, hy - 18 * u], [hx + side * 47 * u, hy - 18 * u], [hx + side * 43 * u, hy + 10 * u], [hx + side * 21 * u, hy + 10 * u]], "#ff4d9a", 2.6 * u); p.poly([[hx + side * 19 * u, hy - 16 * u], [hx + side * 45 * u, hy - 16 * u], [hx + side * 44 * u, hy - 11 * u], [hx + side * 20 * u, hy - 11 * u]], "#6fd8ff", 0);
  } else if (kind === "spatula") { p.band([[hx, hy + 10 * u], [hx, hy - 34 * u]], "#8a5a3a", 4 * u, 1.8 * u, "round"); p.poly(rrect(hx - 11 * u, hy - 60 * u, hx + 11 * u, hy - 32 * u, 4 * u), "#cfd9ea", 2.4 * u); for (const i of [-4, 0, 4]) p.stroke([[hx + i * u, hy - 55 * u], [hx + i * u, hy - 39 * u]], 1.8 * u, "#6b7590");
  } else if (kind === "cup") { p.poly([[hx - 19 * u, hy - 32 * u], [hx + 19 * u, hy - 32 * u], [hx + 14 * u, hy + 10 * u], [hx - 14 * u, hy + 10 * u]], "#fff4e0", 2.6 * u); for (const i of [-1, 0, 1]) p.poly([[hx + i * 13 * u - 3.4 * u, hy - 31 * u], [hx + i * 13 * u + 3.4 * u, hy - 31 * u], [hx + i * 10 * u + 2.6 * u, hy + 9 * u], [hx + i * 10 * u - 2.6 * u, hy + 9 * u]], "#ff3b4e", 0); for (const [a, b] of [[-13, -36], [0, -38], [13, -36], [-7, -45], [7, -45], [0, -52]]) p.ell(hx + a * u, hy + b * u, 8 * u, 7 * u, (a + b) % 2 ? "#fff3d0" : "#ffe08a", 1.8 * u);
  }
  else if (kind === "dus") {
    p.poly(rrect(hx - 34 * u, hy - 46 * u, hx + 34 * u, hy + 10 * u, 2 * u), "#c98d55", 3 * u); p.poly(rrect(hx - 34 * u, hy - 26 * u, hx + 34 * u, hy - 18 * u, 0.5 * u), "#f1d3a2", 1.2 * u); p.stroke([[hx - 34 * u, hy - 46 * u], [hx + 34 * u, hy - 46 * u]], 3 * u);
  }
  p.ell(hx, hy, 6.2 * u, 6.2 * u, skin, 2.2 * u);
};

/** a foot seen from the front, toes outward. kind: colour = flip-flop, "bare", "boot" */
const drawFoot = (p, x, y, s, K, kind, skin, wig, trap) => {
  const X = (a) => x + s * a * K, box = (a, b, c, d, r, col, w) => p.poly(rrect(Math.min(X(a), X(c)), y + b * K, Math.max(X(a), X(c)), y + d * K, r * K), col, w * K);
  if (kind.startsWith("sp")) { const col = kind.slice(2) || "#ffffff"; box(-5, -24, 5, -8, 2, "#fffaf0", 1.7);
    p.poly(smoothPts([[X(-9), y - 3 * K], [X(-9), y - 14 * K], [X(-1), y - 18 * K], [X(6), y - 14 * K], [X(17), y - 11 * K], [X(21), y - 3 * K]], 6), col, 2); box(-10, -4.4, 22, 0, 2, "#fff", 1.8); p.stroke([[X(10), y - 6 * K], [X(3), y - 9 * K], [X(-5), y - 6 * K]], 2.6 * K, "#ffc533"); for (const a of [1, 5]) p.stroke([[X(a), y - 15 * K], [X(a + 4), y - 12 * K]], 1.5 * K, "#fff"); return; }
  if (kind === "boot") {
    box(-5, -25, 5, -8, 2, "#ffd23f", 1.7); box(-5, -21, 5, -17.5, 0.5, "#e8364f", 0.8);
    for (const a of [-5, 1, 8, 15]) box(a - 1.6, -4, a + 1.6, 0, 0.6, "#d9e2ee", 1.3);
    p.poly(smoothPts([[X(-8), y - 4 * K], [X(-8), y - 15 * K], [X(0), y - 17 * K], [X(7), y - 13 * K], [X(18), y - 10 * K], [X(20), y - 4 * K]], 6), "#262238", 2); for (const a of [2, 6, 10]) p.stroke([[X(a), y - 5 * K], [X(a - 3), y - 12 * K]], 1.9 * K, "#fff"); return;
  }
  const lift = kind === "bare" ? 0 : 3.4, red = trap ? mix(skin, "#ff3b3b", 0.55) : skin;
  p.poly(smoothPts([[X(-6), y - (0.6 + lift) * K], [X(-6.5), y - (6 + lift) * K], [X(-1), y - (11 + lift) * K], [X(6), y - (8 + lift) * K], [X(13), y - (5 + lift) * K], [X(14), y - (0.6 + lift) * K]], 6), skin, 1.9 * K);
  for (let i = 3; i >= 0; i--) { const w = Math.sin(wig + i * 0.9) * (wig ? 1.5 : 0); p.ell(X(14.5 - i * 3.5), y - (2.7 + lift) * K - Math.max(0, w) * K, (i ? 2.1 : 3.3) * K, (i ? 2.2 : 3.2) * K, i ? skin : red, 1.4 * K); }
  if (kind !== "bare") { box(-8, -3.8, 18.5, 0, 1.8, kind, 1.7); p.band([[X(1.5), y - 4.6 * K], [X(5), y - 12.4 * K], [X(11), y - 4.6 * K]], mul(kind, [0.78, 0.72, 0.82]), 2.6 * K, 1.2 * K, "round"); }
  if (trap) { const q = trap - 1; p.ell(X(17), y - (4 + lift) * K, (6 + q) * K, (5.6 + q) * K, "#ff4a4a", 1.6 * K); box(14, -2.5 - lift, 39, 0.8 - lift, 0.8, "#d29a62", 1.6); p.stroke([[X(20), y - (2 + lift) * K], [X(20), y - (13 + lift) * K], [X(26), y - (13 + lift) * K], [X(33), y - (2 + lift) * K]], 1.6 * K, "#8d97ab"); p.ell(X(33), y - (4 + lift) * K, 2.6 * K, 2.6 * K, "#cfd9ea", 1.2 * K); }
};
/** flip-flop from above, toes up. side 1 right, -1 left */
const sandalTop = (p, x, y, k, col, side, ghost = 0) => {
  const pts = smoothPts([[-16, -44], [-4, -55], [12, -46], [20, -20], [16, 14], [14, 42], [0, 54], [-14, 42], [-12, 12], [-18, -16]].map(([a, b]) => [x + a * k * side, y + b * k]), 6);
  if (ghost) { const g = p.g; g.save(); g.globalAlpha = ghost; g.setLineDash([9 * k, 8 * k]); g.lineCap = "round"; p.stroke([...pts, pts[0]], 4.6 * k, "#fff4e0"); g.restore(); return; }
  p.poly(pts.map(([a, b]) => [a + 3 * k, b + 6 * k]), mul(col, [0.5, 0.42, 0.6]), 4 * k); p.poly(pts, col, 4.4 * k);
  const S0 = [x - 2 * k * side, y - 32 * k]; for (const s of [-1, 1]) p.band(curve(S0, [x + s * 12 * k, y - 22 * k], [x + s * 14 * k, y + 2 * k]), "#fff4e0", 6 * k, 2.2 * k, "round"); p.ell(S0[0], S0[1], 5 * k, 5 * k, "#fff4e0", 2 * k);
};
const SCOL = ["#ff5c9a", "#ffc533", "#2fbf71", "#4d7cff", "#ff7a2f", "#a06bff", "#19c3b3", "#e8364f", "#8fd14f"];
/** evidence board: nine pairs; gone = how many left ones vanished (fraction shrinks the next), gh = ghosts drawn, pulse 0..1 */
export const papan = (p, gone = 0, gh = 0, pulse = 0) => {
  for (const s of [-1, 1]) p.band([[300 + s * 170, 200], [300 + s * 215, 972]], "#8a5a3a", 26, 8, "round");
  p.poly(rrect(22, 150, 578, 900, 22), "#a8703e", 12); p.poly(rrect(48, 176, 552, 874, 12), "#2b3a5e", 7);
  for (let i = 0; i < 9; i++) { const X = 134 + (i % 3) * 166, Y = 290 + Math.floor(i / 3) * 235, t = Math.min(1, Math.max(0, gone - i)); for (const s of [-1, 1]) p.ell(X + s * 38, Y - 84, 5, 5, "#cfd9ea", 3);
    sandalTop(p, X + 38, Y, 1.42, SCOL[i], 1); if (t < 1) sandalTop(p, X - 38, Y - 40 * t, 1.42 * (1 - t) * (1 + 0.5 * Math.sin(t * 3.14)), SCOL[i], -1); if (gh > i) sandalTop(p, X - 38, Y, 1.42 * (1 + 0.05 * pulse), "", -1, Math.min(1, gh - i) * (0.7 + 0.3 * pulse)); }
};
/** two big bare soles, toes up. o.w wiggle phase, o.uang notes between the toes */
export const telapak = (p, o = {}) => {
  for (const s of [-1, 1]) { const X = 300 + s * 135, sk = "#d9a277", w = o.w || 0; const T0 = [[-s * 62, 500, 47], [-s * 8, 470, 33], [s * 34, 482, 29], [s * 68, 508, 26], [s * 96, 545, 23]];
    if (o.uang) for (const i of [0, 2]) { const [a, b] = T0[i], [c1, d] = T0[i + 1], x = X + (a + c1) / 2, y = (b + d) / 2 - 20; p.poly([[x - 40, y - 96], [x + 34, y - 106], [x + 24, y + 30], [x - 24, y + 34]], "#ff6b6b", 9); label(p, "100", x - 3, y - 58, '900 30px "Segoe UI Black", Arial', "#fff4e0", 0, -0.12); }
    T0.forEach(([a, b, r], i) => { const v = Math.sin(w + i * 0.7 + (s > 0 ? 1.5 : 0)) * 11; p.ell(X + a + v * 0.4, b - v, r, r * 1.12, sk, 11); });
    p.poly(smoothPts([[X - s * 104, 600], [X - s * 40, 530], [X + s * 60, 545], [X + s * 112, 640], [X + s * 92, 790], [X + s * 78, 920], [X, 974], [X - s * 70, 920], [X - s * 58, 780]], 8), sk, 12);
    p.poly(smoothPts([[X - s * 78, 620], [X, 575], [X + s * 80, 640], [X + s * 40, 700], [X - s * 50, 690]], 6), "#efbd95", 0); p.ell(X, 895, 48, 44, "#efbd95", 0); p.arc(X + s * 18, 780, 40, 60, 100, 240, 7, "#a87350"); }
};
/** the prize: a goat from the front. mood bosan | kaget | kesal */
export const kambing = (p, o = {}) => {
  const W0 = "#fff6e6", G = "#d8c4a8", D = "#6b4a3a", m = o.mood || "bosan", ch = o.chew ? Math.sin(o.chew) * 9 : 0, lk = (o.look || 0) * 9;
  for (const [x, c] of [[218, G], [382, G], [252, W0], [348, W0]]) { p.band([[x, 760], [x, 938]], c, 44, 9, "round"); p.poly(rrect(x - 26, 928, x + 26, 975, 8), "#3a2a35", 8); }
  p.ell(300, 700, 158, 142, W0, 12); for (const [x, y] of [[215, 690], [255, 760], [345, 765], [388, 690]]) p.arc(x, y, 22, 16, 20, 160, 6, G);
  for (const s of [-1, 1]) { p.poly(smoothPts([[300 + s * 40, 330], [300 + s * 70, 230], [300 + s * 130, 190], [300 + s * 118, 262], [300 + s * 86, 340]], 6), "#a8927c", 9); for (const t of [0, 1, 2]) p.stroke([[300 + s * (56 + t * 18), 300 - t * 34], [300 + s * (86 + t * 14), 306 - t * 30]], 5, "#6f5d50"); const e = m === "kesal" ? 26 : m === "kaget" ? -40 : 0; p.poly(smoothPts([[300 + s * 92, 372], [300 + s * 170, 350 + e], [300 + s * 228, 388 + e], [300 + s * 165, 414 + e * 0.5], [300 + s * 96, 412]], 6), D, 9); }
  p.poly(smoothPts([[272, 590], [328, 590], [316, 668], [300, 700], [284, 668]], 5), G, 8);
  p.poly(smoothPts([[196, 392], [220, 328], [300, 306], [380, 328], [404, 392], [372, 500], [352, 588], [300, 616], [248, 588], [228, 500]], 7), W0, 12); p.poly(smoothPts([[270, 312], [300, 300], [330, 312], [322, 400], [300, 440], [278, 400]], 6), D, 0);
  for (const s of [-1, 1]) { const x = 300 + s * 62; if (m === "kaget") { p.ell(x, 404, 36, 38, "#fff", 8); p.poly(rrect(x - 15 + lk, 396, x + 15 + lk, 412, 6), INK, 0); } else { p.ell(x, 408, 31, 27, "#ffe9a8", 8); p.poly(rrect(x - 17 + lk, 402, x + 17 + lk, 416, 6), INK, 0); if (!o.blink) p.poly(ellPts(x, 406, 34, 30, 180, 360), W0, 7); else p.ell(x, 408, 32, 28, W0, 7); if (m === "kesal") p.stroke([[x - s * 34, 384], [x + s * 32, 360]], 13); } }
  p.ell(300 + ch * 0.6, 556, 62, 44, "#ffd9c4", 9); for (const s of [-1, 1]) p.ell(300 + s * 20 + ch * 0.6, 540, 8, 6, INK, 0); if (m === "kaget") p.ell(300, 580, 18, 22, "#7a2a35", 7); else p.stroke(curve([268 + ch, 574], [300 + ch * 1.6, m === "kesal" ? 562 : 584], [334 + ch, 572]), 8); if (o.chew) p.stroke(curve([330 + ch, 574], [380 + ch * 2, 590], [410 + ch * 3, 560]), 9, "#4fae4a");
  for (const s of [-1, 1]) p.poly(smoothPts([[300, 690], [300 + s * 92, 640], [300 + s * 104, 740]], 6), "#e8364f", 9); p.ell(300, 692, 25, 25, "#ff6b7d", 8);
};
/** the debt note, unrolling downwards. t 0..1 */
export const nota = (p, t = 1, st = 0) => {
  const y1 = 160 + 800 * t, g = p.g; p.poly([[150, 140], [450, 140], [450, y1], [150, y1]], "#fffaf0", 10); g.save(); g.beginPath(); g.rect(150, 140, 300, y1 - 140); g.clip();
  p.poly([[150, 140], [450, 140], [450, 236], [150, 236]], "#e8364f", 0); label(p, "UTANG", 300, 192, '900 72px "Segoe UI Black", Arial', "#fffaf0");
  for (let i = 0; i < 12; i++) { const y = 290 + i * 56; p.ell(200, y, 21, 15, i % 2 ? "#e0a040" : "#c9822e", 5); p.stroke([[240, y], [330 + (i * 37) % 40, y]], 7, "#b9b2c4"); label(p, "✗", 410, y, '900 34px "Segoe UI Black", Arial', "#e8364f"); } g.restore();
  p.ell(300, y1, 156, 22, "#efe4d0", 9); p.arc(300, y1, 90, 11, 0, 300, 5, "#b7a58c");
  if (st > 0) { g.save(); g.translate(300, 560); g.rotate(-0.2); g.scale(2 - st, 2 - st); g.globalAlpha = Math.min(1, st * 1.4); g.lineWidth = 13; g.strokeStyle = "#d3263c"; g.fillStyle = "#fffaf0"; g.fillRect(-150, -84, 300, 168); g.strokeRect(-150, -84, 300, 168); label(p, "BELUM", 0, -32, '900 66px "Segoe UI Black", Arial', "#d3263c"); label(p, "LUNAS", 0, 38, '900 66px "Segoe UI Black", Arial', "#d3263c"); g.restore(); }
};
/** shins and shoes of somebody sitting. knees at y=770, soles at 975 */
export const kaki = (p, sw = 0) => { for (const s of [-1, 1]) { const X = 300 + s * 52, a = s > 0 ? sw : 0; p.band([[X, 772], [X + s * 8 + a, 945]], "#3b3f5c", 46, 9, "round"); drawFoot(p, X + s * 8 + a, 972, s, 2.5, "#2f8fe0", "#cf9a6c", 0, 0); } };
/** delivery label, big */
export const resi = (p) => {
  p.poly(rrect(30, 190, 570, 860, 20), "#c98d55", 12); p.poly(rrect(62, 222, 538, 828, 12), "#fffaf0", 8); p.poly(rrect(62, 222, 538, 330, 12), "#ff7a2f", 0); label(p, "ANTAR KILAT", 300, 278, '900 58px "Segoe UI Black", Arial', "#fffaf0");
  label(p, "KEPADA", 150, 382, '900 36px "Segoe UI Black", Arial', "#8a7f98"); label(p, "BU TUTI", 300, 460, '900 100px "Segoe UI Black", Arial', INK); p.stroke([[92, 528], [508, 528]], 6, "#d8cfc0"); label(p, "RUMAH NO.", 206, 622, '900 37px "Segoe UI Black", Arial', INK); p.poly(rrect(345, 548, 500, 696, 22), "#e8364f", 8); label(p, "8", 422, 626, '900 130px "Segoe UI Black", Arial', "#fffaf0");
  let x = 96; for (let i = 0; x < 500; i++) { const w = [6, 11, 5, 15, 8][(i * 7) % 5]; p.poly([[x, 726], [x + w, 726], [x + w, 800], [x, 800]], INK, 0); x += w + [6, 9, 7][i % 3]; }
};
/** lap, shins and shoes of somebody on a chair. knees at y=770, soles at 975 */
export const pangku = (p, who, sw = 0) => { const O = CAST[who], d = O.dress; for (const s of [-1, 1]) { const X = 300 + s * (d ? 36 : 52), a = s > 0 ? sw : 0; p.band([[X, 790], [X + s * 8 + a, 945]], d ? O.skin : O.pants, d ? 26 : 46, d ? 6 : 9, "round"); drawFoot(p, X + s * 8 + a, 972, s, 2.5, O.shoe, O.skin, 0, 0); }
  if (d) { const L = smoothPts([[206, 676], [300, 640], [394, 676], [408, 850], [390, 908], [300, 918], [210, 908], [192, 850]], 6); p.poly(L, O.dress, 0); p.clip(L, () => { for (let i = 0; i < 25; i++) p.ell(206 + (i % 5) * 48 + (Math.floor(i / 5) % 2) * 24, 692 + Math.floor(i / 5) * 46, 9, 9, O.dots[i % O.dots.length], 0); p.band([[180, 898], [420, 898]], mix(O.dress, INK, 0.3), 12, 0, "butt"); }); p.poly(L, null, 9); } };
/** crossed legs of somebody on the mat. base at y=975 */
export const sila = (p, who) => { const O = CAST[who]; if (O.dress) { const L = smoothPts([[150, 930], [210, 880], [300, 868], [390, 880], [450, 930], [420, 968], [300, 975], [180, 968]], 6); p.poly(L, O.dress, 0); p.clip(L, () => { for (let i = 0; i < 14; i++) p.ell(170 + (i % 7) * 44, 902 + Math.floor(i / 7) * 42, 9, 9, O.dots[i % O.dots.length], 0); }); p.poly(L, null, 9); return; }
  for (const s of [-1, 1]) { p.band([[300 + s * 128, 922], [300 - s * 46, 950]], O.pants, 50, 9, "round"); p.ell(300 - s * 78, 958, 30, 17, O.shoe, 7); } };
/** somebody at a window. rect 24..576 x 246..754. open 0..1 curtains, warm 0..1 lamp */
export const jendela = (p, who, o, open = 1, warm = 1) => { const R = rrect(24, 246, 576, 754, 4), g = p.g; p.poly(R, mix("#2a2452", "#ffc777", warm), 0); p.clip(R, () => {
    p.poly(rrect(24, 246, 576, 330, 1), mix("#241f48", "#ffdb9a", warm), 0); g.save(); const s = 1.34; g.translate(300 - 300 * s + (o.dx || 0), 505 - 265 * s + (o.dy || 0)); g.scale(s, s); person(p, who, o); g.restore(); p.rot = null;
    if (warm < 1) p.poly(R, "rgba(18,18,62," + (0.74 * (1 - warm)).toFixed(2) + ")", 0);
    for (const e of [-1, 1]) { const w = 290 - 214 * open, x0 = e < 0 ? 24 : 576, x1 = x0 - e * w, col = mix("#1f5b66", "#35c7a6", 0.25 + 0.75 * warm), pts = [[x0, 240]]; for (let i = 0; i <= 8; i++) pts.push([x1 + Math.sin(i * 1.1) * 7, 240 + i * 65]); pts.push([x0, 760]); p.poly(pts, col, 7); for (let i = 1; i < 5; i++) { const x = x0 - e * w * i / 5; p.stroke([[x, 250], [x + e * 4, 752]], 5, mix(col, INK, 0.3)); } } }); p.poly(R, null, 10); };
/** steam */
export const uap = (p, t) => { const g = p.g; g.save(); g.lineCap = "round"; for (let k = 0; k < 3; k++) { const u = (t + k / 3) % 1; g.globalAlpha = 0.62 * Math.sin(Math.PI * u); g.strokeStyle = "#fff4e6"; g.lineWidth = 26 + 22 * u; g.beginPath(); for (let i = 0; i <= 10; i++) { const y = 940 - u * 380 - i * 21, x = 300 + (k - 1) * 74 + Math.sin(i * 0.62 + t * 6.283 + k * 2) * (14 + 26 * u); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.restore(); };
/** the rota. st 0..1 strikes RONDA, ng 0..1 writes NGOPI, rows 0..4 names, ml 0..1 the last name */
export const jadwal = (p, st = 0, ng = 0, rows = 4, ml = 0) => { const F = '"Segoe UI Black", Arial', g = p.g;
  for (const s of [-1, 1]) p.band([[300 + s * 170, 200], [300 + s * 205, 972]], "#8a5a3a", 26, 8, "round"); p.poly(rrect(14, 130, 586, 890, 20), "#a8703e", 12); p.poly(rrect(40, 156, 560, 864, 10), "#fff4dc", 7); p.poly(rrect(40, 156, 560, 392, 10), "#1f3f7a", 0); p.stroke([[40, 392], [560, 392]], 7);
  label(p, "JADWAL", 300, 210, "900 60px " + F, "#fff4dc"); label(p, "RONDA", ng > 0 ? 152 : 300, 314, "900 " + (ng > 0 ? 48 : 92) + "px " + F, st > 0 ? "#8fa6d8" : "#ffc533");
  if (st > 0) { const w = ng > 0 ? 98 : 176, cx = ng > 0 ? 152 : 300; p.stroke([[cx - w, 322], [cx - w + 2 * w * st, 322 - 22 * st]], 15, "#ff4b5c"); }
  if (ng > 0) { g.save(); g.translate(410, 312); g.scale(ng, ng); g.rotate(-0.05); label(p, "NGOPI", 0, 0, "900 78px " + F, "#ffc533"); g.restore(); }
  [["SENIN", "BUDI", "#e8542f"], ["SELASA", "RINI", "#d63a6a"], ["RABU", "JOKO", "#17a398"], ["KAMIS", "SLAMET", "#6f8f3a"], ["JUMAT", "MALING", "#e8364f"]].forEach(([d, n, c], i) => { const y = 446 + i * 88, k = i < 4 ? Math.max(0, Math.min(1, rows - i)) : ml; p.stroke([[60, y + 43], [540, y + 43]], 4, "#dccfae"); g.textAlign = "left"; label(p, d, 150, y, "900 40px " + F, INK); if (k > 0) { g.save(); g.beginPath(); g.rect(258, y - 50, 300 * k, 100); g.clip(); label(p, n, 408, y, "900 " + (i === 4 ? 62 : 54) + "px " + F, c); g.restore(); } }); };
/** sarong cloth pulled from a nail (left, y0) to a waist (right). len in card units */
export const kain = (p, len, sag) => { const n = 16, up = [], dn = []; for (let i = 0; i <= n; i++) { const t = i / n, x = 60 + len * t, y = 560 + sag * Math.sin(Math.PI * t), h = 9 + 32 * t ** 1.6; up.push([x, y - h]); dn.unshift([x, y + h]); } const L = [...up, ...dn]; p.poly(L, "#2b9c84", 0); p.clip(L, () => { for (let i = 1; i < 14; i++) p.stroke([[60 + len * i / 14, 380], [60 + len * i / 14, 760]], 9, i % 2 ? "#ffd66bcc" : "#17685acc"); for (const k of [-0.6, 0, 0.6]) p.stroke(up.map(([x, y], i) => [x, 560 + sag * Math.sin(Math.PI * i / n) + k * (9 + 32 * (i / n) ** 1.6)]), 5, "#17685acc"); }); p.poly(L, null, 9); };
/** pigeon on a 300 x 220 canvas facing right. mode 0..2 wing beats, 3 standing. w = white bird */
export const merpati = (p, m = 3, w = 0) => { const B = w ? "#f6f3ea" : "#8f9dbb", D = w ? "#d8d2c8" : "#69779a", N = w ? "#e9e2d2" : "#4c9a86", y = m === 3 ? 0 : -6;
  if (m === 3) for (const s of [0, 26]) { p.stroke([[128 + s, 168], [130 + s, 204]], 9, INK); p.stroke([[128 + s, 168], [130 + s, 202]], 4, "#ff6a5a"); p.stroke([[122 + s, 206], [146 + s, 206]], 9, INK); p.stroke([[124 + s, 206], [144 + s, 206]], 4, "#ff6a5a"); }
  p.poly(smoothPts([[78, 118 + y], [14, 128 + y], [10, 150 + y], [84, 152 + y]], 6), D, 7);
  if (m < 3) p.poly(m === 0 ? smoothPts([[120, 110], [84, 20], [112, 8], [172, 104]], 6) : m === 1 ? smoothPts([[116, 116], [44, 62], [60, 42], [170, 106]], 6) : smoothPts([[118, 122], [92, 206], [122, 214], [172, 124]], 6), D, 7);
  p.poly(smoothPts([[70, 130 + y], [110, 92 + y], [180, 84 + y], [214, 112 + y], [196, 158 + y], [130, 176 + y], [84, 158 + y]], 7), B, 8);
  p.poly(smoothPts([[184, 120 + y], [182, 70 + y], [222, 60 + y], [230, 110 + y], [212, 136 + y]], 6), N, 0);
  p.ell(214, 62 + y, 29, 27, B, 7); p.poly([[238, 56 + y], [264, 66 + y], [238, 74 + y]], "#ffb347", 6); p.ell(222, 56 + y, 8, 8, "#ff8a2a", 4); p.dot(223, 56 + y, 3.4, INK);
  if (m === 3) { p.poly(smoothPts([[92, 128], [130, 104], [176, 116], [158, 146], [104, 150]], 6), D, 6); for (const x of [112, 134]) p.stroke([[x, 118], [x + 10, 146]], 6, w ? "#b8b0a4" : "#3c4768"); }
  else p.poly(m === 0 ? smoothPts([[128, 116], [108, 26], [146, 10], [190, 108]], 6) : m === 1 ? smoothPts([[124, 122], [68, 78], [92, 52], [190, 110]], 6) : smoothPts([[126, 122], [112, 204], [148, 214], [188, 122]], 6), w ? "#ffffff" : "#a6b3cf", 7); };
/** splash. k 0..1 */
export const ciprat = (p, k, col = "#bfeaff", n = 15) => { const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k ** 3); for (let i = 0; i < n; i++) { const h = Math.abs(Math.sin(i * 91.7 + 2) * 437.5) % 1, a = (i / (n - 1) - 0.5) * 2.5, v = 300 + 330 * h, x = 300 + Math.sin(a) * v * k, y = 960 - Math.cos(a) * v * 1.9 * k + 700 * k * k, r = (13 + 21 * h) * (1 - 0.6 * k); if (y > 985) continue; p.ell(x, y, r, r * 1.15, col, 7 * (1 - 0.5 * k)); if (i % 3 === 0) p.ell(x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, "#ffffffcc", 0); } g.restore(); };
/** wanted poster on a post */
export const poster = (p, t = 1) => {
  p.band([[300, 300], [300, 972]], "#8a5a3a", 34, 9, "round"); const g = p.g; g.save(); g.translate(300, 440); g.rotate((1 - t) * 0.5 - 0.03); g.scale(0.4 + 0.6 * t, 0.4 + 0.6 * t); g.translate(-300, -440);
  p.poly(rrect(78, 110, 522, 770, 10), "#fff4e0", 11); p.poly(rrect(78, 110, 522, 226, 10), "#e8364f", 9); label(p, "DICARI!", 300, 172, '900 84px "Segoe UI Black", Arial', "#fff4e0");
  p.ell(300, 372, 92, 88, "#2b2440", 9); p.poly(smoothPts([[150, 520], [200, 462], [400, 462], [450, 520]], 6), "#2b2440", 9); label(p, "?", 300, 374, '900 120px "Segoe UI Black", Arial', "#ffc533"); 
  label(p, "MALING SANDAL", 300, 582, '900 46px "Segoe UI Black", Arial', INK); label(p, "KIRI", 300, 634, '900 56px "Segoe UI Black", Arial', "#e8364f"); p.poly(rrect(110, 672, 490, 748, 12), "#ffc533", 6); label(p, "Rp500.000", 300, 712, '900 58px "Segoe UI Black", Arial', INK);
  for (const x of [104, 496]) p.ell(x, 134, 10, 10, "#cfd9ea", 5); g.restore();
};
/** stitched patches and a torn hole */
const ragged = (p, x, y, u, k) => {
  for (const [a, b, w, h, r, col] of [[-24, 4, 24, 21, 0.18, "#c9a06a"], [17, 34, 27, 23, -0.2, "#7f9a86"], [-15, 58, 25, 22, -0.1, "#d8c79a"], [25, 78, 22, 20, 0.22, "#a9744f"]]) { const X = x + a * u * k, Y = y + b * u * k, C = Math.cos(r), S = Math.sin(r), R = (dx, dy) => [X + dx * C - dy * S, Y + dx * S + dy * C], W = w * u * k / 2, H = h * u * k / 2; p.poly([R(-W, -H), R(W, -H), R(W, H), R(-W, H)], col, 1.8 * u); for (let i = -1; i <= 1; i++) { p.stroke([R(i * W * 0.6, -H - 3 * u), R(i * W * 0.6, -H + 3 * u)], 1.5 * u); p.stroke([R(i * W * 0.6, H - 3 * u), R(i * W * 0.6, H + 3 * u)], 1.5 * u); } }
};
/** big things carried in front with both hands */
const carryProp = (p, kind, x, y, u, skin) => {
  const R = (a, b, c, d, r, col, w = 2.6) => p.poly(rrect(x + a * u, y + b * u, x + c * u, y + d * u, r * u), col, w * u); let hw = 57, hy = 6;
  if (kind === "tv") { R(-66, -34, 66, 38, 4, "#1c1a2c", 3); R(-61, -29, 61, 33, 2, "#4a5cff", 0); p.poly([[x - 61 * u, y + 33 * u], [x - 10 * u, y - 29 * u], [x + 30 * u, y - 29 * u], [x + 2 * u, y + 33 * u]], "#ff4d8d", 0); p.poly([[x + 2 * u, y + 33 * u], [x + 30 * u, y - 29 * u], [x + 61 * u, y - 29 * u], [x + 61 * u, y + 33 * u]], "#ffc533", 0); label(p, "85\"", x, y + 3 * u, `900 ${30 * u}px "Segoe UI Black", Arial`, "#fff", 5 * u); hw = 66; }
  else if (kind === "ac") { R(-62, -20, 62, 20, 6, "#f4f8ff", 3); R(-54, 6, 54, 14, 2, "#8fa6c4", 1.6); label(p, "2 PK", x + 34 * u, y - 6 * u, `900 ${13 * u}px "Segoe UI Black", Arial`, "#2f6fe0"); p.ell(x - 44 * u, y - 8 * u, 3.4 * u, 3.4 * u, "#3ee08a", 1 * u); hw = 62; hy = 4; }
  else if (kind === "sofa") { R(-62, -36, 62, 18, 12, "#b8325c", 3); R(-50, -6, 50, 26, 6, "#e2527c", 2.4); p.stroke([[x, y - 6 * u], [x, y + 24 * u]], 2 * u); R(-72, -14, -48, 36, 9, "#c93d68", 3); R(48, -14, 72, 36, 9, "#c93d68", 3); hw = 70; hy = 10; }
  else if (kind === "kulkas") { R(-38, -52, 38, 62, 6, "#bfeaff", 3); p.stroke([[x - 38 * u, y - 14 * u], [x + 38 * u, y - 14 * u]], 2.6 * u); R(22, -42, 28, -22, 2, "#fff", 1.6); R(22, -4, 28, 26, 2, "#fff", 1.6); R(-28, -44, 8, -28, 2, "#ff3b4e", 1.6); label(p, "BARU", x - 10 * u, y - 35.5 * u, `900 ${10 * u}px "Segoe UI Black", Arial`, "#fff"); hw = 41; hy = 10; }
  else if (kind === "cooker") { p.ell(x, y + 6 * u, 40 * u, 32 * u, "#ff8fb0", 3 * u); p.ell(x, y - 14 * u, 36 * u, 15 * u, "#ffd4e0", 2.6 * u); R(-8, -36, 8, -26, 3, "#3a3550", 2); p.ell(x, y + 16 * u, 9 * u, 9 * u, "#fff4e0", 2 * u); hw = 42; hy = 10; }
  else if (kind === "timbangan") { R(-66, 12, 66, 32, 4, "#4aa7d8", 3); R(-7, -26, 7, 14, 3, "#e9eef6", 2.4); p.ell(x, y - 32 * u, 27 * u, 27 * u, "#e8364f", 2.8 * u); p.ell(x, y - 32 * u, 20 * u, 20 * u, "#fffaf0", 2 * u); label(p, "KG", x, y - 24 * u, `900 ${10 * u}px "Segoe UI Black", Arial`, INK); p.stroke([[x, y - 32 * u], [x - 9 * u, y - 41 * u]], 2.6 * u, "#e8364f"); hw = 66; hy = 22; }
  else if (kind === "lipat") { uangP(p, x, y - 27 * u, 74 * u, 0); R(-46, -8, 46, 30, 6, "#3f6fc0", 3); R(-46, -8, 46, 4, 5, "#5a88d4", 2.4); p.stroke([[x - 44 * u, y + 17 * u], [x + 44 * u, y + 17 * u]], 2 * u); p.ell(x, y - 2 * u, 3.6 * u, 3.6 * u, "#ffc94d", 1.6 * u); hw = 47; hy = 14; }
  else if (kind.startsWith("cucian")) { const v = +kind[6]; cucianH(p, x, y, u, v); const b = [[x - 45 * u, y - 18 * u], [x + 45 * u, y - 18 * u], [x + 36 * u, y + 30 * u], [x - 36 * u, y + 30 * u]], c = ["#5fd0c6", "#ffb14a", "#ff8a9a"][v]; p.poly(b, c, 3 * u); for (let i = -3; i <= 3; i++) p.stroke([[x + i * 11 * u, y - 8 * u], [x + i * 9.4 * u, y + 20 * u]], 3.4 * u, mix(c, INK, 0.45)); p.band([[x - 46 * u, y - 18 * u], [x + 46 * u, y - 18 * u]], c, 8 * u, 2.4 * u, "round"); hw = 45; hy = -8; }
  else if (kind === "pintu") { R(-46, -40, 46, 116, 3, "#c98a4e", 3.2); for (const i of [-1, 0, 1]) p.stroke([[x + i * 23 * u, y - 38 * u], [x + i * 23 * u, y + 114 * u]], 1.8 * u, "#8a5a32"); for (const j of [-20, 90]) R(-46, j - 6, 46, j + 6, 1, "#a86e3a", 2); R(-24, 12, 24, 44, 4, "#fff4e0", 2.4); label(p, "WC", x, y + 29 * u, `900 ${24 * u}px "Segoe UI Black", Arial`, INK); p.ell(x + 36 * u, y + 52 * u, 5 * u, 5 * u, "#ffc533", 2 * u); hw = 47; hy = 2; }
  for (const s of [-1, 1]) p.ell(x + s * hw * u, y + hy * u, 7 * u, 7 * u, skin, 2.3 * u);
};

const HEM = 0.33;
const lerpN = (a, b, t) => a + (b - a) * t;
/** one full-body character. soles at y=975, centre x=300 */
export const person = (p, key, o = {}) => {
  const O = CAST[key], { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = "hang", tilt = 0, headTilt = 0, bob = 0, step = null, lift = 34,
    legs = "stand", propL, propR, whistle = false, tears = 0, leaf = 0, cape = null, blush = 0, anger = 0, lid2 = false, spread = 0 } = o;
  const light = rad(-120), H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975;
  const dk = o.duduk || 0, torsoBot = sole - (1.38 - 0.6 * dk) * HH - bob * HH, chin = torsoBot - 1.08 * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH, cx = 300, thick = thickAngle(light), ow = 5 * u, gm = o.gemuk || 0, jk = o.jaket || 0, JK = ["#2f6fe0", "#ffb02e", "#7a4fd0"]; H.a *= 1 + 0.13 * gm;
  const dress = !!O.dress, skin = o.pale ? mix(O.skin, "#cfe3b4", o.pale * 0.75) : anger ? mix(O.skin, "#ff5a4a", anger * 0.45) : O.skin;
  p.rot = null;
  // cape (checked sarong) behind everything
  if (cape !== null) {
    p.rot = tilt ? [rad(tilt), cx, hipY] : null;
    const w = (k) => Math.sin(cape + k) * 10 * u, cp = smoothPts([[cx - 30 * u, chin + 4 * u], [cx + 30 * u, chin + 4 * u], [cx + 74 * u + w(0), chin + 70 * u], [cx + 96 * u + w(1), sole - 80 * u + w(2) * 0.5], [cx + 40 * u + w(1.6), sole - 62 * u], [cx - 22 * u + w(2.4), sole - 74 * u], [cx - 48 * u + w(3), chin + 90 * u]], 7);
    p.gradFill(cp, "#e2354d", "#8a1a3a", light);
    p.clip(cp, () => { for (let i = -5; i < 9; i++) { p.stroke([[cx + i * 17 * u, chin - 10 * u], [cx + i * 21 * u + w(i * 0.3), sole]], 3.4 * u, "#ffc94d99"); p.stroke([[cx - 120 * u, chin + i * 24 * u + 30 * u], [cx + 130 * u, chin + i * 24 * u + 30 * u + w(i * 0.4) * 0.6]], 3.4 * u, "#5a123899"); } });
    p.inkRing(cp, ow, thick); p.rot = null;
  }
  // legs
  const legW = dress ? 6.5 * u : 13 * u;
  for (const s of [-1, 1]) {
    const up = step === null ? 0 : Math.max(0, Math.sin(Math.PI * 2 * (step + (s > 0 ? 0.5 : 0)))) * lift + (o.raise ? o.raise[s < 0 ? 0 : 1] : 0);
    let hx = cx + s * 14 * u, fx = cx + s * (20 + spread) * u, fy = sole - 4 * u - up, kx = (hx + fx) / 2 + s * 2 * u, ky = (hipY + fy) / 2;
    if (legs === "jump") { fx = cx + s * 40 * u; fy = sole - (s > 0 ? 70 : 44) * u; kx = cx + s * 48 * u; ky = hipY + 26 * u; }
    if (legs === "crossed") { fx = cx - s * 10 * u; kx = cx + s * 25 * u; }
    if (legs === "crouch") { kx = cx + s * 40 * u; }
    if (dk) { fx = cx + s * (20 + 10 * dk) * u; kx = cx + s * (24 + 20 * dk) * u; ky = lerpN((hipY + fy) / 2, hipY + 6 * u, dk); }
    const pts = dk ? [[hx, hipY], [kx, ky], [fx, fy - (dress ? 0 : 5 * u)]] : curve([hx, hipY], [kx, ky], [fx, fy - (dress ? 0 : 5 * u)]);
    if (legs === "whirl") continue; if (dress) p.band(pts, O.bun || O.sanggul ? skin : mix(O.dress, INK, 0.45), 10 * u, 2 * u, "round"); else p.band(pts, o.pants || O.pants, legW, 2 * u, "round"); if (o.kaki && !dress) for (const [t, r] of [[0.45, 5], [0.62, 7], [0.8, 6], [0.9, 8]]) { const k = Math.min(pts.length - 1, Math.round(t * (pts.length - 1))); p.ell(pts[k][0] + s * 2 * u, pts[k][1], r * u, r * 0.8 * u, "#8a6240", 1.4 * u); }
    drawFoot(p, fx, fy + 4 * u, s, 1.5 * u, (o.feet && o.feet[s < 0 ? 0 : 1]) || O.shoe || "#ffc94d", skin, o.wig || 0, o.trap === s ? 1 + (o.sore || 0) : 0);
  }
  if (legs === "whirl") { const wy = sole - 46 * u, k = o.wh || 0; for (const s of [-1, 1]) { const X = cx + s * 27 * u; p.ell(X, wy + 8 * u, 31 * u, 38 * u, mix(skin, "#ffffff", 0.45), 2.4 * u); for (let i = 0; i < 3; i++) p.arc(X, wy + 8 * u, (26 - i * 7) * u, (33 - i * 8) * u, k * 57 + i * 110, k * 57 + i * 110 + 190, 3 * u, i % 2 ? "#ffffff" : mix(skin, INK, 0.25)); for (let i = 0; i < 3; i++) { const a = k * s + i * 2.094; drawFoot(p, X + Math.cos(a) * 24 * u, wy + 14 * u + Math.sin(a) * 30 * u, s, 1.05 * u, (o.feet && o.feet[0]) || O.shoe, skin, 0, 0); } } }
  // body
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (1 + 0.52 * gm + 0.16 * jk), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.7, egg: 0.1 + 0.16 * gm, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, shY = chin + 0.12 * HH;
  if (o.sarung) { const w = o.sarung === true ? 0 : o.sarung, q_ = 15 * dk, sp = smoothPts([[cx - 31 * u, hipY - 12 * u], [cx + 31 * u, hipY - 12 * u], [cx + (40 + q_) * u + w, hipY + (40 - 24 * dk) * u], [cx + (36 + q_) * u + w * 1.6, sole - 20 * u], [cx + w, sole - 14 * u], [cx - (36 + q_) * u + w * 1.6, sole - 20 * u], [cx - (40 + q_) * u + w, hipY + (40 - 24 * dk) * u]], 6);
    p.poly(sp, "#2b9c84", 0); p.clip(sp, () => { for (let i = -4; i <= 4; i++) { p.stroke([[cx + i * 13 * u, hipY - 20 * u], [cx + i * 13 * u + w * 1.6, sole]], 3.6 * u, i % 2 ? "#ffd66bcc" : "#17685acc"); p.stroke([[cx - 60 * u, hipY + (i + 3) * 14 * u], [cx + 60 * u, hipY + (i + 3) * 14 * u]], 3 * u, i % 2 ? "#17685acc" : "#fff0c899"); } }); p.poly(sp, null, 2.6 * u); p.band([[cx - 30 * u, hipY - 11 * u], [cx + 30 * u, hipY - 11 * u]], "#17685a", 7 * u, 2 * u, "round"); }
  const armCol = dress ? shade(O.dress, 0.8) : jk ? JK[Math.ceil(jk) - 1] : O.shirt;
  const arms = [[-1, L, propL], [1, R, propR]].map(([s, P_, prop]) => { const P0 = POSE[P_] || P_, sx = tcx + s * 0.85 * T.a * (1 - 0.17 * gm); return { s, prop, name: P_, front: P0[4], pts: [[sx, shY], [sx + s * P0[0] * u, shY + P0[1] * u], [sx + s * P0[2] * u, shY + P0[3] * u]] }; });
  const drawArm = (a) => {
    const c = curve(a.pts[0], a.pts[1], a.pts[2]); p.band(c, armCol, (7.5 + 2.6 * jk + 2 * gm) * u, 1.9 * u, "round");
    const [hx, hy] = a.pts[2]; p.ell(hx, hy, 6.2 * u, 6.2 * u, skin, 2.2 * u);
    if (a.name === "point" || a.name === "wag" || a.name === "temple") { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.band([[hx, hy], [hx + dx / l * 15 * u, hy + dy / l * 15 * u]], skin, 3.8 * u, 1.7 * u, "round"); }
    if (a.prop) heldProp(p, a.prop, hx, hy, u, a.s, skin);
  };
  for (const a of arms) if (!a.front) drawArm(a);
  if (dress) {
    const D = { a: 0.5 * W * 0.98 * (1 + 0.32 * gm + 0.16 * dk), b: 0.5 * ((sole - HEM * HH - bob * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.4, egg: 0.32, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - HEM * HH - bob * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light);
    p.clip(dp, () => { let k = 0; for (let y = 0; y < 9; y++) for (let x = -4; x <= 4; x++) { const X = cx + (x + (y % 2) * 0.5) * 21 * u, Y = chin + 28 * u + y * 23 * u, c = O.dots[k++ % O.dots.length]; for (let i = 0; i < 5; i++) { const a = i * 1.257 + k; p.dot(X + Math.cos(a) * 3.4 * u, Y + Math.sin(a) * 3.4 * u, 2.3 * u, c); } p.dot(X, Y, 1.8 * u, "#ff9f43"); }
      if (o.rag) ragged(p, cx, chin + 62 * u, u, 1);
      p.band([[cx - 80 * u, sole - (HEM + 0.14) * HH], [cx + 80 * u, sole - (HEM + 0.14) * HH]], shade(O.dress, 0.7), 5 * u, 0.8 * u); });
    p.inkRing(dp, ow, thick);
  } else {
    const tp = blobPts(tcx, torsoBot - T.b, T);
    const bc = jk ? JK[Math.ceil(jk) - 1] : O.shirt; p.gradFill(tp, bc, mul(bc, SH_CLOTH), light);
    p.clip(tp, () => {
      if (O.stripe) for (let i = 0; i < 9; i++) if (i % 2) p.poly([[tcx - 60 * u, chin + (i * 13 - 12) * u], [tcx + 60 * u, chin + (i * 13 - 12) * u], [tcx + 60 * u, chin + (i * 13 + 1) * u], [tcx - 60 * u, chin + (i * 13 + 1) * u]], O.stripe, 0);
      if (O.vest) {
        for (const s of [-1, 1]) {
          const v = [[tcx + s * 60 * u, chin - 30 * u], [tcx + s * 17 * u, chin - 30 * u], [tcx + s * 6 * u, torsoBot + 8 * u], [tcx + s * 60 * u, torsoBot + 8 * u]];
          p.gradFill(v, O.vest, "#1b4fb0", light); p.poly(v, null, 2.2 * u);
          p.band([[tcx + s * 6 * u, chin + 58 * u], [tcx + s * 60 * u, chin + 58 * u]], "#e9ff6a", 9 * u, 1.3 * u);
          p.band([[tcx + s * 27 * u, chin - 30 * u], [tcx + s * 25 * u, chin + 58 * u]], "#e9ff6a", 7 * u, 1.3 * u);
        }
        // lanyard + badge
        p.stroke([[tcx - 10 * u, chin + 2 * u], [tcx, chin + 34 * u], [tcx + 10 * u, chin + 2 * u]], 1.8 * u, "#19c3b3");
        p.poly(rrect(tcx - 7 * u, chin + 33 * u, tcx + 7 * u, chin + 50 * u, 2 * u), "#fff", 1.6 * u); label(p, "P", tcx, chin + 42 * u, `900 ${13 * u}px "Segoe UI Black", Arial`, "#1f5fd0");
      }
      if (jk) { for (let i = Math.ceil(jk) - 1; i >= 0; i--) { const w = (13 + 11 * i) * u; p.poly([[tcx - w, chin - 20 * u], [tcx + w, chin - 20 * u], [tcx + w * 0.72, torsoBot + 10 * u], [tcx - w * 0.72, torsoBot + 10 * u]], i ? JK[i - 1] : O.shirt, 2 * u); } p.stroke([[tcx, chin], [tcx, torsoBot + 10 * u]], 2 * u); }
      if (O.collar && !jk) { p.poly([[tcx - 22 * u, chin - 10 * u], [tcx, chin + 26 * u], [tcx + 22 * u, chin - 10 * u]], O.collar, 2 * u); p.stroke([[tcx, chin + 26 * u], [tcx, torsoBot + 10 * u]], 2.2 * u); }
      if (o.kancing !== undefined && !jk) for (let j = 0; j < 3; j++) { const y = chin + (42 + 22 * j) * u; if (j >= o.kancing) { p.poly(smoothPts([[tcx, y - 16 * u], [tcx + 11 * u, y], [tcx, y + 16 * u], [tcx - 11 * u, y]], 5), skin, 2.2 * u); if (j === 2) p.ell(tcx, y + 1 * u, 2.4 * u, 3 * u, mix(skin, INK, 0.45), 0); } else { p.ell(tcx, y, 4.6 * u, 4.6 * u, "#fff4e0", 1.8 * u); p.dot(tcx, y, 1.3 * u, INK); if (gm > 0.4) for (const s of [-1, 1]) for (const d of [-5, 4]) p.stroke([[tcx + s * 8 * u, y + d * u], [tcx + s * 20 * u, y + d * 2.2 * u]], 1.7 * u); } }
      if (o.rag) ragged(p, tcx, chin + 30 * u, u, 0.72);
      if (O.badge) { p.poly(rrect(tcx + 8 * u, chin + 20 * u, tcx + 26 * u, chin + 40 * u, 3 * u), O.badge, 1.8 * u); label(p, "P", tcx + 17 * u, chin + 30.5 * u, `900 ${15 * u}px "Segoe UI Black", Arial`, "#1f5fd0"); }
    });
    p.inkRing(tp, ow, thick);
    for (let i = Math.ceil(jk) - 1; i >= 0; i--) p.band(curve([cx - (30 + 8 * i) * u, chin - 8 * u], [cx, chin + (24 + 9 * i) * u], [cx + (30 + 8 * i) * u, chin - 8 * u]), JK[i], 10 * u, 2.2 * u, "round");
  }
  if (o.celemek) { p.stroke([[tcx - 15 * u, chin + 26 * u], [tcx - 20 * u, chin + 2 * u]], 4.4 * u); p.stroke([[tcx + 15 * u, chin + 26 * u], [tcx + 20 * u, chin + 2 * u]], 4.4 * u); const a = smoothPts([[tcx - 17 * u, chin + 25 * u], [tcx, chin + 23 * u], [tcx + 17 * u, chin + 25 * u], [tcx + 25 * u, chin + 58 * u], [tcx + 28 * u, torsoBot + 14 * u], [tcx, torsoBot + 20 * u], [tcx - 28 * u, torsoBot + 14 * u], [tcx - 25 * u, chin + 58 * u]], 5); p.poly(a, "#12708a", 2.6 * u); for (const [x, y, r, c] of [[-4, 64, 9, "#fff1d8"], [9, 56, 5.5, "#ffc94d"], [6, 72, 4, "#ff8a6a"]]) p.ell(tcx + x * u, chin + y * u, r * u, r * u, c, 1.6 * u); }
  if (o.nomor) { const y = chin + (dress ? 74 : 36) * u; p.poly(rrect(tcx - 21 * u, y - 13 * u, tcx + 21 * u, y + 15 * u, 2 * u), "#fffaf0", 2.2 * u); p.poly(rrect(tcx - 21 * u, y - 13 * u, tcx + 21 * u, y - 7 * u, 1 * u), "#e8364f", 0); label(p, o.nomor, tcx, y + 5 * u, `900 ${19 * u}px "Segoe UI Black", Arial`, INK); }
  if (dress && O.hijab) { // hijab drape over shoulders and chest
    const dr = smoothPts([[cx - 26 * u, chin - 16 * u], [cx + 26 * u, chin - 16 * u], [cx + 41 * u, chin + 20 * u], [cx + 24 * u, chin + 42 * u], [cx + 2 * u, chin + 52 * u], [cx - 24 * u, chin + 42 * u], [cx - 41 * u, chin + 20 * u]], 7);
    p.gradFill(dr, O.hijab, mul(O.hijab, [0.72, 0.6, 0.74]), light); p.clip(dr, () => { p.stroke([[cx - 14 * u, chin + 2 * u], [cx + 4 * u, chin + 26 * u], [cx + 2 * u, chin + 50 * u]], 2 * u, mul(O.hijab, [0.6, 0.45, 0.62])); p.stroke([[cx + 20 * u, chin + 4 * u], [cx + 12 * u, chin + 36 * u]], 1.6 * u, mul(O.hijab, [0.6, 0.45, 0.62])); });
    p.inkRing(dr, ow * 0.9, thick);
  }
  // head
  const Ah = tilt + headTilt, [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const setHead = () => { p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null; }; const setBody = () => { p.rot = tilt ? [rad(tilt), cx, hipY] : null; };
  setHead();
  let fW = W, fy = hc;
  if (O.sanggul) { p.ell(cx + 10 * u, hc - H.b * 1.16, 25 * u, 21 * u, O.hair, ow * 0.9); p.arc(cx + 10 * u, hc - H.b * 1.18, 13 * u, 10 * u, 200, 430, 2.2 * u, "#6a4a68"); p.band([[cx - 14 * u, hc - H.b * 1.14], [cx + 32 * u, hc - H.b * 0.98]], "#ff7a9a", 5 * u, 1.8 * u, "round"); p.poly(blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.1, b: H.b * 1.08 }), O.hair, ow * 0.9); }
  if (O.bun) { p.ell(cx + 4 * u, hc - H.b * 1.2, 23 * u, 20 * u, O.hair, ow * 0.9); p.arc(cx + 4 * u, hc - H.b * 1.2, 12 * u, 10 * u, 190, 420, 2 * u, "#a9a2bd"); p.band([[cx - 20 * u, hc - H.b * 1.3], [cx + 30 * u, hc - H.b * 1.08]], "#e8364f", 3.6 * u, 1.5 * u, "round"); }
  if (dress && O.hijab) {
    const hb = blobPts(cx, hc - 0.01 * HH, { ...H, a: H.a * 1.1, b: H.b * 1.12, noise: 0.004 });
    p.shadedFill(hb, O.hijab, mul(O.hijab, [0.72, 0.6, 0.74]), light, H.a * 1.1); p.inkRing(hb, ow, thick);
    p.stroke(ellPts(cx - 20 * u, hc - 0.72 * H.b, 0.4 * H.a, 0.2 * H.b, 200, 290, 0, 14), 3 * u, "#ffffff66");
    const fp = blobPts(cx + 4 * u * facing, hc + 0.05 * HH, { ...H, a: H.a * 0.85, b: H.b * 0.83, asym: 0 });
    p.shadedFill(fp, skin, mul(skin, SH_SKIN), light, H.a * 0.85); p.poly(fp, null, ow * 0.62); fW = W * 0.88; fy = hc + 0.05 * HH;
  } else {
    if (O.hair && !O.sanggul) { const hb = blobPts(cx, hc - 0.05 * HH, { ...H, a: H.a * 1.05, b: H.b * 1.06 }); p.poly(hb, O.hair, 0); }
    const hp = blobPts(cx, hc, H);
    for (const s of [-1, 1]) p.ell(cx + s * 1.0 * H.a, hc + 0.06 * HH, 9 * u, 12 * u, skin, 2.6 * u);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a); p.inkRing(hp, ow, thick);
    if (O.sanggul) { const y1 = hc - 0.1 * H.b, k = 6 * u * facing; const f1 = smoothPts([[cx - H.a * 1.06, y1 + 16 * u], [cx - H.a * 1.04, hc - 0.62 * H.b], [cx - H.a * 0.6, hc - 1.04 * H.b], [cx, hc - 1.12 * H.b], [cx + H.a * 0.6, hc - 1.04 * H.b], [cx + H.a * 1.04, hc - 0.62 * H.b], [cx + H.a * 1.06, y1 + 16 * u], [cx + H.a * 0.9, y1 - 4 * u], [cx + H.a * 0.62, hc - 0.44 * H.b], [cx + 0.12 * H.a + k, hc - 0.7 * H.b], [cx - 0.2 * H.a + k, hc - 0.5 * H.b], [cx - H.a * 0.78, hc - 0.3 * H.b]], 7);
      p.gradFill(f1, "#4a2f4c", O.hair, light); p.poly(f1, null, ow * 0.62); p.stroke(curve([cx + 0.12 * H.a + k, hc - 0.7 * H.b], [cx + 0.3 * H.a, hc - 0.92 * H.b], [cx + 0.16 * H.a, hc - 1.08 * H.b]), 2 * u, "#6a4a68"); p.stroke(ellPts(cx - 18 * u, hc - 0.8 * H.b, 0.34 * H.a, 0.14 * H.b, 195, 290, 0, 12), 3.2 * u, "#ffffff44"); for (const s of [-1, 1]) p.ell(cx + s * 1.02 * H.a, hc + 0.26 * H.b, 3.6 * u, 4.4 * u, "#ffd257", 1.6 * u); }
    if (O.hair && !O.sanggul) { // curly mop
      const c = []; for (let i = 0; i < 11; i++) { const a = rad(188 + i * 16.4); c.push([cx + Math.cos(a) * H.a * 0.93, hc - 0.08 * HH + Math.sin(a) * H.b * 0.92]); }
      for (const [x, y] of c) p.ell(x, y, 17 * u, 15 * u, O.hair, 4.4 * u);
      p.poly(ellPts(cx, hc - 0.24 * HH, H.a * 0.88, H.b * 0.52, 180, 360), O.hair, 0); for (const [x, y] of c) p.ell(x, y, 16 * u, 14 * u, O.hair, 0);
      for (let i = 0; i < 7; i++) p.arc(cx + (i - 3) * 15 * u, hc - H.b * (0.86 - 0.04 * (i - 3) ** 2), 6 * u, 5 * u, 190, 340, 1.8 * u, "#5b4560");
    }
    if (O.beanie) {
      const bn = ellPts(cx, hc - 0.18 * HH, H.a * 1.06, H.b * 0.88, 180, 360); p.shadedFill(bn, O.beanie, "#0c0d14", light, H.a, 0.35); p.poly(bn, null, ow * 0.9);
      p.band([[cx - H.a * 1.04, hc - 0.18 * HH], [cx + H.a * 1.04, hc - 0.18 * HH]], "#3a3f55", 11 * u, 2 * u, "round");
    }
  }
  if (O.peci) { const y0 = hc - 0.5 * H.b, a = smoothPts([[cx - H.a * 0.9, y0 + 3 * u], [cx - H.a * 0.86, y0 - 0.34 * H.b], [cx - H.a * 0.7, y0 - 0.66 * H.b], [cx, y0 - 0.78 * H.b], [cx + H.a * 0.7, y0 - 0.66 * H.b], [cx + H.a * 0.86, y0 - 0.34 * H.b], [cx + H.a * 0.9, y0 + 3 * u], [cx, y0 + 9 * u]], 6); p.gradFill(a, "#3a3650", O.peci, light); p.poly(a, null, ow * 0.9); p.stroke(ellPts(cx - 14 * u, y0 - 0.44 * H.b, 0.4 * H.a, 0.16 * H.b, 200, 290, 0, 12), 3 * u, "#ffffff44"); }
  if (O.topeng) { const mx = cx + 7 * u * facing, my = fy - 5 * u; p.poly(smoothPts([[cx - H.a * 0.99, my - 12 * u], [mx, my - 17 * u], [cx + H.a * 0.99, my - 12 * u], [cx + H.a * 0.99, my + 9 * u], [mx + 17 * u, my + 16 * u], [mx, my + 8 * u], [mx - 17 * u, my + 16 * u], [cx - H.a * 0.99, my + 9 * u]], 5), "#3b355c", 2.4 * u); for (const s of [-1, 1]) p.ell(mx + s * 17 * u, my, 12.5 * u, 11 * u, "#fff6e6", 2 * u); }
  const FM = FACE[expr], fm = FM.mouth; if (o.mulut) FM.mouth = "none"; faceFront(p, cx + (dress ? 3 * u * facing : 0), fy, fW, expr, facing, look, lidOf(blink), !!O.beanie, skin, whistle ? undefined : O.moustache, false); FM.mouth = fm; if (o.mulut) bicara(p, cx + (dress ? 3 * u * facing : 0) + 0.08 * fW * facing, fy + 0.2 * fW, fW / 100, o.mulut[0], o.mulut[1], /smile|grin|laugh|proud|sly/.test(expr) ? 1 : /glare|stern|shout|sad|pained/.test(expr) ? -1 : 0);
  if (O.mask) { // sarong mask over the lower face
    const my = hc + 8 * u, m = smoothPts([[cx - H.a * 1.0, my], [cx, my + 3 * u], [cx + H.a * 1.0, my], [cx + H.a * 0.78, hc + H.b * 0.86], [cx + 3 * u, hc + H.b * 1.16], [cx - H.a * 0.78, hc + H.b * 0.86]], 7);
    p.gradFill(m, O.mask, "#4d1430", light); p.clip(m, () => { for (let i = -5; i <= 5; i++) { p.stroke([[cx + i * 12 * u, my - 8 * u], [cx + i * 9 * u, my + 60 * u]], 1.6 * u, "#ffc94d88"); p.stroke([[cx - 60 * u, my + (i + 5) * 9 * u], [cx + 60 * u, my + (i + 5) * 9 * u]], 1.6 * u, "#ffffff44"); } }); p.poly(m, null, ow * 0.8);
  }
  const fx = cx + 7 * u * facing;
  if (O.cap) { const cy0 = hc - 0.25 * HH, bn = ellPts(cx, cy0, H.a * 1.08, H.b * 0.82, 180, 360); p.shadedFill(bn, O.cap, O.capD || "#c74a12", light, H.a, 0.35); p.poly(bn, null, ow * 0.9); p.poly(ellPts(cx + 14 * u * facing, cy0 + 2 * u, H.a * 1.12, 11 * u, 0, 360), O.capB || "#d9541a", ow * 0.8); label(p, "P", cx + 6 * u * facing, cy0 - 0.42 * H.b, `900 ${24 * u}px "Segoe UI Black", Arial`, "#fff4e0", 5 * u); }
  if (O.shades) { const sy = fy - 5 * u; p.stroke([[fx - 44 * u, sy - 5 * u], [fx + 44 * u, sy - 5 * u]], 3.4 * u); for (const s of [-1, 1]) { p.poly(smoothPts([[fx + s * 4 * u, sy - 8 * u], [fx + s * 32 * u, sy - 9 * u], [fx + s * 30 * u, sy + 8 * u], [fx + s * 16 * u, sy + 12 * u], [fx + s * 6 * u, sy + 6 * u]], 5), "#12101c", 2.4 * u); p.stroke([[fx + s * 17 * u - 6 * u, sy + 4 * u], [fx + s * 17 * u + 3 * u, sy - 5 * u]], 2.6 * u, "#8fb6ff"); } }
  if (o.gold) { const mx = fx + 9 * u, my = fy + 19 * u; if (o.gold === 2) p.poly(rrect(mx - 5 * u, my - 4 * u, mx + 5 * u, my + 6 * u, 2 * u), "#3a1420", 1.4 * u); else { p.poly(rrect(mx - 6 * u, my - 6 * u, mx + 6 * u, my + 7 * u, 2.4 * u), "#ffc21f", 2.2 * u); p.stroke([[mx - 3 * u, my - 2 * u], [mx - 3 * u, my + 3 * u]], 1.8 * u, "#fff6c8"); } }
  if (o.rag) { p.g.save(); p.g.globalAlpha = 0.42; for (const [a, b, r, w] of [[-31, 15, 9, 5], [29, -14, 7, 4], [23, 27, 6, 4]]) p.ell(fx + a * u, fy + b * u, r * u, w * u, "#5a4034", 0); p.g.restore(); p.poly(rrect(fx - 34 * u, fy - 34 * u, fx - 10 * u, fy - 26 * u, 3 * u).map(([x, y]) => [x, y + (x - fx) * 0.3 + 6 * u]), "#ffe3bd", 1.8 * u); }
  if (o.sweat !== undefined) for (let i = 0; i < 6; i++) { const t = (o.sweat + i * 0.37) % 1, X = fx + [-38, 36, -24, 41, -43, 22][i] * u, Y = fy - 34 * u + t * 62 * u; p.poly(smoothPts([[X, Y - 9 * u], [X + 4.6 * u, Y + 2 * u], [X, Y + 7 * u], [X - 4.6 * u, Y + 2 * u]], 5), "#8fdcff", 1.7 * u); }
  if (O.bun) { for (const s of [-1, 1]) { p.arc(fx + s * 30 * u, fy + 15 * u, 8 * u, 6 * u, s > 0 ? 20 : 100, s > 0 ? 80 : 160, 1.5 * u, "#a8714c"); p.arc(fx + s * 35 * u, fy + 4 * u, 6 * u, 5 * u, s > 0 ? 300 : 180, s > 0 ? 380 : 260, 1.4 * u, "#a8714c"); }
    if (!o.nokaca) { for (const s of [-1, 1]) { p.poly(ellPts(fx + s * 17 * u, fy - 5 * u, 14.5 * u, 13.5 * u, 0, 360), "#d8f4ff44", 0); p.stroke(ellPts(fx + s * 17 * u, fy - 5 * u, 14.5 * u, 13.5 * u, 0, 360), 3 * u, "#c98a12"); if (o.glint) p.stroke([[fx + s * 17 * u - 7 * u, fy + 2 * u], [fx + s * 17 * u + 3 * u, fy - 13 * u]], 4.4 * u * o.glint, "#ffffff"); } p.stroke([[fx - 3 * u, fy - 6 * u], [fx + 3 * u, fy - 6 * u]], 2.6 * u, "#c98a12"); } }
  if (o.kaca) { const pk = o.kaca === "pink", sy = fy - 5 * u, col = pk ? "#ff3f94" : "#1a1626"; p.stroke([[fx - 46 * u, sy - (pk ? 7 : 5) * u], [fx + 46 * u, sy - (pk ? 7 : 5) * u]], 2.6 * u, col);
    for (const s of [-1, 1]) { const X = (a) => fx + s * a * u; if (pk) { p.poly(smoothPts([[X(5), sy - 8 * u], [X(22), sy - 11 * u], [X(39), sy - 21 * u], [X(33), sy + 4 * u], [X(20), sy + 11 * u], [X(8), sy + 7 * u]], 5), "#ffd0e688", 7 * u); p.stroke([...smoothPts([[X(5), sy - 8 * u], [X(22), sy - 11 * u], [X(39), sy - 21 * u], [X(33), sy + 4 * u], [X(20), sy + 11 * u], [X(8), sy + 7 * u]], 5), [X(5), sy - 8 * u]], 3.6 * u, col); for (const [a, b] of [[29, -15], [34, -18]]) p.ell(X(a), sy + b * u, 1.9 * u, 1.9 * u, "#fff", 0.8 * u); p.stroke(curve([X(44), sy - 6 * u], [X(54), sy + 26 * u], [X(38), sy + 54 * u]), 2.2 * u, "#ffd23f"); }
      else { const R = rrect(Math.min(X(3), X(35)), sy - 14 * u, Math.max(X(3), X(35)), sy + 13 * u, 8 * u); p.poly(R, "#bfe8ff55", 0); p.stroke([...R, R[0]], 4.6 * u, col); p.stroke([[X(12), sy + 5 * u], [X(20), sy - 7 * u]], 2.4 * u, "#ffffffcc"); } }
    p.stroke([[fx - 5 * u, sy - 5 * u], [fx + 5 * u, sy - 5 * u]], 3.4 * u, col); }
  if (blush) for (const s of [-1, 1]) { p.g.save(); p.g.globalAlpha = blush; p.ell(fx + s * 27 * u, fy + 11 * u, 8 * u, 5 * u, "#ff6f7d", 0); p.g.restore(); }
  if (tears) for (const s of [-1, 1]) { const ty = fy + 6 * u + ((tears * 1.0 + (s > 0 ? 0.45 : 0)) % 1) * 24 * u; p.ell(fx + s * 15 * u, fy + 5 * u, 5 * u, 3.6 * u, "#aee6ff", 1.6 * u); p.ell(fx + s * 17 * u, ty, 3.4 * u, 5.4 * u, "#8fdcff", 1.6 * u); }
  if (leaf) { leafShape(p, cx - 26 * u, hc - H.b * 0.98, 15 * u, -0.5, "#63c74d"); leafShape(p, cx + 30 * u, hc - H.b * 0.8, 12 * u, 0.7, "#8fdc5a"); }
  if (lid2) { p.ell(cx, hc - H.b * 1.0, H.a * 1.0, 11 * u, "#3fb7ff", ow * 0.8); p.poly(rrect(cx - H.a, hc - H.b * 1.0, cx + H.a, hc - H.b * 0.82, 4 * u), "#2b8fd6", ow * 0.8); p.ell(cx, hc - H.b * 1.0, H.a * 0.97, 9 * u, "#6fd0ff", 0); }
  if (whistle) {
    const mx = cx + 8 * u * facing, my = hc + 20 * u;
    for (const s of [-1, 1]) p.ell(mx + s * 24 * u, my - 1 * u, 11 * u, 10 * u, mix(skin, "#ff7a6a", 0.35), 2 * u);   // puffed cheeks
    p.poly(rrect(mx - 9 * u, my - 5 * u, mx + 13 * u, my + 4 * u, 2 * u), "#ffd23f", 2.2 * u); p.ell(mx + 11 * u, my + 5 * u, 9.5 * u, 9.5 * u, "#ffd23f", 2.4 * u); p.ell(mx + 11 * u, my + 5 * u, 3.6 * u, 3.6 * u, "#c98a12", 1.4 * u);
    if (O.moustache) for (const s of [-1, 1]) taper(p, [mx + s * 1.5 * u, my - 8 * u], [mx + s * 16 * u, my - 6 * u], 5 * u, 1.6 * u, O.moustache);
  }
  if (o.tai) { const x = cx - 12 * u, y = hc - H.b * 0.98, r = 17 * u * o.tai; p.poly(smoothPts([[x - r, y], [x - r * 0.4, y - r * 0.55], [x + r * 0.5, y - r * 0.5], [x + r, y + r * 0.1], [x + r * 0.7, y + r * 0.7], [x + r * 0.4, y + r * 2.2], [x + r * 0.1, y + r * 0.8], [x - r * 0.4, y + r * 1.5], [x - r * 0.7, y + r * 0.6]], 5), "#fbfff4", 2.2 * u); p.ell(x, y, r * 0.3, r * 0.2, "#8b9a6a", 0); }
  setBody();
  if (o.lumpur) [[-20, 34, 9], [14, 58, 11], [-8, 82, 12], [22, 22, 7], [-24, 66, 8], [4, 104, 12], [-34, -30, 6], [28, -44, 5]].forEach(([a, b, r], i) => { const q = []; for (let j = 0; j < 8; j++) { const n = j * 0.785 + i, w = r * u * o.lumpur * (0.7 + 0.5 * Math.abs(Math.sin(i * 2 + j * 2.1))); q.push([cx + a * u + Math.cos(n) * w * 1.2, chin + b * u + Math.sin(n) * w]); } p.poly(smoothPts(q, 5), i % 2 ? "#6b4428" : "#7d5231", 1.7 * u); });
  if (o.kartu) { p.stroke([[cx - 14 * u, chin + 4 * u], [cx - 2 * u, chin + 36 * u], [cx + 12 * u, chin + 4 * u]], 2.6 * u, "#e8364f"); p.poly(rrect(cx - 30 * u, chin + 35 * u, cx + 27 * u, chin + 66 * u, 3 * u), "#fffaf0", 2.4 * u); p.poly(rrect(cx - 30 * u, chin + 35 * u, cx + 27 * u, chin + 43 * u, 2 * u), "#2f6fe0", 0); label(p, "KARYAWAN", cx - 1.5 * u, chin + 55 * u, `900 ${9.6 * u}px "Segoe UI Black", Arial`, INK); }
  if (o.rich) { const y0 = chin + 20 * u; for (let i = -4; i <= 4; i++) p.ell(cx + i * 8.4 * u, y0 + 22 * u - i * i * 1.15 * u, 5.4 * u, 5.4 * u, "#ffc21f", 1.9 * u); p.ell(cx, y0 + 33 * u, 9 * u, 9 * u, "#ff3b6b", 2.2 * u); p.dot(cx - 3 * u, y0 + 30 * u, 2.4 * u, "#fff"); }
  for (const a of arms) if (a.front) drawArm(a);
  if (o.carry) carryProp(p, o.carry, cx, chin + 66 * u, u, skin);
  p.rot = null;
};

// ---------------- props drawn as cards ----------------
/** scooter, side view facing right, on a 600 x 440 canvas, ground at y=420 */
export const scooter = (p, o = {}) => {
  const C = o.C || "#ff5d4a", D = o.D || "#c73a3a", cream = "#fff1d6";
  const wheel = (x) => { p.ell(x, 338, 80, 80, "#2a2634", 8); p.ell(x, 338, 52, 52, "#cfd6e2", 6); for (let i = 0; i < 6; i++) { const a = i * 1.047 + (o.spin || 0); p.stroke([[x, 338], [x + Math.cos(a) * 48, 338 + Math.sin(a) * 48]], 7, "#7c869a"); } p.ell(x, 338, 14, 14, cream, 5); p.arc(x, 338, 66, 66, 200, 260, 5, "#ffffff33"); };
  p.stroke([[178, 330], [70, 336]], 22, INK); p.stroke([[178, 330], [70, 336]], 13, "#8b94a6"); // exhaust
  wheel(118); wheel(492);
  p.band([[492, 338], [446, 190], [430, 118]], "#aab3c4", 16, 5, "round");             // fork
  p.poly(smoothPts([[410, 262], [470, 226], [556, 250], [570, 292], [500, 262], [430, 300]]), D, 8);   // front fender
  p.poly(smoothPts([[40, 214], [120, 176], [250, 178], [300, 210], [286, 300], [220, 326], [120, 262], [58, 250]]), C, 9); // rear body
  p.poly(smoothPts([[270, 296], [420, 296], [440, 326], [400, 342], [262, 340], [226, 322]]), "#3a3550", 8);   // floor board
  p.poly(smoothPts([[398, 306], [396, 220], [410, 140], [452, 136], [482, 210], [462, 280], [430, 316]]), C, 9);  // leg shield
  p.poly(smoothPts([[440, 160], [470, 210], [456, 262], [440, 226]], 6), cream, 5);
  p.poly(smoothPts([[66, 196], [70, 158], [150, 146], [240, 158], [292, 172], [292, 196], [200, 196]]), "#2f2a3d", 8);  // seat
  p.stroke([[92, 172], [160, 160], [240, 170]], 4, "#6a6384");
  p.poly(smoothPts([[34, 222], [64, 212], [70, 238], [40, 244]]), "#ffd23f", 6);     // tail lamp
  p.poly(smoothPts([[96, 214], [200, 206], [256, 222], [210, 244], [120, 238]], 6), cream, 5); label(p, o.tag || "MATIC", 176, 225, '900 22px "Segoe UI Black", Arial', D);
  p.poly(smoothPts([[394, 142], [404, 96], [446, 78], [486, 100], [478, 144], [436, 156]]), C, 9);        // head
  p.ell(474, 116, 19, 23, "#fff7c9", 7);
  p.band([[422, 92], [382, 80]], "#2f2a3d", 15, 4, "round"); p.stroke([[424, 88], [414, 34]], 6); p.ell(410, 26, 22, 14, "#bfe8ff", 6, 0, 360, -12);
  if (!o.nokey) { // ignition + hanging key
    p.ell(404, 178, 10, 10, "#cfd6e2", 5); const a = o.key || 0, ex = 404 + Math.sin(a) * 40, ey = 180 + Math.cos(a) * 40; p.stroke([[404, 180], [ex, ey]], 5, "#ffd23f"); p.ell(ex, ey + 8, 12, 12, "#19c3b3", 5);
  }
  if (o.mud) { const g = p.g, B = [[80, 226, 34], [150, 300, 40], [214, 250, 30], [262, 316, 36], [340, 320, 34], [430, 270, 36], [470, 240, 26], [120, 206, 20], [300, 300, 30], [540, 262, 28], [420, 180, 22], [190, 180, 16], [60, 260, 26], [444, 118, 16]]; B.forEach(([x, y, r], i) => { const k = Math.max(0, Math.min(1, o.mud * B.length - i)); if (k <= 0) return; const q = []; for (let j = 0; j < 9; j++) { const a = j * 0.698 + i, w = r * k * (0.72 + 0.5 * Math.abs(Math.sin(i * 3 + j * 2.3))); q.push([x + Math.cos(a) * w * 1.2, y + Math.sin(a) * w]); } p.poly(smoothPts(q, 5), i % 3 ? "#6b4428" : "#7d5231", 4); }); for (const x of [118, 492]) p.arc(x, 338, 70, 70, 200, 200 + 300 * o.mud, 20, "#6b4428"); }
  if (o.busa) for (let i = 0; i < 22; i++) { const x = 60 + (i * 97) % 450, y = 130 + (i * 61) % 190, r = (16 + (i * 7) % 20) * o.busa * (1 + 0.12 * Math.sin((o.bt || 0) + i)); p.ell(x, y, r, r, i % 4 ? "#ffffff" : "#d9f4ff", 4); p.arc(x, y, r * 0.6, r * 0.6, 200, 270, 3, "#9fdcff"); }
  if (o.kotor) [[170, 160, 30], [250, 172, 22], [440, 92, 26], [110, 200, 24], [330, 318, 22], [430, 210, 24], [540, 252, 20], [210, 214, 26]].slice(0, o.kotor).forEach(([x, y, r], i) => { p.poly(smoothPts([[x - r, y], [x - r * 0.5, y - r * 0.6], [x + r * 0.4, y - r * 0.6], [x + r, y], [x + r * 0.6, y + r * 0.6], [x + r * 0.3, y + r * 1.9], [x, y + r * 0.7], [x - r * 0.4, y + r * 1.3], [x - r * 0.7, y + r * 0.5]], 5), "#fbfff4", 4); p.ell(x, y - r * 0.1, r * 0.3, r * 0.22, "#8b9a6a", 0); });
  // number plate, parody
  p.poly(rrect(24, 262, 96, 292, 5), "#fff", 5); label(p, o.plate || "BARU", 60, 278, '900 19px "Segoe UI Black", Arial', INK);
};
/** ignition close-up: shield, slot, swinging key with tag. 600x1000 */
export const keyClose = (p, a = 0, glow = 0, hand = 0) => {
  p.poly(smoothPts([[40, 1100], [70, 520], [180, 360], [430, 350], [545, 520], [570, 1100]]), "#ff5d4a", 14);
  p.poly(smoothPts([[120, 1100], [140, 600], [220, 470], [390, 465], [470, 600], [490, 1100]]), "#e0463f", 0);
  p.stroke([[112, 600], [180, 440], [260, 400]], 12, "#ffffff66");
  p.ell(300, 560, 82, 82, "#3a3550", 11); p.ell(300, 560, 60, 60, "#cfd6e2", 8); p.stroke([[300, 528], [300, 592]], 13);
  label(p, "ON", 390, 500, '900 30px "Segoe UI Black", Arial', "#fff"); label(p, "OFF", 206, 500, '900 30px "Segoe UI Black", Arial', "#fff");
  const g = p.g; g.save(); g.translate(300, 566); g.rotate(a);
  const q0 = p.rot; p.rot = null;
  p.poly(rrect(-34, -14, 34, 52, 14), "#ffd23f", 9); p.ell(0, 36, 11, 11, "#3a3550", 6);
  p.stroke([[0, 40], [0, 110]], 7, "#e8edf5"); p.ell(0, 118, 17, 17, null, 8);
  p.poly(rrect(-66, 134, 66, 226, 20), "#19c3b3", 10); p.ell(0, 152, 8, 8, "#fff4e0", 5); label(p, "MOTOR", 0, 182, '900 28px "Segoe UI Black", Arial', "#fff"); label(p, "NENENG", 0, 208, '900 22px "Segoe UI Black", Arial', "#fff4e0");
  p.rot = q0; g.restore();
  if (glow > 0) { g.save(); g.globalAlpha = glow; for (let i = 0; i < 8; i++) { const b = i * 0.785; p.stroke([[300 + Math.cos(b) * 112, 560 + Math.sin(b) * 112], [300 + Math.cos(b) * 142, 560 + Math.sin(b) * 142]], 11, "#fff3b0"); } g.restore(); }
  if (hand > 0) { const hx = 720 - hand * 270, hy = 700 - hand * 20; p.band([[760, 900], [hx + 60, hy + 30]], "#2b2f40", 78, 10, "round"); p.band([[760, 900], [hx + 100, hy + 66]], "#ece6da", 30, 0, "butt"); p.ell(hx + 34, hy + 10, 56, 48, "#dfac80", 11); for (let i = 0; i < 3; i++) p.band([[hx + 20, hy - 14 + i * 22], [hx - 52 + i * 8, hy - 26 + i * 24]], "#dfac80", 20, 8, "round"); }
};
/** flower pot with the hidden phone. phone 0..1 slide-in. 600x1000 */
export const flowerPot = (p, phone = 0, sway = 0, rec = 0) => {
  const fl = (x, y, r, c) => { for (let i = 0; i < 6; i++) { const a = i * 1.047 + x; p.ell(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.55, r * 0.55, c, 6); } p.ell(x, y, r * 0.46, r * 0.46, "#ffd23f", 6); };
  const S = (x, y) => [x + sway * (720 - y) * 0.06, y];
  for (const [x, y] of [[170, 380], [300, 250], [440, 360], [230, 470], [390, 480]]) p.stroke(curve([300, 720], [(300 + x) / 2, (720 + y) / 2 + 20], S(x, y)), 11, "#2f8f4e");
  for (const [x, y, a, r] of [[120, 560, 0.5, 92], [470, 560, -0.6, 95], [210, 610, 0.2, 80], [400, 620, -0.2, 84], [300, 430, 1.4, 76], [110, 450, 0.9, 62], [500, 450, 2.2, 62]]) leafShape(p, S(x, y)[0], y, r, a, r > 85 ? "#38a85a" : "#5cc96a");
  fl(...S(170, 370), 54, "#ff5c8a"); fl(...S(300, 240), 62, "#ff8f3f"); fl(...S(446, 350), 54, "#c56bff");
  if (phone > 0) {
    const y0 = 730 - phone * 300, a = -0.05; const R = (x, y) => [300 + (x - 300) * Math.cos(a) - (y - y0) * Math.sin(a), y0 + (x - 300) * Math.sin(a) + (y - y0) * Math.cos(a)];
    p.poly(rrect(212, y0, 388, y0 + 350, 30).map(([x, y]) => R(x, y)), "#20263a", 11); p.poly(rrect(224, y0 + 12, 376, y0 + 338, 22).map(([x, y]) => R(x, y)), "#2f3a5c", 0);
    const c = R(256, y0 + 52); p.poly(rrect(228, y0 + 18, 318, y0 + 128, 24).map(([x, y]) => R(x, y)), "#151a2a", 5); p.ell(c[0], c[1], 24, 24, "#0b0f1c", 6); p.ell(c[0], c[1], 13, 13, "#52c8ff", 0); p.dot(c[0] - 5, c[1] - 6, 5, "#fff"); const d = R(256, y0 + 102); p.ell(d[0], d[1], 16, 16, "#0b0f1c", 5); p.dot(d[0], d[1], 7, "#8d6bff");
    const e = R(300, y0 + 40); p.dot(e[0], e[1], 8, rec ? "#ff3344" : "#6b2330"); if (rec) { p.g.save(); p.g.globalAlpha = 0.35; p.dot(e[0], e[1], 20, "#ff3344"); p.g.restore(); }
  }
  for (const [x, y, a, r] of [[232, 690, 0.4, 66], [372, 694, -0.4, 66], [300, 712, 0.05, 58]]) leafShape(p, x, y, r, a, "#46b862");
  p.poly(smoothPts([[150, 740], [450, 740], [420, 960], [392, 978], [208, 978], [180, 960]], 5), "#e2683c", 12);
  p.poly(rrect(128, 700, 472, 764, 14), "#f5834f", 12); p.stroke([[176, 800], [196, 930]], 14, "#ffffff55");
  p.clip(rrect(150, 790, 450, 900, 4), () => { for (let i = 0; i < 9; i++) p.stroke([[140 + i * 40, 880], [160 + i * 40, 820], [180 + i * 40, 880]], 9, "#ffd9a8"); });
};
export const eyesInLeaves = (p, blink) => { for (const s of [-1, 1]) { if (blink > 0.5) p.stroke([[300 + s * 70 - 34, 500], [300 + s * 70 + 34, 500]], 14); else { p.ell(300 + s * 70, 500, 46, 46, "#ffffff", 12); p.dot(300 + s * 70 - 12, 508, 20); } } };
export const cat = (p, t) => {
  const w = Math.sin(t) * 40; p.stroke(curve([430, 900], [540, 850], [520 + w, 730]), 40, INK); p.stroke(curve([430, 900], [540, 850], [520 + w, 730]), 26, "#ff9f43");
  p.poly(smoothPts([[190, 975], [170, 850], [250, 770], [380, 790], [450, 880], [440, 975]]), "#ff9f43", 12);
  p.poly([[150, 720], [150, 620], [220, 670]], "#ff9f43", 11); p.poly([[330, 720], [335, 620], [262, 668]], "#ff9f43", 11);
  p.ell(242, 740, 104, 88, "#ff9f43", 12); for (const s of [-1, 1]) p.arc(242 + s * 42, 742, 18, 12, 20, 160, 8); p.ell(242, 768, 10, 7, "#ff5c8a", 4); p.arc(230, 776, 12, 8, 0, 180, 5); p.arc(254, 776, 12, 8, 0, 180, 5);
  for (const i of [-1, 0, 1]) p.stroke([[242 + i * 20, 664], [242 + i * 16, 690]], 9, "#d9701c");
};
export const kresek = (p, t) => { p.poly(smoothPts([[200, 420], [300, 380 + 20 * Math.sin(t)], [410, 430], [440, 560], [360, 640], [240, 630], [170, 540]]), "#dff0ff", 14); p.stroke([[240, 430], [230, 340], [280, 400]], 12); p.stroke([[350, 420], [390, 330], [390, 430]], 12); p.stroke([[260, 500], [300, 590]], 8, "#9fc4e6"); };
export const fxLeaf = (p, col) => leafShape(p, 300, 500, 170, 0, col);
export const fxDust = (p, k, col = "#ffe6c2") => { const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = 60 + 190 * (1 - (1 - k) ** 3); p.ell(300 + Math.cos(a) * r, 560 + Math.sin(a) * r * 0.75, (95 + (i % 3) * 22) * (1 - k * 0.55), (85 + (i % 3) * 20) * (1 - k * 0.55), col, 13 * (1 - k)); } if (k < 0.45) p.ell(300, 560, 190 * (1 - k), 170 * (1 - k), "#fffaf0", 0); g.restore(); };
export const glow = (p, col) => { const g = p.g, gr = g.createRadialGradient(300, 500, 0, 300, 500, 290); gr.addColorStop(0, col + "cc"); gr.addColorStop(0.4, col + "55"); gr.addColorStop(1, col + "00"); g.fillStyle = gr; g.fillRect(0, 0, 600, 1000); };

/** oversized sport bike, side view facing right, 600 x 440, ground at y=420 */
export const moge = (p, o = {}) => {
  const C = "#1f6fff", D = "#123c9c", Y = "#ffd23f", mir = (x, fn) => { p.g.save(); if (o.flip) { p.g.translate(2 * x, 0); p.g.scale(-1, 1); } fn(); p.g.restore(); };
  const wheel = (x) => { p.ell(x, 326, 93, 93, "#211d2b", 9); p.ell(x, 326, 60, 60, "#ff5d4a", 6); p.ell(x, 326, 44, 44, "#2a2634", 5); for (let i = 0; i < 5; i++) { const a = i * 1.257 + (o.spin || 0); p.stroke([[x, 326], [x + Math.cos(a) * 54, 326 + Math.sin(a) * 54]], 10, "#ff8a5c"); } p.ell(x, 326, 15, 15, "#fff1d6", 5); };
  p.band([[110, 326], [250, 300]], "#8b94a6", 18, 6, "round"); wheel(110); wheel(494); p.band([[494, 326], [440, 176], [424, 128]], "#e8edf5", 18, 6, "round");
  p.poly(smoothPts([[190, 262], [330, 250], [392, 268], [372, 350], [230, 360], [186, 320]]), "#3a3550", 9); for (let i = 0; i < 4; i++) p.stroke([[232 + i * 34, 280], [226 + i * 34, 338]], 8, "#7c869a");
  p.band([[300, 352], [180, 366], [40, 318]], "#cfd6e2", 22, 6, "round"); p.ell(42, 318, 16, 16, "#2a2634", 5);
  p.poly(smoothPts([[24, 142], [120, 168], [214, 196], [204, 236], [130, 222], [58, 178]]), C, 9); p.poly(smoothPts([[70, 144], [150, 152], [232, 186], [210, 202], [130, 180]]), "#2f2a3d", 7);
  p.poly(smoothPts([[206, 196], [250, 136], [340, 120], [404, 148], [392, 226], [300, 246], [226, 234]]), C, 9); p.poly(smoothPts([[250, 170], [330, 146], [388, 166], [330, 190], [270, 196]]), Y, 5); mir(318, () => label(p, "1000cc", 318, 214, '900 30px "Segoe UI Black", Arial', "#fff", 6));
  p.poly(smoothPts([[380, 140], [430, 84], [512, 116], [540, 172], [476, 214], [420, 300], [376, 262]]), C, 9); p.poly(smoothPts([[420, 92], [446, 44], [494, 78], [500, 116]]), "#bfe8ffcc", 7); p.ell(508, 156, 22, 17, "#fff7c9", 7, 0, 360, 24); p.poly(smoothPts([[404, 244], [452, 206], [430, 286]]), Y, 4);
  p.band([[424, 118], [384, 98]], "#2f2a3d", 15, 4, "round"); p.poly(rrect(6, 184, 66, 212, 5), "#fff", 5); mir(36, () => label(p, "BARU", 36, 199, '900 18px "Segoe UI Black", Arial', INK)); p.stroke([[214, 356], [190, 416]], 9);
};
export const fxChip = (p, col) => { p.poly([[150, 470], [270, 380], [430, 420], [460, 540], [330, 620], [190, 580]], col, 14); };


/** hen. o.look 0 side, 1 stares at the camera; o.ice cone in the beak; o.step 0..1; o.bag suitcase. 600x1000, feet at 975 */
export const ayam = (p, o = {}) => {
  const W = "#fff4e0", S = "#f0d3b0", Rr = "#ff3b4e", O = "#ff9a2e", b = o.bob || 0;
  for (const s of [0, 0.5]) { const a = o.step === undefined ? 0 : Math.sin(6.283 * (o.step + s)), l = Math.max(0, Math.cos(6.283 * (o.step + s))) * (o.step === undefined ? 0 : 46), x = 270 + s * 90 + a * 58; p.stroke([[275 + s * 90, 830], [x, 962 - l]], 27, INK); p.stroke([[275 + s * 90, 830], [x, 962 - l]], 13, O); p.stroke([[x - 20, 966 - l], [x + 44, 966 - l]], 26, INK); p.stroke([[x - 20, 966 - l], [x + 44, 966 - l]], 12, O); }
  const y = b * 14;
  p.poly(smoothPts([[150, 700 + y], [50, 560 + y], [104, 552 + y], [92, 490 + y], [150, 520 + y], [170, 470 + y], [230, 610 + y]], 6), "#c9653a", 13);
  p.poly(smoothPts([[130, 720 + y], [200, 620 + y], [330, 600 + y], [440, 560 + y], [480, 690 + y], [430, 830 + y], [290, 880 + y], [160, 820 + y]], 8), W, 14);
  p.poly(smoothPts([[180, 700 + y], [290, 680 + y], [360, 730 + y], [310, 810 + y], [210, 800 + y]], 7), S, 12); p.arc(262, 748 + y, 52, 30, 20, 150, 8);
  const hx = 420, hy = 470 + y + b * 10;
  p.poly(smoothPts([[380, 660 + y], [360, 520 + y], [470, 520 + y], [482, 680 + y]], 6), W, 0);
  for (const [a, r] of [[-46, 32], [0, 42], [44, 30]]) p.ell(hx + a - 6, hy - 92 - r * 0.2, r, r * 1.1, Rr, 12);
  p.ell(hx, hy, 104, 98, W, 14); p.poly(smoothPts([[352, 560 + y], [420, 590 + y], [496, 556 + y], [500, 640 + y], [420, 680 + y], [350, 640 + y]], 6), W, 0);
  if (o.look) { for (const s of [-1, 1]) { p.ell(hx + s * 42, hy - 14, 32, 36, "#fff", 9); p.dot(hx + s * 42, hy - 10, 12, INK); } p.poly([[hx - 32, hy + 26], [hx + 32, hy + 26], [hx, hy + 62]], O, 10); p.ell(hx, hy + 84, 18, 26, Rr, 9); }
  else { p.ell(hx + 36, hy - 16, 30, 34, "#fff", 9); p.dot(hx + 46, hy - 12, 13, INK); p.poly([[hx + 88, hy + 2], [hx + 160, hy + 24], [hx + 86, hy + 46]], O, 11); p.ell(hx + 76, hy + 74, 19, 30, Rr, 9); }
  if (o.ice) { const X = o.look ? hx + 6 : hx + 148, Y = o.look ? hy + 70 : hy + 44; p.poly([[X - 34, Y], [X + 34, Y], [X, Y + 118]], "#e9a552", 11); p.stroke([[X - 20, Y + 24], [X + 14, Y + 60]], 5, "#a8692c"); p.stroke([[X + 20, Y + 24], [X - 14, Y + 60]], 5, "#a8692c"); p.ell(X, Y - 18, 46, 40, "#ff8fc0", 11); p.ell(X - 2, Y - 62, 36, 34, "#8ff0d8", 11); p.ell(X + 4, Y - 102, 14, 14, Rr, 7); }
  if (o.bag) { p.stroke([[60, 800], [60, 760], [120, 760], [120, 800]], 13, INK); p.poly(rrect(6, 796, 172, 930, 18), "#8a5a3a", 12); p.stroke([[50, 800], [50, 926]], 9, "#ffc533"); p.stroke([[130, 800], [130, 926]], 9, "#ffc533"); }
};
/** the big bike under a table cloth: t unrolls the cloth, k drops the dishes. 600x440, ground 420 */
export const mejaMotor = (p, t = 0, k = 0) => {
  moge(p); if (t <= 0) return;
  const top = [[14, 186], [70, 150], [200, 140], [330, 122], [420, 104], [446, 48], [492, 58], [540, 130], [582, 206]], bot = []; for (let i = 0; i <= 10; i++) bot.push([590 - i * 58, 322 + (i % 2 ? 20 : -6)]);
  const cl = [...top, ...bot], x1 = 620 * t; p.g.save(); p.g.beginPath(); p.g.moveTo(-10, -10); p.g.lineTo(x1, -10); for (let i = 0; i <= 8; i++) p.g.lineTo(x1 + (i % 2 ? 16 : -10) * (t < 1 ? 1 : 0), i * 56); p.g.lineTo(-10, 450); p.g.clip();
  p.poly(cl, "#ff5d6c", 9); p.clip(cl, () => { for (let i = 0; i < 13; i++) p.stroke([[i * 52, 0], [i * 52 - 14, 440]], 24, "#fff4e0b0"); for (let j = 0; j < 8; j++) p.stroke([[0, 60 + j * 52], [600, 50 + j * 52]], 24, "#ffffff70"); p.stroke([[20, 214], [200, 172], [420, 150], [576, 236]], 6, "#a8203c88"); }); p.poly(cl, null, 9); p.g.restore();
  if (k > 0) { const d = (1 - k) * -70; p.ell(120, 142 + d, 56, 17, "#fff", 7); p.poly(ellPts(120, 138 + d, 40, 34, 180, 360), "#fffaf0", 6); p.ell(240, 134 + d, 50, 15, "#fff", 7); p.ell(230, 124 + d, 22, 13, "#e08a3a", 6); p.ell(256, 126 + d, 14, 11, "#5fc24a", 5); p.poly(rrect(318, 74 + d, 350, 126 + d, 6), "#7fd8ff", 7); }
};


/** a dish or thing drawn flat for a card */
export const hatiP = (p, col = "#ff5c8a") => { p.poly(smoothPts([[300, 760], [90, 560], [60, 420], [140, 310], [240, 320], [300, 420], [360, 320], [460, 310], [540, 420], [510, 560]], 6), col, 26); p.stroke([[150, 440], [180, 380], [230, 370]], 22, "#ffffffaa"); };
export const mataP = (p, blink) => { for (const s of [-1, 1]) { if (blink > 0.5) p.stroke([[300 + s * 74 - 36, 500], [300 + s * 74 + 36, 500]], 16); else { p.ell(300 + s * 74, 500, 52, 58, "#fff8e8", 14); p.ell(300 + s * 74 + 8, 508, 20, 24, "#1b1226", 0); } } };
export const tetesK = (p) => p.poly(smoothPts([[300, 300], [380, 520], [360, 640], [300, 680], [240, 640], [220, 520]], 5), "#8fdcff", 22);
export const asap = (p, k) => { const g = p.g; g.save(); g.globalAlpha = 0.5 * Math.max(0, 1 - k); const q = g.createRadialGradient(300, 500, 20, 300, 500, 280); q.addColorStop(0, "rgba(255,246,232,.9)"); q.addColorStop(0.55, "rgba(255,240,222,.45)"); q.addColorStop(1, "rgba(255,240,222,0)"); g.fillStyle = q; g.fillRect(0, 200, 600, 600); g.restore(); };

// node render.mjs <outdir> <"a-b" | "1,2,3" | sheet> [step]; frame numbers are 60 fps frames. RESUME=1 skips finished frames. JPG=1 for quick looks.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
let chromium; for (const r of [import.meta.url, path.join(path.dirname(process.execPath), '../lib/node_modules/'), '/opt/node22/lib/node_modules/']) { try { ({ chromium } = createRequire(r)('playwright')); break; } catch {} } // local install first, then global
if (!chromium) throw new Error('playwright is missing: npm i -g playwright && npx playwright install chromium');
const dir = import.meta.dirname, [, , outdir, spec, step = '1'] = process.argv, out = path.resolve(dir, outdir); fs.mkdirSync(out, { recursive: true });
const root = path.join(dir, 'web'), mime = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { if (q.method === 'POST') { const n = path.basename(q.url), f = path.join(out, n), c = []; q.on('data', (d) => c.push(d)); q.on('end', () => { fs.writeFileSync(f + '.tmp', Buffer.concat(c)); fs.renameSync(f + '.tmp', f); s.end('ok'); }); return; }
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': mime[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } }); pg.on('console', (m) => { const t = m.text(); if (/error|warn|ERR|T=/i.test(m.type() + t) && !/GPU stall|swiftshader|fallback/i.test(t)) console.log('PAGE', t.slice(0, 700)); }); pg.on('pageerror', (e) => console.log('PAGEERR', (e.stack || e.message).slice(0, 900)));
const quit = async (c) => { await b.close().catch(() => {}); srv.close(); process.exit(c); };
try {
  await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
  await pg.waitForFunction('window.err || window.ready', null, { timeout: 180000, polling: 200 }); const er = await pg.evaluate('window.err'); if (er) throw new Error('page: ' + er);
  if (spec === 'sheet') { await pg.evaluate('window.sheet()'); await pg.locator('#c').screenshot({ path: path.join(out, 'sheet.png') }); await quit(0); }
  const fr = []; for (const p of spec.split(',')) { if (p.includes('-')) { const [x, y] = p.split('-').map(Number); for (let f = x; f <= y; f += +step) fr.push(f); } else fr.push(+p); }
  const ty = process.env.JPG ? 'image/jpeg' : 'image/png', ex = process.env.JPG ? 'jpg' : 'png'; const t0 = Date.now(); let n = 0;
  for (const f of fr) { const name = `f${String(f).padStart(4, '0')}.${ex}`; if (process.env.RESUME && fs.existsSync(path.join(out, name))) continue;
    await pg.evaluate(async ([f, name, ty]) => { window.pend ||= []; while (window.pend.length > 1) await window.pend.shift(); window.renderFrame(f / 2); window.pend.push(new Promise((r, j) => document.getElementById('c').toBlob((b) => fetch('/save/' + name, { method: 'POST', body: b }).then((x) => x.ok ? r() : j(new Error('save'))).catch(j), ty, 0.93))); }, [f, name, ty]);
    if (++n % 30 === 0) console.log(`${f} ${((Date.now() - t0) / n / 1000).toFixed(2)} s/frame`); }
  await pg.evaluate('Promise.all(window.pend||[]).then(()=>1)'); console.log(`done ${n} frames ${((Date.now() - t0) / Math.max(1, n) / 1000).toFixed(2)} s/frame`); await quit(0);
} catch (e) { console.log('ERR', e.stack); await quit(1); }

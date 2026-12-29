// node ulang.mjs id,id,... : removes the frames of those shots (and their transitions)
import fs from 'node:fs'; import { SHOTS } from './web/story.js'; let n = 0;
for (const id of process.argv[2].split(',')) { const s = SHOTS.find((x) => x.id === id); for (let k = Math.max(0, Math.floor((s.a - 10) * 2)); k <= Math.min(3852, Math.ceil((s.b + 10) * 2)); k++) { const p = `frames/f${String(k).padStart(4, '0')}.png`; if (fs.existsSync(p)) { fs.rmSync(p); n++; } } } console.log('dihapus', n);

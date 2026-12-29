# 1-rb

Bahan video komedi kampung untuk kanal **Receh Bercerita**.

- `naskah/`: ide video, naskah "Terserah", judul, dan deskripsi.
- `terserah/`: kode pembuat video animasi "Terserah" (1080x1920, 60 fps, 64,2 detik, efek suara saja). Rencana dan isi tiap berkas ada di `terserah/work/PLAN.md`.

## Membuat ulang video

Perlu Node 22.6+, Python 3 (numpy, scipy, Pillow), ffmpeg, dan Playwright dengan Chromium.

```bash
cd terserah
node build.mjs        # tokoh dan gerak mulut
python3 sfx.py        # efek suara -> work/sfx.wav
./penuh.sh            # 3853 gambar -> frames/ (lama, sekitar 7 GB)
./jadi.sh terserah    # video -> out/terserah.mp4
```

Cek cepat beberapa gambar: `./lihat.sh coba "0,300,900" 3` menghasilkan `stills/coba.jpg`.

## Yang tidak disimpan di sini

Video jadi (268 MB, melebihi batas 100 MB per berkas GitHub), gambar hasil render, dan rekaman voiceover.

## Pihak lain

Huruf di `terserah/web/fonts/` adalah Noto Sans (OFL). `terserah/web/lib/three.module.js` adalah three.js r160 (MIT). `terserah/work/toon.ts` berasal dari [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (MIT).

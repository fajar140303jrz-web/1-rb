# Istrinya Bilang Satu Kata, Bapak-Bapak Satu Gang Panik (60 fps, 3853 gambar, 64.21 dtk)
Waktu cerita f = detik x 30 (gambar ke-n = 2f). Hanya SFX. Tanpa teks/subtitle. Bagian bawah layar dibiarkan lega.
Panggung: rumah Bu Tini x=-10.4, Pak Budi x=-5.2, warung RECEH BERCERITA x=0, gerobak sate x=2.75, Pak RT x=5.4, ruang makan x=60.
- web/story.js  : daftar adegan, kamera, cahaya, gerak tokoh
- web/kampung.js: warung, gerobak, spanduk, senter, bulan, ruang makan
- web/overlay.js: motion graphic; web/trans.js: transisi; web/ucap.js: gerak mulut (dibuat build.mjs dari kata.json + dialog.json)
- sfx.py -> work/sfx.wav; penuh.sh -> frames/; jadi.sh NAMA -> out/NAMA.mp4
Akhir video (f 1897-1926) berhenti tepat di posisi gambar 0, jadi bisa diputar berulang tanpa putus.

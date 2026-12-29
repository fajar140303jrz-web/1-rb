#!/usr/bin/env python3
"""Sound effects only (no voice, no music), synthesised. Cue times are story frames / 30, the same numbers as web/story.js. Writes work/sfx.wav (48 kHz stereo, 24 bit)."""
import re, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; DUR = 64.208938; N = int(round(DUR * SR)); rng = np.random.default_rng(7)
L = np.zeros(N + SR * 3); R = np.zeros(N + SR * 3); WL = np.zeros_like(L); WR = np.zeros_like(L)  # dry, reverb send
t_ = lambda d: np.arange(int(d * SR)) / SR
nz = lambda d: rng.standard_normal(int(d * SR))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [max(20, lo), min(hi, SR * .47)], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def nrm(x): return x / (np.abs(x).max() + 1e-9)
def fade(x, a=.003, b=.01):
    a, b = int(a * SR), int(b * SR); x = x.copy(); n = len(x)
    if a: x[:a] *= np.linspace(0, 1, min(a, n))[:len(x[:a])]
    if b: x[-b:] *= np.linspace(1, 0, b)[-len(x[-b:]):]
    return x
def put(f, x, g=.5, pan=0., wet=.12, pan2=None):
    """f = story frame, pan -1..1 (pan2 = moving pan)"""
    i = int(round(f / 30 * SR));
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, len(L) - i)]; n = len(x); p = np.linspace(pan, pan if pan2 is None else pan2, n); a = (p + 1) * np.pi / 4; l, r = x * np.cos(a) * g * 1.2, x * np.sin(a) * g * 1.2
    L[i:i + n] += l; R[i:i + n] += r; WL[i:i + n] += l * wet; WR[i:i + n] += r * wet
gli = lambda f0, f1, d, k=1.: np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * (t_(d) / d) ** k) / SR)

# ---------- voices ----------
def whoosh(d=.4, lo=300, hi=3200, peak=.5, air=.35):
    t = t_(d) / d; x = nz(d); bands = np.geomspace(lo, hi, 6); c = np.where(t < peak, t / peak, 1 - .75 * (t - peak) / (1 - peak)); out = np.zeros_like(x)
    for i, b in enumerate(bands): out += bp(x, b * .7, b * 1.4) * np.exp(-((c * 5 - i) / 1.1) ** 2)
    env = np.where(t < peak, (t / peak) ** 2.2, (1 - (t - peak) / (1 - peak)) ** 1.6); return fade(nrm(out * env + air * hp(x, 5000) * env ** 2 * .3), .01, .02)
def kentong(p=1., d=.16):
    t = t_(d); x = sum(a * np.sin(2 * np.pi * f * p * t + .3) * np.exp(-t * k) for f, a, k in ((430, 1, 38), (905, .55, 55), (1540, .3, 80), (2360, .16, 110))); return nrm(x + .5 * bp(nz(d), 900, 4200) * np.exp(-t * 260))
def ketuk(p=1.):
    d = .2; t = t_(d); x = np.sin(2 * np.pi * (118 * p + 70 * np.exp(-t * 60)) * t) * np.exp(-t * 32) + .5 * np.sin(2 * np.pi * 262 * p * t) * np.exp(-t * 48) + .55 * bp(nz(d), 300, 2300) * np.exp(-t * 120); return nrm(np.tanh(1.8 * x))
def langkah(p=1.):  # a flip-flop: slap and scuff
    d = .11; t = t_(d); return nrm(bp(nz(d), 700 * p, 3400 * p) * np.exp(-t * 85) + .7 * np.sin(2 * np.pi * 150 * p * t) * np.exp(-t * 60) + .35 * bp(nz(d), 2500, 7000) * np.exp(-((t - .035) / .012) ** 2))
def klik(p=1.):
    d = .06; x = np.zeros(int(d * SR)); 
    for a, g, f in ((0, 1, 2600), (.018, .7, 3500)): i = int(a * SR); t = t_(d - a); m = min(len(t), len(x) - i); x[i:i + m] += (g * (np.sin(2 * np.pi * f * p * t) * np.exp(-t * 420) + .6 * nz(d)[:len(t)] * np.exp(-t * 700)))[:m]
    return nrm(x)
def pop(f=520, up=1.9, d=.13): t = t_(d); return nrm(gli(f, f * up, d, .5) * np.exp(-t * 30) + .1 * hp(nz(d), 3000) * np.exp(-t * 300))
def ting(f=1568, d=1.1, k=4.2): t = t_(d); return fade(nrm(sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k * q) for m, a, q in ((1, 1, 1), (2.01, .42, 1.6), (3.02, .2, 2.5), (5.4, .12, 4)))), .001, .05)
def xylo(f): t = t_(.35); return nrm(np.sin(2 * np.pi * f * t) * np.exp(-t * 14) + .35 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 40))
def boom(f0=95, f1=38, d=.9): t = t_(d); return fade(nrm(np.tanh(1.7 * gli(f0, f1, d, .35) * np.exp(-t * 4.4)) + .35 * lp(nz(d), 900) * np.exp(-t * 26)), .001, .1)
def gelom(d=.75): t = t_(d); return fade(nrm(bp(nz(d), 220, 1500) * np.exp(-((t - .1) / .13) ** 2) + .6 * gli(330, 90, d, .4) * np.exp(-t * 7) + .18 * sum(np.sin(2 * np.pi * f * t) for f in (1180, 1570, 2350)) * np.exp(-t * 8)), .004, .08)
def riser(d=1., lo=200, hi=5200): t = t_(d) / d; x = nz(d); return fade(nrm(sum(bp(x, b * .75, b * 1.35) * np.exp(-((t * 5 - i) / 1.1) ** 2) for i, b in enumerate(np.geomspace(lo, hi, 6))) * t ** 1.8 + .22 * gli(180, 720, d, 2) * t ** 2), .01, .015)
def pintu(): d = .5; t = t_(d); s = gli(420, 760, d, .7) * (.5 + .5 * np.sign(np.sin(2 * np.pi * np.cumsum(38 + 60 * t / d) / SR))); return fade(nrm(.55 * bp(s, 500, 3200) * np.exp(-((t - .16) / .12) ** 2) + bp(nz(d), 200, 1400) * np.exp(-t * 24) + .8 * np.sin(2 * np.pi * 105 * t) * np.exp(-t * 26)), .001, .05)
def banting(): d = .5; t = t_(d); return fade(nrm(np.tanh(2 * (np.sin(2 * np.pi * (82 + 60 * np.exp(-t * 50)) * t) * np.exp(-t * 16) + .7 * bp(nz(d), 180, 2600) * np.exp(-t * 42)))), .001, .05)
def denting(f=2093): d = .7; t = t_(d); return fade(nrm(sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, a, k in ((1, 1, 9), (1.51, .6, 12), (2.63, .5, 17), (4.1, .3, 26)))), .0005, .05)
def tet(f=196, d=.22): t = t_(d); return fade(nrm(lp(np.sign(np.sin(2 * np.pi * f * t)) + .5 * np.sign(np.sin(2 * np.pi * f * 1.012 * t)), 1500)), .006, .03)
def sirene(d): t = t_(d); f = np.where((t * 2.1) % 1 < .5, 740, 960).astype(float); f = lp(np.r_[np.full(2000, 740.), f], 60, 1)[2000:]; ph = 2 * np.pi * np.cumsum(f) / SR; return fade(nrm(np.sin(ph) + .35 * np.sin(2 * ph) + .18 * np.sin(3 * ph)), .03, .12)
def jantung(): d = .5; t = t_(d); x = np.sin(2 * np.pi * (52 + 34 * np.exp(-t * 40)) * t) * np.exp(-t * 17); y = np.zeros_like(x); i = int(.17 * SR); y[i:] = .7 * x[:-i]; return fade(nrm(x + y), .002, .05)
def desah(d=.7, lo=350, hi=1500): t = t_(d) / d; return fade(nrm(bp(nz(d), lo, hi) * np.sin(np.pi * t ** .55) ** 1.6 * (1 - .4 * t)), .03, .1)
def kain(d=.16, lo=1200, hi=5200): t = t_(d) / d; return fade(nrm(bp(nz(d), lo, hi) * np.sin(np.pi * t) ** 1.5), .005, .01)
def bonk(): d = .32; t = t_(d); return fade(nrm(np.sin(2 * np.pi * (250 - 90 * t / d) * t) * np.exp(-t * 15) + .5 * np.sin(2 * np.pi * 690 * t) * np.exp(-t * 34) + .3 * bp(nz(d), 500, 2500) * np.exp(-t * 90)), .001, .04)
def lorot(f0=980, f1=250, d=.7): t = t_(d); return fade(nrm(np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d) * (1 + .018 * np.sin(2 * np.pi * 7 * t))) / SR) * (1 - t / d) ** .5 + .06 * bp(nz(d), 800, 3000)), .015, .08)
def balik(d=.13): t = t_(d); return fade(nrm(bp(nz(d), 1400, 7500) * (np.exp(-((t - .03) / .014) ** 2) + .8 * np.exp(-((t - .085) / .01) ** 2)) + .25 * np.sin(2 * np.pi * 210 * t) * np.exp(-((t - .085) / .012) ** 2)), .002, .01)
def kresek(d=.5): t = t_(d); return fade(nrm(bp(nz(d), 1500, 6000) * np.sin(np.pi * t / d) ** 1.3 * (.55 + .45 * rng.random(len(t) // 400 + 1).repeat(400)[:len(t)])), .02, .05)
def mundur(d=.55): t = t_(d); f = 500 + 2100 * (t / d) + 260 * np.sin(2 * np.pi * 21 * t); return fade(nrm(np.sin(2 * np.pi * np.cumsum(f) / SR) * (.45 + .55 * rng.random(len(t) // 900 + 1).repeat(900)[:len(t)]) * .6 + .5 * bp(nz(d), 1200, 5500) * (.4 + .6 * (np.sin(2 * np.pi * 26 * t) > 0))), .02, .05)
def matikan(d=.6): t = t_(d); return fade(nrm(gli(900, 34, d, .28) * np.exp(-t * 6) + .9 * np.sin(2 * np.pi * (46 + 70 * np.exp(-t * 60)) * t) * np.exp(-t * 9) + .4 * bp(nz(d), 700, 5000) * np.exp(-t * 90)), .001, .15)
def kerling(n=6, f=1760, d=.8, seed=1):
    r = np.random.default_rng(seed); x = np.zeros(int((d + .7) * SR))
    for i in range(n): h = ting(f * 2 ** (r.choice([0, 2, 4, 7, 9, 12]) / 12), .6, 8); a = int(i / n * d * SR); x[a:a + len(h)] += h * (.5 + .5 * r.random()) * (1 - .4 * i / n)
    return nrm(x)
def denyut(f, d=.16): t = t_(d); return fade(nrm(np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)), .004, .06)

# ---------- beds: very low, change with the place ----------
def bed(a, b, x, g, pan=0, w=0.):
    n = int((b - a) / 30 * SR); x = x[:n].copy(); k = int(.12 * SR); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); put(a, x, g, pan, w)
def jangkrik(d, dens=1., seed=1):  # crickets
    r = np.random.default_rng(seed); n = int(d * SR); x = np.zeros(n); t = np.arange(n) / SR
    for f, rate, ph, g in ((4350, 2.3, .1, 1), (4820, 1.7, .5, .7), (3900, 1.25, .8, .5)):
        c = ((t * rate + ph) % 1); e = np.where(c < .42, np.sin(np.pi * c / .42), 0) * (.5 + .5 * np.sin(2 * np.pi * 31 * t)) ** 2; x += g * np.sin(2 * np.pi * f * t) * e
    return nrm(x) * dens
def burung(d, seed=3):
    r = np.random.default_rng(seed); x = np.zeros(int(d * SR) + SR); a = .15
    while a < d - .3:
        f = r.uniform(2300, 3800)
        for k in range(r.integers(2, 5)): q = r.uniform(.05, .1); h = gli(f * r.uniform(.9, 1.1), f * r.uniform(1.1, 1.5), q) * np.sin(np.pi * t_(q) / q); i = int((a + k * .11) * SR); m = min(len(h), len(x) - i); x[i:i + m] += h[:m] * r.uniform(.4, 1)
        a += r.uniform(.5, 1.2)
    return x[:int(d * SR)]
angin = lambda d: nrm(lp(nz(d), 420, 1) * (.7 + .3 * np.sin(2 * np.pi * .23 * t_(d))))
def desis(d): t = t_(d); x = bp(nz(d), 3000, 11000) * (.6 + .4 * lp(rng.random(len(t)), 9, 1) * 2); k = (rng.random(len(t)) > .99965) * rng.random(len(t)); return nrm(x * .35 + fftconvolve(k, nz(.006) * np.exp(-t_(.006) * 700))[:len(t)] * .9)
MALAM = [(0, 910, 1), (1664, 1800, 2), (1889, 1927, 3)]
for a, b, s in MALAM: bed(a, b, jangkrik((b - a) / 30, 1, s), .045 if s != 2 else .03, .35, .1); bed(a, b, angin((b - a) / 30), .035, -.3)
bed(910, 984, burung(74 / 30, 5), .07, -.4, .3); bed(984, 1123, jangkrik(139 / 30, 1, 6), .06, .3, .1); bed(984, 1123, angin(139 / 30), .05)
bed(1170, 1348, burung(178 / 30, 8), .07, .4, .3); bed(1451, 1664, burung(213 / 30, 11), .055, -.4, .3); bed(1170, 1348, angin(178 / 30), .03)
bed(766, 843, desis(77 / 30), .16, .15, .05); bed(766, 843, bp(nz(77 / 30), 90, 420), .05)
bed(1348, 1451, bp(nz(103 / 30), 200, 2400), .012)

# ---------- transitions, straight from web/trans.js ----------
TR = [dict(a=int(m[0]), p=int(m[1]), q=int(m[2]), t=m[3], d=m[4]) for m in re.findall(r"\{ a: (\d+), p: (\d+), q: (\d+), t: '(\w+)'(?:, (?:dx|dy|d): (-?\d))?", open('web/trans.js').read())]
for i, T in enumerate(TR):
    s = T['a'] - T['p'] - 2; d = (T['p'] + T['q'] + 6) / 30; di = int(T['d'] or 1); k = 1 + .12 * ((i * 7) % 5 - 2) / 2
    if T['t'] == 'geser': put(s, whoosh(d, 240 * k, 2600 * k, .45), .42, .7 * di, .15, -.7 * di); put(T['a'] + T['q'] - 3, ketuk(.8), .09)
    elif T['t'] == 'whip': put(s, whoosh(d, 420 * k, 5200 * k, .5), .44, .8 * di, .12, -.8 * di)
    elif T['t'] == 'zoom': put(s, whoosh(d, 200 * k, 3800 * k, .55), .36, 0, .15); put(T['a'], boom(110, 50, .3), .16)
    elif T['t'] == 'putar': put(s, whoosh(d * 1.1, 300, 4600, .5), .42, -.8, .15, .8); put(s + 3, whoosh(d * .8, 700, 6000, .5), .2, .8, .1, -.8)
    elif T['t'] == 'sorot': put(s, whoosh(d * 1.2, 500, 6500, .5, .8), .34, -.9, .3, .9); put(s + 2, ting(1175, .7, 7), .07, 0, .5)
    elif T['t'] == 'bilah':
        for j in range(6): put(s + 2 + j * 1.7, whoosh(.2, 900 + 160 * j, 6200, .5), .2, .7 * (-1) ** j, .1)
        put(T['a'] + 5, ketuk(.7), .13)
    elif T['t'] == 'mentari': put(s, whoosh(d * 1.3, 180, 2600, .55), .3, 0, .3); put(T['a'] - 2, kerling(8, 1318, .7, 4), .13, .2, .6); put(T['a'] - 6, burung(1.1, 21), .13, -.2, .4)
    elif T['t'] == 'bulan': put(s, whoosh(d * 1.2, 160, 1500, .5), .28, -.8, .4, .5); put(T['a'] - 5, kerling(5, 1046, .6, 9), .1, -.2, .7)
    elif T['t'] == 'lembar': put(s, kresek(.5), .3, 0, .15); put(s + 3, whoosh(d, 300, 4200, .6), .32, 0, .15)
    elif T['t'] == 'mundur': put(s, mundur(.6), .2, -.4, .12, .4)
    elif T['t'] == 'panel': put(s, whoosh(d * 1.1, 220, 2400, .5), .36, .8, .2, -.8); put(T['a'] + 4, pop(330, 1.6), .12)
    elif T['t'] == 'lingkar': put(s, whoosh(d * 1.1, 240, 3600, .6), .32, 0, .2); put(T['a'] - 6, pop(400, 2.4, .2), .2)
    elif T['t'] == 'nyala': put(T['a'] - 5, riser(.28, 400, 7000), .22, 0, .2); put(T['a'], whoosh(.5, 500, 6000, .12, .8), .28, 0, .4); put(T['a'], ting(1318, 1.0, 5), .09, 0, .5)

# ---------- story ----------
def lari(a, b, st=5.5, g=.2, p0=0., p1=0.):
    f = a; i = 0
    while f < b: put(f, langkah(.92 + .16 * (i % 2)), g * (1 + .15 * (i % 2)), p0 + (p1 - p0) * (f - a) / max(1, b - a), .12); f += st; i += 1
def titir(a, b, st, g, pan=.4, p=1.):  # the kentongan, fast beat = alarm
    f = a; i = 0
    while f < b: put(f, kentong(p * (1 + .015 * ((i * 3) % 4))), g * (1 if i % 2 == 0 else .72), pan, .35); f += st; i += 1
lari(0, 60, 5.5, .24, -.3, .1); titir(0, 44, 3.6, .2, .55); put(49, gelom(), .4, 0, .3); titir(58, 88, 3.6, .11, .55)
put(84, riser(.5, 250, 5000), .16, 0, .1); put(99, boom(), .55, 0, .15); put(99, gelom(.9), .4, 0, .4); put(99.5, denting(1244), .1, 0, .5)
for a, p in ((146, -.6), (150, -.2), (154, .3)): put(a, pintu(), .3, p, .2)
titir(140, 186, 3.6, .17, .6); lari(142, 180, 4.5, .13, -.6, -.1); lari(144, 180, 4.7, .12, .7, .3); lari(152, 184, 4.4, .1, -.8, -.3)
for a, f in ((147, 1046), (152, 1175), (157, 1318)): put(a, ting(f, .5, 9), .12, 0, .5)
for a, p in ((189, -.5), (196, 0), (203, .5)): put(a - .5, klik(.8), .5, p, .15); put(a, whoosh(.3, 900, 6500, .15, .8), .13, p, .3); put(a + .5, denyut(118, .3), .1, p)
lari(222, 243, 4.5, .13, -.6, -.1); put(250, denting(2637), .08, .4, .3); put(276, kain(), .1); put(292, pop(420), .16)
def gulung(a, stops, g=.12):  # reel ticks that slow down
    b = stops[-1]; u = 0.; n = 30
    for i in range(n): f = a + (b - a) * (1 - (1 - i / n) ** .42) if False else a + (b - a) * (i / n) ** 1.7; put(f, klik(1.25), g * (.6 + .4 * i / n), (i % 3 - 1) * .4, .06)
    for i, s in enumerate(stops): put(s, ketuk(1.5), .2, (i - 1) * .4, .1); put(s, ting([784, 988, 1175][i], .4, 10), .1, (i - 1) * .4, .3)
gulung(293, [311, 321, 329]); put(332, pop(480, 2.2, .2), .22)
put(374, riser(.45, 200, 3500), .1); put(388, boom(120, 42, .8), .46, 0, .15); put(388, sirene(38 / 30), .13, -.25, .25, .25); put(395, kain(.18), .16, .3)
lari(428, 446, 5, .16, -.6, -.2); put(447, klik(.8), .3, -.1); put(484, kain(.3, 600, 3000), .09); put(502, pop(520), .2, -.1); put(507, pop(390, 2.2, .2), .2, .15)
put(540, kain(.2), .08); [put(558 + i * 5.1, whoosh(.16, 700, 3600, .5), .15, .5 * (-1) ** i, .05, -.5 * (-1) ** i) for i in range(4)]; put(560, tet(233, .13), .13, 0, .1); put(565.5, tet(185, .24), .15, 0, .1)
put(586, jantung(), .2); put(604, jantung(), .2); put(624, desah(.75), .26, -.3, .25); put(625, desah(.65, 450, 1900), .2, .35, .25); put(626, ting(1568, .9), .13, 0, .4); put(628.5, ting(2093, .9), .1, .1, .4)
put(655, pop(360), .13); [put(657 + i * 3.4, klik(1 + .05 * i), .16, 0, .05) for i in range(8)]; x = t_(1.45); put(660, fade(nrm(np.sin(2 * np.pi * np.cumsum(58 + 26 * (x / 1.45) ** 2) / SR) + .5 * np.sin(2 * np.pi * np.cumsum(87 + 39 * (x / 1.45) ** 2) / SR)), .4, .15), .1); put(668, riser(.72, 160, 3800), .2); put(690, boom(105, 34, 1.0), .55, 0, .2); [put(691 + i * 4.2, denyut(880, .09), .1, 0, .2) for i in range(3)]
lari(706, 724, 5, .12, .6, .1); put(744, whoosh(.2, 600, 3500, .5), .14, .1, .05, .5); [put(746 + i * 2.2, xylo([784, 988, 1318][i]), .2, (i - 1) * .3, .2) for i in range(3)]; put(753, ting(2637, .8, 6), .07, 0, .5)
put(771, whoosh(.5, 900, 7000, .3, .8), .13, .2, .1); [put(774 + i * 7, whoosh(.18, 300, 1500, .5), .13, .5 * (-1) ** i, .05) for i in range(4)]
put(808, pop(420), .14); put(819, denting(1760), .1, .3, .2); put(822, ting(2349, .5, 8), .14, .3, .3); put(824, ting(3136, .7, 7), .13, .3, .3); lari(825, 846, 4.5, .2, .2, -.7); [put(823 + i * 2.2, xylo(660 * 2 ** (i / 12)), .07, -.3 + .08 * i, .15) for i in range(8)]
put(877, whoosh(.22, 500, 3200, .5), .22, .4, .05, -.3); put(882, pop(420), .13); put(889, bonk(), .34, -.1, .15); put(889, tet(208, .12), .07); put(892, lorot(880, 260, .6), .13, -.2, .2)
[put(914 + i * 6.3, kain(.13, 1800, 6500), .11, .2, .05) for i in range(5)]; lari(928, 943, 6, .1, -.7, -.3); put(944, pop(400), .1); [put(947 + i * 2.2, xylo(1318 * 2 ** (-[0, 2, 4, 5, 7, 9, 11, 12, 14][i] / 12)), .17, -.4 + .1 * i, .15) for i in range(9)]; put(968, denting(1568), .15, 0, .3); put(971, lorot(620, 210, .4), .08, 0, .2)
lari(984, 1012, 4.5, .17, .6, .0)
for i, a in enumerate((1024, 1028, 1036, 1044, 1052, 1060, 1066)): put(a, ketuk(1 + .05 * (i % 3)), .44, -.25, .18); put(a + 2.2, ketuk(1.08), .32, -.25, .18)
for a in (1006, 1015, 1024, 1033, 1042, 1051): put(a - .5, balik(), .22, .1, .08)
# the crowd: as busy as it gets, then nothing
put(1064, kain(.22, 900, 4500), .16, .5); titir(1066, 1122, 3.2, .34, .6, 1.06); titir(1072, 1122, 4.1, .22, -.6, .9); lari(1064, 1086, 4.2, .15, -.8, -.4); lari(1070, 1094, 4.4, .15, .9, .4); lari(1076, 1122, 5, .1, .4, -.1)
for i, a in enumerate((1068, 1074, 1080)): put(a, klik(.8 + .06 * i), .36, (-.6, .6, 0)[i], .1)
put(1084, riser(.2, 300, 3500), .1); put(1089, gelom(.8), .36, -.1, .3); put(1090, ketuk(.9), .3, -.2); put(1103, boom(110, 45, .5), .28); put(1096, riser(.9, 220, 6800), .24, 0, .1); [put(1092 + i * 3, denyut(700 + 40 * (i % 2), .07), .05, .3 * (-1) ** i, .2) for i in range(10)]
i0 = int(1123 / 30 * SR)
for B in (L, R, WL, WR): B[i0:] *= np.where(np.arange(len(B) - i0) < 260, np.linspace(1, 0, len(B) - i0) * 0, 1) if False else 1
put(1123, matikan(), .45, 0, .0)
put(1132.7, klik(.62), .4, 0, .5); put(1136.8, klik(.7), .3, 0, .5); x = 30 / 30; bed(1137, 1169, nrm(np.sin(2 * np.pi * 100 * t_(32 / 30)) + .4 * np.sin(2 * np.pi * 200 * t_(32 / 30))), .004)
def krik(): t = t_(.42); return nrm(np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 34 * t) > 0) * np.sin(np.pi * np.clip((t % .14) / .1, 0, 1)))
put(1139, krik(), .08, .5, .8); put(1159, krik(), .06, .55, .8); put(1146, desah(.6, 300, 1100), .08, 0, .5)
[put(1176 + i * 9, kain(.26, 1500, 6000), .12, .35 * (1 if i % 2 else .2), .08) for i in range(5)]; lari(1172, 1199, 5.5, .12, -.7, -.3); put(1224, pop(420), .14); put(1231, pop(480, 2.2, .2), .18, .1)
put(1286, kain(.2), .13); put(1319, whoosh(.16, 700, 3500, .5), .1, .2)
put(1356, pop(380), .12); put(1359, pop(480, 2.2, .2), .16, .1); put(1375, whoosh(.24, 400, 2600, .5), .15, -.3, .05, .3); put(1377, lorot(520, 330, .3), .07, -.1, .15)
put(1400, denting(1865), .16, -.2, .25); put(1403, denting(2217), .1, .3, .25); put(1430, tet(233, .11), .13, .1, .1); put(1434.5, tet(175, .24), .15, .1, .1); [put(1430 + i * 5.2, whoosh(.16, 600, 3000, .5), .1, .5 * (-1) ** i, .05) for i in range(4)]
put(1461, kain(.15), .08); put(1465, whoosh(.5, 300, 2400, .5), .22, -.7, .1, .7); [put(1465 + i * 5, xylo(f), .17, (i - 1) * .3, .15) for i, f in enumerate((392, 466, 370))]; put(1481, ting(1175, .8, 6), .15, 0, .4)
lari(1492, 1512, 5.5, .1, .7, .3); put(1518, denting(1976), .08, 0, .2); gulung(1552, [1566, 1574, 1581], .1); put(1581.5, pop(480, 2.2, .2), .18, .3)
put(1606, desah(.5, 500, 2200), .07, -.2, .2); put(1642, gelom(.7), .2, -.1, .3); put(1642, ting(988, .9, 5), .11, 0, .5); put(1637, whoosh(.2, 500, 2600, .5), .1, -.1)
put(1667, ketuk(.8), .34, 0, .15); put(1667.5, denting(1396), .1, 0, .3); put(1703, pop(420), .15, -.2); put(1712, pop(330, 1.5, .16), .13, .2); put(1716, lorot(560, 300, .35), .08, .1, .2)
for i, a in enumerate(range(1694, 1846, 15)): put(a, klik(.42 + .06 * (i % 2)), .16, .45 * (1 if i % 2 else -1) * .5, .3)
for a in (1744, 1749.5): put(a, denting(2489), .06, -.2, .2)
put(1770, pop(480, 2.2, .2), .18, .2); put(1826, kerling(7, 1568, .6, 14), .12, .1, .6); put(1826, pop(420), .1)
x = t_(1.55); put(1822, fade(nrm(np.sin(2 * np.pi * np.cumsum(52 + 30 * (x / 1.55) ** 2) / SR) + .5 * np.sin(2 * np.pi * np.cumsum(78 + 45 * (x / 1.55) ** 2) / SR)), .5, .1), .1); [put(a, jantung(), g) for a, g in ((1816, .24), (1831, .28), (1844, .34), (1870, .3), (1880, .26))]; put(1834, riser(.8, 180, 4600), .22, 0, .1); put(1859, boom(105, 34, 1.0), .58, 0, .2); [put(1861 + i * 4.2, denyut(880, .09), .11, 0, .2) for i in range(4)]
put(1890, banting(), .5, .2, .25); lari(1897, 1927, 5.5, .24, .3, -.3); titir(1900, 1927, 3.6, .2, .55); put(1903, gelom(), .32, -.2, .3)

# ---------- room and level ----------
def ruang(x, s):
    r = np.random.default_rng(s); n = int(.9 * SR); h = r.standard_normal(n) * np.exp(-np.arange(n) / SR * 7.5); h[:int(.012 * SR)] = 0; h = bp(h, 250, 6500, 1); return fftconvolve(x, h / np.sqrt((h ** 2).sum()))[:len(x)]
cut = np.ones(len(L)); k = int(.02 * SR); cut[i0 - k:i0] = np.linspace(1, 0, k); cut[i0:] = 0  # the ring of the busy scene dies with the picture
def dua(D, W, s): a = ruang(W * cut, s) * (cut if True else 1); b = ruang(W * (1 - cut), s + 9); return D * 1. + (a + b) * .9
D = [L, R]
# dry tails of the busy scene are cut too: everything put before 1123 that rings on is already short, apply a 6 ms dip
dip = np.ones(len(L)); m = int(.004 * SR); dip[i0 - m:i0] = np.linspace(1, .0, m)
mix = np.stack([dua(L * dip, WL, 1), dua(R * dip, WR, 2)], 1)[:N]
mix = np.stack([hp(mix[:, c], 28) for c in (0, 1)], 1); mix[-int(.012 * SR):] *= np.linspace(1, .2, int(.012 * SR))[:, None]
def lim(x, th):  # look-ahead peak limiter
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    p = np.abs(x).max(1); g = np.minimum(1, th / np.maximum(p, 1e-9)); w = int(.006 * SR); g = -maximum_filter1d(-g, w); g = uniform_filter1d(g, w); return x * g[:, None]
mix *= 1.0 / np.sqrt((mix ** 2).mean()) * 10 ** (-23 / 20); mix = lim(mix, 10 ** (-2 / 20)); print('peak', 20 * np.log10(np.abs(mix).max()), 'rms', 20 * np.log10(np.sqrt((mix ** 2).mean())))
raw = (np.clip(mix, -1, 1) * 8388607).astype('<i4'); b = raw.reshape(-1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
import wave; w = wave.open('work/sfx.wav', 'wb'); w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(b); w.close()
e = [20 * np.log10(np.sqrt((mix[int(i * SR):int((i + 1) * SR)] ** 2).mean()) + 1e-9) for i in range(64)]; print(' '.join(f'{v:.0f}' for v in e))

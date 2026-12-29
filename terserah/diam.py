import sys, os
from multiprocessing import Pool
from PIL import Image, ImageChops, ImageStat
def d(n):
    p = f'frames/f{n:04d}.png'; r = f'frames/f{n+2:04d}.png'
    if not (os.path.exists(p) and os.path.exists(r)): return None
    f = lambda x: Image.open(x).convert('RGB').crop((0, 100, 1080, 1820)).reduce(4)
    return n, sum(ImageStat.Stat(ImageChops.difference(f(p), f(r))).mean) / 3
if __name__ == '__main__':
    with Pool(int(sys.argv[2])) as P: o = [x for x in P.map(d, range(0, 3850, int(sys.argv[1])), 8) if x]
    low = [(n, round(v, 2)) for n, v in o if v < 1.2]; print(len(o), 'dicek; pelan:', low)

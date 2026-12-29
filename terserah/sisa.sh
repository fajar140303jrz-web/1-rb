# renders every missing frame, 4 processes
cd "$(dirname "$0")"; python3 - <<'P'
import os
m=[n for n in range(3853) if not os.path.exists(f'frames/f{n:04d}.png')]; k=-(-len(m)//4) or 1
for j in range(4): open(f'work/s{j}.txt','w').write(','.join(map(str,m[j*k:(j+1)*k])))
print('sisa',len(m))
P
for j in 0 1 2 3; do ( [ -s work/s$j.txt ] && for try in 1 2 3; do RESUME=1 node render.mjs frames "$(cat work/s$j.txt)" > log/s$j.txt 2>&1 && break; done ) & done; wait; echo "total $(ls frames | grep -c png)"

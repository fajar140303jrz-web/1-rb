# full render in 4 parts, first every 16th frame so that problems show early, then the rest
cd "$(dirname "$0")"; mkdir -p frames log; N=3853
for j in 0 1 2 3; do ( a=$((j*N/4)); b=$(((j+1)*N/4-1)); s=$(( (a+15)/16*16 )); for st in "$s-$b 16" "$a-$b 1"; do set -- $st; for try in 1 2 3; do RESUME=1 node render.mjs frames "$1" $2 >> log/r$j.txt 2>&1 && break; sleep 2; done; done; echo SELESAI >> log/r$j.txt ) & done; wait; echo "total $(ls frames/*.png | wc -l)"

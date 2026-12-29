# lihat.sh <name> "f30,f30,..." [cols]  -> stills/<name>.jpg ; frames in story units
cd "$(dirname "$0")"; rm -rf stills/$1; IFS=, read -ra A <<< "$2"; N=${#A[@]}; for j in 0 1 2 3; do L=""; for ((i=j;i<N;i+=4)); do L+="$(python3 -c "print(round(${A[i]}*2))"),"; done; [ -n "$L" ] && JPG=1 node render.mjs stills/$1 "${L%,}" & done; wait; python3 sheet.py stills/$1 stills/$1.jpg ${3:-6}

# all.sh : render every shot (resumes), grade each one as soon as it is complete, log one line per milestone to out/progress.txt
cd /home/user/wgp
n(){ grep -oP "(?<=n=)\d+(?=;.{0,400}sh=Shot\('$1')|(?<=Shot\('$1',)\d+" shots.py | head -1; }
c(){ ls out/$1/f????.exr 2>/dev/null | wc -l; }
say(){ echo "$(date +%T) $*" | tee -a out/progress.txt; }
for s in s08 s01 s07 s06 s10 s11 s14 s16 s17 s09 s02 s03 s04 s05 s12 s13; do
  N=$(n $s); t=0
  while [ $(c $s) -lt $N ] && [ $t -lt 6 ]; do rm -f out/$s/*.tmp.exr; SPP=8 nice -n 5 venv/bin/python shots.py $s final >> out/$s/final.log 2>&1 || say "$s render ended early at $(c $s)/$N"; t=$((t+1)); done
  [ $t -gt 0 ] && say "$s rendered $(c $s)/$N"
  if [ $(c $s) -eq $N ] && [ ! -f out/$s/review.mp4 ]; then
    ( rm -rf out/$s/g; if venv/bin/python post.py $s > out/$s/post.log 2>&1 && ffmpeg -y -v error -framerate 24 -i out/$s/g/%04d.png -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p out/$s/review.mp4; then say "$s graded $(ls out/$s/g/*.png | wc -l)/$N"; else say "$s GRADE FAILED $(tail -1 out/$s/post.log)"; fi ) &
  fi
done
wait; say ALL DONE

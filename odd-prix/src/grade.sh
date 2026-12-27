# grade.sh shot : wait until every frame of the shot is rendered, then grade it and make a review clip
cd /home/user/wgp; s=$1
n=$(grep -oP "(?<=n=)\d+(?=;.{0,400}sh=Shot\('$s')|(?<=Shot\('$s',)\d+" shots.py | head -1)
until [ $(ls out/$s/f????.exr 2>/dev/null | wc -l) -ge $n ]; do sleep 5; [ $(( $(date +%s) - $(stat -c %Y out/$s) )) -gt 5400 ] && { echo "$s stalled"; exit 1; }; done
rm -rf out/$s/g; venv/bin/python post.py $s > out/$s/post.log 2>&1 || { echo "$s grade failed"; tail -3 out/$s/post.log; exit 1; }
ffmpeg -y -v error -framerate 24 -i out/$s/g/%04d.png -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p out/$s/review.mp4
echo "$s graded $(ls out/$s/g/*.png | wc -l) of $n"

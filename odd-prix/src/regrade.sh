#!/bin/bash
# re-grade the given shots, three at a time
cd /home/user/wgp
one(){ venv/bin/python post.py $1 > out/$1/post.log 2>&1 && ffmpeg -y -v error -framerate 24 -i out/$1/g/%04d.png -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p out/$1/review.mp4 && echo "$(date +%T) $1 re-graded" || echo "$1 FAILED"; }
export -f one; printf '%s\n' "$@" | xargs -P 3 -I{} bash -c 'one {}'

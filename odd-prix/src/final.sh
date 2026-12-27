# final.sh shot... : full-quality render, one shot after another; resumes where it stopped
cd /home/user/wgp
for s in "$@"; do
  for try in 1 2 3; do SPP=${SPP:-8} nice -n 5 venv/bin/python shots.py $s final >> out/$s/final.log 2>&1 && break; echo "$(date +%T) $s try $try ended early"; sleep 5; done
  echo "$(date +%T) $s rendered $(ls out/$s/f????.exr 2>/dev/null | wc -l)"
done
echo ALL DONE

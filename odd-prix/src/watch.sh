# watch.sh : print new milestones plus a heartbeat about every 8 minutes
cd /home/user/wgp; n=$(wc -l < out/progress.txt); k=0
while :; do m=$(wc -l < out/progress.txt); if [ "$m" -gt "$n" ]; then tail -n +$((n+1)) out/progress.txt; n=$m; fi; grep -q "ALL DONE" out/progress.txt && break; k=$((k+1)); if [ $((k%48)) -eq 0 ]; then echo "$(date +%T) total frames $(ls out/s*/f????.exr | wc -l)/1228"; pgrep -f all.sh >/dev/null || { echo "RENDER DRIVER STOPPED"; break; }; fi; sleep 10; done

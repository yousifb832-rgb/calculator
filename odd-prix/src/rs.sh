# rs.sh shot f1 f2 ... : contact sheet of graded frames
cd /home/user/wgp; venv/bin/python - "$@" <<'P'
import cv2,sys
s,*F=sys.argv[1:];a=[]
for f in F:
    i=cv2.resize(cv2.imread(f'out/{s}/g/{int(f):04d}.png'),(960,402));cv2.putText(i,f'{s}:{f}',(8,22),0,.6,(0,255,255),2);a.append(i)
if len(a)%2:a.append(a[-1]*0)
cv2.imwrite(f'/tmp/claude-0/s/840786933815/scratchpad/r_{s}.png',cv2.vconcat([cv2.hconcat(a[k:k+2]) for k in range(0,len(a),2)]))
P

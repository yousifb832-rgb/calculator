import json,subprocess,sys,os,concurrent.futures as cf
l=json.loads(subprocess.run(["curl","-s","https://api.polyhaven.com/assets?type=textures"],capture_output=True,text=True).stdout)
ks=[k for k in l if any(w in k for w in ("asphalt","rock","salt","cracked","mud","cliff","basalt","lava","metal","concrete","snow"))]
print(len(l),sorted(ks))

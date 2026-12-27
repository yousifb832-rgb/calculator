import subprocess,json,sys,urllib.parse,concurrent.futures as cf
qs=sys.argv[1:]
def q(x):
    u="https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=12&sort_by=-likeCount&max_face_count=300000&q="+urllib.parse.quote(x)
    r=json.loads(subprocess.run(["curl","-s",u],capture_output=True,text=True).stdout)
    out=[f"== {x}"]
    for m in r.get("results",[]):
        l=(m.get("license") or {}).get("label","?")
        out.append(f"{m['uid']} | {m['name'][:45]} | {l[:28]} | f={m['faceCount']} | likes={m['likeCount']} | tex={(m.get('archives',{}).get('gltf') or {}).get('textureMaxResolution')} | {m['user']['username']}")
    return "\n".join(out)
with cf.ThreadPoolExecutor(6) as e:
    for o in e.map(q,qs): print(o)

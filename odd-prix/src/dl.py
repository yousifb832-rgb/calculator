import subprocess,json,os,zipfile,concurrent.futures as cf
A=dict(piano2="e8ab5d21696b4926a38439f7bcf72d8d",piano3="371090c279ff4e77a59acdebc25b5892")
def g(kv):
    n,u=kv;d=f"assets/{n}";os.makedirs(d,exist_ok=True)
    r=json.loads(subprocess.run(["curl","-s",f"https://api.sketchfab.com/v3/models/{u}/download"],capture_output=True,text=True).stdout)
    if 'gltf' not in r: return n,str(r)[:200]
    subprocess.run(["curl","-s","-o",d+".zip",r['gltf']['url']])
    z=zipfile.ZipFile(d+".zip")
    for m in z.namelist():
        assert not (m.startswith('/') or '..' in m)
    z.extractall(d)
    i=json.loads(subprocess.run(["curl","-s",f"https://api.sketchfab.com/v3/models/{u}"],capture_output=True,text=True).stdout)
    return n,f"{i['name']} by {i['user']['displayName']} ({i['user']['username']}) {i['license']['label']} {i['viewerUrl']} size={os.path.getsize(d+'.zip')//1024}K"
with cf.ThreadPoolExecutor(5) as e:
    with open('credits_raw2.txt','w') as f:
        for r in e.map(g,A.items()): print(r);f.write(f"{r}\n")

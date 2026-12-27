import json,subprocess,os,concurrent.futures as cf
T=["asphalt_02","aerial_asphalt_01","rock_face_03","dark_rock","rock_face","mud_cracked_dry_03","rusty_metal_02","metal_plate","brushed_concrete"]
def g(t):
    f=json.loads(subprocess.run(["curl","-s",f"https://api.polyhaven.com/files/{t}"],capture_output=True,text=True).stdout);o=[]
    for k in ("Diffuse","nor_gl","Rough","Displacement"):
        if k in f:
            u=f[k]["2k"]["jpg"]["url"];p=f"tex/{t}_{k}.jpg";subprocess.run(["curl","-s","-o",p,u]);o.append(f"{k}:{os.path.getsize(p)//1024}K")
    return t,o
with cf.ThreadPoolExecutor(5) as e:
    for r in e.map(g,T):print(r)

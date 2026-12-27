"""THE ODD PRIX - every shot, staged and filmed."""
import sys
from film import *
sp=lambda ax,z,y=0:None
def fill(loc,look,size=4,e=300,col=(1,.86,.72),glossy=False,name='fill'):
    l=bpy.data.lights.new(name,'AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new(name,l);link(o);o.location=loc;o.rotation_euler=(V(look)-V(loc)).to_track_quat('-Z','Y').to_euler();o.visible_glossy=glossy;o.visible_camera=False;return o
def skyfill(d,e=1.,col=(.78,.87,1.)):
    """huge soft bounce from the camera side, like a 12x12 silk on set"""
    l=bpy.data.lights.new('silk','SUN');l.energy=e;l.color=col;l.angle=R(100);o=bpy.data.objects.new('silk',l);link(o);o.rotation_euler=V(d).to_track_quat('Z','Y').to_euler();o.visible_glossy=False;return o
def ride(o,sh,base,off):
    """parent-less follow: keep a light at an offset from a moving subject"""
    P=np.array(base)+np.array(off);[key(o,'location',i,sh.fr,P[:,i]) for i in range(3)]
def lerp(a,b,x):return np.array(a)+(np.array(b)-np.array(a))*x
def ease(x):x=min(1,max(0,x));return x*x*(3-2*x)
def pos(sim,sh,f0=0):P=sim['P'][f0:f0+len(sh.fr)];return P
WH={n:sims.SPEC[n]['W'] for n in sims.SPEC}
def add(sh,a,**e):
    e={k:(tuple(float(q) for q in v) if hasattr(v,'__len__') else float(v)) for k,v in e.items()}
    while len(sh.em)<=a:sh.em.append([])
    sh.em[a].append(e)
def spray(sh,sim,f0=0,k=1.,drops=1500,mist=46,f1=None,gravel=0,sizes=1.,wheels=(0,1,2,3)):
    """water thrown up at every wheel that the raycast says is touching"""
    n=len(sh.fr);W_=WH[sim['name']];ms=roots(sim)[f0:f0+n]
    for a in range(1,min(n,len(ms))):
        v=np.array(sim['V'][f0+a]);s=np.linalg.norm(v[:2]);fw=v/(s+1e-6)
        if s<1.5:continue
        for i in wheels:
            if not sim['ct'][min(f0+a,len(sim['ct'])-1),i]:continue
            p=np.array(ms[a]@V((W_[i][0],W_[i][1]-.15,0)));q=np.array(ms[a-1]@V((W_[i][0],W_[i][1]-.15,0)));p[2]=max(p[2],.03);q[2]=max(q[2],.03);out=np.array([(1 if W_[i][0]>0 else -1)*s*.13,0,0]);u=min(1,s/20)
            add(sh,a,p0=q,p1=p,v=fw*s*.42+out+np.array([0,0,s*.24+.4]),spread=(s*.055,s*.10,s*.075),life=.75*sizes,size=.0055*sizes,type=0,rate=drops*k*u,jit=.16*sizes,var=.9)
            add(sh,a,p0=q,p1=p,v=fw*s*.30+out*.8+np.array([0,0,s*.09+.3]),spread=(s*.03,s*.05,s*.03),life=1.1,size=.34*sizes,type=1,rate=mist*k*u,jit=.20*sizes,var=.6)
def jet_fx(sh,ms,vel,pts,rate=900,size=.13,speed=9,col=3):
    for a in range(1,len(ms)):
        for q in pts:
            p=np.array(ms[a]@V(q));p_=np.array(ms[a-1]@V(q));b=np.array(ms[a].to_3x3()@V((0,-1,0)))
            add(sh,a,p0=p_,p1=p,v=np.array(vel[min(a,len(vel)-1)])+b*speed,spread=.35,life=.16,size=size,type=3,rate=rate,jit=.10,var=.3);add(sh,a,p0=p_+b*.9,p1=p+b*.9,v=np.array(vel[min(a,len(vel)-1)])*.55+b*speed*.4,spread=.5,life=.9,size=.26,type=4,rate=rate*.035,jit=.1,var=.4)
def groundfog(sh,x0,x1,y0,y1,rate=26,size=1.5,life=4.,v=(.5,.2,0),z=.35,warm=60):
    sh.fog=dict(x0=x0,x1=x1,y0=y0,y1=y1,rate=rate,size=size,life=life,v=v,z=z)
def setdress(y0=-300,y1=700,gap=26,seed=4,lamps=True,**k):
    W.rocks(gap=gap,seed=seed,y0=y0,y1=y1,**k)
    if lamps:W.lamps(max(y0,-150),min(y1,420))
GRID=dict(duck=(4.5,-3.),toilet=(1.55,-2.6),craft=(-1.6,-3.2),trolley=(.1,-8.2),gnome=(0.,-.9),piano=(-5.,-3.4));BOX=[(4.5,.2),(1.55,.2),(-1.6,.2),(-5,.2)]
RUMBLE=(9,0,0,0,0,.035,0)
def griddress(sh,crowdn=900,gate_y=-19):
    W.rocks(gap=36,cr=30);W.lamps();W.crowd(-34,30,crowdn);bevel(gate(gate_y))
def crowdrev(ts):return lambda t:.16+sum(1.0*math.exp(-((t-a)/.16)**2) for a in ts)
# ----------------------------------------------------------------
def neon(sh,txt,loc,size,ev,col,e,font='anton-400.ttf',ext=.10,align='CENTER',base=(.8,.8,.8)):
    """giant type standing in the world itself: it gets occluded, reflected and out of focus like everything else"""
    m=pbr('neon'+txt[:3],base,.4,emis=col,es=e);t=text('neon_'+txt[:3],txt,font,size,m,ext=ext,loc=loc,rot=(R(90),0,R(180)),align=align)
    if ev:key(t,'hide_render',0,[0]+[f for f,_ in ev],[1]+[1-v for _,v in ev],'CONSTANT')
    return t
def s01():
    sh=Shot('s01',103,['toilet','duck','piano','trolley','craft','gnome'],sun_az=208,grid=BOX,wet=.64);griddress(sh,1000)
    r=crowdrev((.9,2.3));still(sh,'duck',*GRID['duck'],r);still(sh,'toilet',*GRID['toilet'],crowdrev((.5,1.6,2.9)));still(sh,'craft',*GRID['craft']);still(sh,'trolley',*GRID['trolley'],r);still(sh,'gnome',*GRID['gnome']);idle_spider(sh,*GRID['piano'])
    camera(sh,lambda t:lerp((-1.9,16.6,.42),(.3,12.4,.95),ease(t/3.9)),lambda t:lerp((.2,-6,4.6),(0,-6,4.1),ease(t/3.5)),lens=27,f=5.6,focus=17,shake=.35)
    fill((1.5,17,5.5),(0,-3,1.4),7,1500,(1,.80,.62));skyflash(sh,[(26,1,.8),(58,2,1.),(63,1,.6)]);groundfog(sh,-9,9,-24,8,rate=5.5,size=1.0,z=.1)
    neon(sh,'THE ODD PRIX',(0,-46,11.4),7.7,[(26,1),(28,0),(30,1),(32,0),(35,1)],(1.,.62,.26),3.0,ext=.10);return sh
def s08():
    F=[RUMBLE,(2,-9,9,18,60,.085,1.55)];n=93;sh=Shot('s08',n,['toilet','duck'],sun_az=292,F=F,wet=.82,yr=(-22,106),ppm=112);setdress(gap=20,seed=6)
    a=sims.run_vehicle('toilet',1.9,-2.5,21,n/24+.1,F=F,path=[(-1e4,1.9),(20,1.9),(45,1.2),(1e4,1.6)],speed=[(0,21),(1.2,21.5),(3,23)]);b=sims.run_vehicle('duck',-3.0,1.5,21,n/24+.1,F=F,path=[(-1e4,-3.0),(20,-2.8),(45,-2.3),(1e4,-2.9)],speed=[(0,21),(3,20.8)])
    ma=drive(sh,'toilet',a);drive(sh,'duck',b);streamer(sh,ma,L=3.6);spray(sh,a);spray(sh,b,k=1.5,sizes=1.35)
    P=pos(a,sh);base=np.stack([0*P[:,0],smooth_follow(P[:,1],1/48,3.),0*P[:,0]],1);u=np.linspace(0,1,len(P))[:,None]
    camera(sh,base+np.array([8.2,5.6,.55])*(1-u)+np.array([7.4,2.2,.80])*u,P*np.array([.75,1,0])+np.array([-.3,1.35,1.66])*(1-u)+np.array([-.6,2.0,1.80])*u,lens=25.5,f=2.8,focus=7.0,shake=1.,rough=.8,lag=9.)
    skyfill((1,.5,.55),2.1);skyflash(sh,[(50,1,.6)]);return sh

def follow(P,w=3.):return np.stack([0*P[:,0],smooth_follow(P[:,1],1/48,w),0*P[:,0]],1)
def s02():
    sh=Shot('s02',62,['toilet','duck','craft'],sun_az=232,grid=BOX,wet=.72);griddress(sh,700);bl=(.22,.62,1.32,1.98);r=lambda t:.18+1.25*sum(math.exp(-((t-a)/.13)**2) for a in bl)
    m=still(sh,'toilet',*GRID['toilet'],r,look=lambda t:np.stack([.05*np.sin(t*4),0*t,.38*np.array([ease((x-.75)/.3) for x in t])],1));still(sh,'duck',*GRID['duck'],crowdrev((1.0,)));still(sh,'craft',*GRID['craft'])
    camera(sh,lambda t:lerp((3.05,.55,1.12),(2.75,.25,1.30),ease(t/1.9)),(1.50,-2.55,1.42),lens=38,f=2.4,focus=3.1,shake=.7,rough=lambda t:0,lag=0) if False else camera(sh,lambda t:lerp((3.15,.75,1.05),(2.80,.34,1.30),ease(t/2.6)),(1.50,-2.6,1.45),lens=36,f=2.4,focus=3.3,shake=.6,rough=.6)
    skyfill((.6,1,.5),1.5)
    for a in range(1,len(sh.fr)):
        k=max(0,r(sh.t[a])-.3)
        for sx in (1,-1):
            q=np.array(m[a]@V((sx*.37,-1.50,2.04)));add(sh,a,p0=q,v=(sx*.2,-1.6-3*k,1.5+2.5*k),spread=.5,life=.16+.10*k,size=.085,type=3,rate=1500*k,jit=.05,var=.3);add(sh,a,p0=q,v=(sx*.3,-1.5,1.6+k),spread=.35,life=1.2,size=.16,type=6,rate=26+60*k,jit=.05)
            if k>.7:add(sh,a,p0=q,v=(sx*.4,-3,3),spread=1.2,life=.6,size=.006,type=2,rate=500,jit=.03)
    skyflash(sh,[(30,2,.8)]);return sh
def s03():
    sh=Shot('s03',41,['piano','craft'],sun_az=190,grid=BOX,wet=.85);griddress(sh,700);still(sh,'craft',*GRID['craft']);idle_spider(sh,*GRID['piano'])
    camera(sh,lambda t:lerp((-3.55,1.35,.24),(-3.9,.75,.42),ease(t/1.9)),lambda t:lerp((-5.1,-3.2,.75),(-5.0,-3.2,1.35),ease(t/1.8)),lens=27,f=3.5,focus=3.6,shake=.5);skyfill((.3,1,.35),1.7);skyflash(sh,[(12,1,.8)])
    rest=[ik.rest_foot(PL,i) for i in range(6)];pv=None
    for a in range(1,len(sh.fr)):
        for i in (1,3,0):
            T=lambda x:x*2.6+{0:0,1:.0,3:.5}[i]
            if (T(sh.t[a])%1)>=.45>(T(sh.t[a-1])%1):p=np.array([GRID['piano'][0]+rest[i].x,GRID['piano'][1]+rest[i].y+.0,.02]);add(sh,a,p0=p,v=(0,0,1.7),spread=(.9,.9,.5),life=.5,size=.0045,type=0,rate=5200,jit=.03,var=.5)
    return sh
def s04():
    sh=Shot('s04',41,['craft','trolley','piano'],sun_az=222,grid=BOX,wet=.7);griddress(sh,700)
    look=lambda t:np.stack([.10*np.array([ease((x-1.0)/.25) for x in t]),.22*np.array([ease((x-.95)/.35) for x in t]),-.75*np.array([ease((x-.45)/.32) for x in t])],1)
    still(sh,'craft',*GRID['craft'],look=look);still(sh,'trolley',*GRID['trolley'],crowdrev((.4,1.2)));idle_spider(sh,*GRID['piano'])
    camera(sh,lambda t:lerp((-1.05,1.15,1.62),(-1.2,.50,1.66),ease(t/1.8)),(-1.6,-3.0,1.60),lens=50,f=2.2,focus=3.45,shake=.35);skyfill((.4,1,.5),1.5);skyflash(sh,[(6,1,.7)]);return sh
def s05():
    sh=Shot('s05',52,['gnome','toilet','craft','trolley'],sun_az=214,grid=BOX,wet=.8);griddress(sh,600);still(sh,'gnome',*GRID['gnome']);still(sh,'toilet',*GRID['toilet'],crowdrev((.3,)));still(sh,'craft',*GRID['craft']);still(sh,'trolley',*GRID['trolley'])
    camera(sh,lambda t:lerp((.20,1.75,.34),(.10,1.02,.46),t/2.1),lambda t:lerp((0,-.9,.56),(0,-.9,.66),t/2.1),lens=42,f=2.0,focus=lambda t:2.5-.35*t,shake=.18);skyfill((.3,1,.4),1.7)
    for m in ob('gnome.vac').data.materials:
        if m and 'LED' in m.name:
            b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED');v=np.where(((sh.t>.95)&(sh.t<1.12))|((sh.t>1.25)&(sh.t<1.42)),45.,3.);key(m.node_tree,f'nodes["{b.name}"].inputs["Emission Strength"].default_value',0,sh.fr,v,'CONSTANT')
    return sh
def official(sh,loc,s=1.5,face=180):
    """race starter: an alien holding a giant steel fork at the sky. In a thunderstorm."""
    import racers as RR
    c=coll('OFF');o,a,_=RR.alien('off',c,s,loc,sit=False,face=face);bpy.context.view_layer.update()
    def rw(n,ax,deg):pb=a.pose.bones[n];m=pb.matrix.copy();t=M.Translation(m.translation);pb.matrix=t@M.Rotation(R(deg),4,ax)@t.inverted()@m;bpy.context.view_layer.update()
    rw('uaL','Y',-78);rw('faL','Y',-6);rw('uaR','Y',34);rw('faR','Y',58);rw('head','X',-16);rw('head','Y',-10);h=a.matrix_world@a.pose.bones['haL'].tail;st=pbr('forksteel',(.72,.73,.75),.16,1)
    F=[tube('t',[(0,0,-.55),(0,0,.55)],1,st,radii=[.040,.022],smooth=False),tube('t',[(0,0,.5),(0,0,.62),(0,0,.72)],.030,st)]+[tube('t',[(0,0,.66),(x*.7,0,.74),(x,0,.86),(x,0,1.32)],1,st,radii=[.026,.026,.020,.007]) for x in (-.12,-.04,.04,.12)]
    f=join(F,'fork');f.location=h+V((0,0,.12));f.rotation_euler=(R(-4),R(4),R(12));return o,a,f,V(f.location)+V((0,0,1.32))
def s06():
    sh=Shot('s06',51,['duck','craft'],sun_az=250,grid=BOX,wet=.7);griddress(sh,600);still(sh,'duck',*GRID['duck'],crowdrev((.8,)));still(sh,'craft',*GRID['craft'])
    bx,by=7.55,3.4;st=W.rockmat('gst2',(.5,.44,.4),.5);bevel([box('ped',(1.5,1.5,1.2),(bx,by,.6),st,bev=.04),box('ped2',(1.8,1.8,.18),(bx,by,1.26),st,bev=.03)],.02);o,a,f,tip=official(sh,(bx,by,1.35),1.55,face=196);ON=30
    ch=pbr('charred',(.012,.011,.011),.9);g=N(ch.node_tree);b=ch.node_tree.nodes['Principled BSDF'];n=g('ShaderNodeTexNoise',{'Vector':g('ShaderNodeTexCoord').outputs['Object'],'Scale':9.,'Detail':4}).outputs[0];b.inputs['Emission Color'].default_value=(1,.22,.03,1);g.set(b.inputs['Emission Strength'],g.math('MULTIPLY',g.smooth(n,.60,.72),2.6))
    o2=o.copy();o2.data=o.data.copy();o2.data.materials.clear();o2.data.materials.append(ch);link(o2);key(o,'hide_render',0,[0,ON+1],[0,1],'CONSTANT');key(o2,'hide_render',0,[0,ON+1],[1,0],'CONSTANT')
    x=np.where(sh.fr>=ON,1.,0);j=np.exp(-np.maximum(sh.fr-ON,0)/9)*x;b0=a.location.copy();[key(a,'location',i,sh.fr,b0[i]+.030*j*np.sin(sh.fr*(5.1+i))) for i in range(2)]
    via=tip+V((.9,-1.6,6.5));bolts(sh,tuple(via),tuple(tip),11,ON,r=.034,light=26000);bolts(sh,tuple(tip+V((14,-40,150))),tuple(via),12,ON,r=.05,light=0,name='boltup')
    fb=np.array(f.location)
    for q,(da,db) in enumerate((((.12,0,1.25),(.95,.2,-2.4)),((-.12,0,1.25),(-.9,.3,-1.9)),((.04,0,1.2),(.25,.45,-1.1)))):bolts(sh,tuple(fb+np.array(da)),tuple(fb+np.array(db)),40+q,ON+q%2,r=.008,light=0,name=f'arc{q}')
    camera(sh,lambda t:lerp((4.7,8.9,.62),(5.0,8.0,.72),t/2.25),lambda t:lerp((7.35,3.2,3.35),(7.40,3.3,3.45),t/2.25),lens=27,f=3.2,focus=6.3,shake=.5+0,rough=.3);skyfill((-.5,1,.4),1.4);skyflash(sh,[(ON,1,1.1),(ON+3,2,.9)])
    for a_ in range(1,len(sh.fr)):
        q=sh.fr[a_]-ON
        if 0<=q<4:add(sh,a_,p0=tip-V((0,0,.6)),p1=tip,v=(0,0,1.5),spread=(3.2,3.2,3.),life=.9,size=.007,type=2,rate=16000,jit=.12,var=1.)
        if q>=1:h=np.array(b0)+np.array([0,0,1.35]);add(sh,a_,p0=h,p1=h+np.array([0,0,.35]),v=(.15,0,.7),spread=.28,life=1.6,size=.17,type=6,rate=150*math.exp(-q/40),jit=.30)
    return sh
def s07():
    n=72;sh=Shot('s07',n,['toilet','duck','piano','trolley','craft','gnome'],sun_az=200,grid=BOX,wet=.80);griddress(sh,700);T=n/24+.1;T0=.16
    def go(nm,x,y,d,path,a=11.):return sims.run_vehicle(nm,x,y,0.,T,F=sh.F,path=path,speed=[(0,0),(T0+d,0),(T0+d+2.2,a*2.2),(9,a*2.4)])
    X=dict(toilet=(1.55,-2.6,0.,[(-99,1.55),(-2.6,1.55),(6,2.15),(99,2.2)]),duck=(4.5,-3.,.10,[(-99,4.5),(-3,4.5),(8,4.9),(99,4.9)]),craft=(-1.6,-3.2,.06,[(-99,-1.6),(-3,-1.6),(5,-2.3),(99,-2.3)]),trolley=(.1,-8.2,.12,[(-99,.1),(-8,.1),(0,-2.0),(8,-2.2),(99,-2.2)]))
    for k,(x,y,d,p) in X.items():
        s=go(k,x,y,d,p);spin=np.maximum(0,sh.t-T0-d)[:len(s['spin'])];s['spin'][:len(spin)]+=(10*np.minimum(spin,.6)**1.0)[:,None]*(k in('toilet','duck'))
        m=drive(sh,k,s,(lambda t:1.0*math.exp(-((t-.05)/.12)**2)) if k!='craft' else None);spray(sh,s,k=1.5 if k!='duck' else 2.2,sizes=1.25 if k=='duck' else 1.)
        if k=='trolley':jet_fx(sh,m,s['V'],[(.82,-.95,1.12),(-.82,-.95,1.12)],1200)
        for a in range(1,len(sh.fr)):
            if T0+d<sh.t[a]<T0+d+.55 and k in('toilet','duck'):
                for w in (2,3):p=np.array(m[a]@V((WH[k][w][0],WH[k][w][1]-.4,.1)));add(sh,a,p0=p,v=(0,-7,2.6),spread=(1.2,2.2,1.2),life=.7,size=.006,type=0,rate=4200,jit=.3);add(sh,a,p0=p,v=(0,-3.5,1.),spread=.8,life=1.3,size=.40,type=1,rate=90,jit=.3)
    t=sh.t;y=GRID['piano'][1]+.5*10*np.maximum(0,t-.25)**2;g=sims.gait(PL,[(-99,-5.),(-3,-5.),(8,-5.6),(99,-5.6)],y,None,sh.F,cycle=.34,duty=.45);w=np.clip((t-.2)*5,0,1);rest=np.array([ik.rest_foot(PL,i)[:] for i in range(6)])+np.array([-5.,GRID['piano'][1],0]);g['foot']=rest[None]*(1-w)[:,None,None]+g['foot']*w[:,None,None];g['z']=g['z']*w+.03;g['pitch']=g['pitch']*w+.10*np.sin(np.clip((t-.2)/.8,0,1)*math.pi);g['roll']*=w;spider(sh,g)
    drive(sh,'gnome',gnome_path(sh,lambda t:(0.,-.9+.16*max(0,t-1.1)**1.3)))
    camera(sh,lambda t:(.10-.02*t,8.6,.26+.02*t),lambda t:lerp((.0,-3.,1.55),(.0,-1.2,.85),ease((t-1.5)/1.1)),lens=22,f=4.5,focus=lambda t:9.+.6*ease((t-1.6)/.6),shake=.5,rough=1.1);skyfill((.1,1,.45),1.5);skyflash(sh,[(2,1,.9)]);return sh
def s09():
    n=51;sh=Shot('s09',n,['piano','duck'],sun_az=205,wet=.85,yr=(-34,66),ppm=112);setdress(gap=18,seed=9);t=sh.t;y=-6+15.5*t;g=sims.gait(PL,[(-1e3,0.),(1e3,0.)],y,None,sh.F,cycle=.31,duty=.42);ms=spider(sh,g)
    d=sims.run_vehicle('duck',.5,-16.5,16.8,n/24+.1,F=sh.F,path=[(-1e3,.5),(1e3,.9)],speed=[(0,16.5),(9,17)]);drive(sh,'duck',d);spray(sh,d,k=1.5,sizes=1.3)
    P=np.stack([g['x'],y,0*y],1);u=np.linspace(0,1,len(P))[:,None];camera(sh,P+np.array([4.3,6.1,.50])*(1-u)+np.array([3.2,5.3,.95])*u,P+np.array([-.35,.2,1.42]),lens=27,f=3.5,focus=5.9,shake=1.,rough=1.);skyfill((.7,1,.35),2.6)
    for a in range(1,len(t)):
        for i in range(6):
            if g['con'][a,i] and not g['con'][a-1,i]:p=g['foot'][a,i];add(sh,a,p0=p,v=(0,5.5,2.3),spread=(1.5,1.8,.9),life=.6,size=.0055,type=0,rate=17000,jit=.08,var=.9);add(sh,a,p0=p,v=(0,4,.8),spread=.8,life=.9,size=.26,type=1,rate=700,jit=.1)
    return sh
def s10():
    n=82;sh=Shot('s10',n,['trolley','craft','toilet'],sun_az=14,wet=.80,yr=(-26,102),ppm=112);setdress(gap=20,seed=12);a=sims.run_vehicle('trolley',.5,0,20,n/24+.1,F=sh.F,path=[(-1e3,.5),(10,.2),(28,1.0),(50,.2),(1e3,.4)],speed=[(0,20),(1,21),(3.2,25)]);b=sims.run_vehicle('craft',-3.6,5,20.5,n/24+.1,F=sh.F,path=[(-1e3,-3.6),(20,-3.2),(45,-4.),(1e3,-4)],speed=[(0,20.5),(3,21.5)]);c=sims.run_vehicle('toilet',4.6,13,20.5,n/24+.1,F=sh.F,path=[(-1e3,4.6),(1e3,3.9)],speed=[(0,20.5),(3,21)])
    ma=drive(sh,'trolley',a);drive(sh,'craft',b);mc=drive(sh,'toilet',c);streamer(sh,mc,L=2.6);spray(sh,a,k=.9,drops=1300);spray(sh,c);jet_fx(sh,ma,a['V'],[(.82,-.95,1.12),(-.82,-.95,1.12)],1700,.15,10)
    for a_ in range(1,len(sh.fr)):
        p=np.array(b['P'][a_]);add(sh,a_,p0=p+np.array([-.9,-1,.05]),p1=p+np.array([.9,1,.05]),v=(0,15,.8),spread=(1.8,1.5,.5),life=.6,size=.004,type=0,rate=2600,jit=.3)
    P=pos(a,sh);B=follow(P);u=np.linspace(0,1,len(P))[:,None];uu=u*u*(3-2*u);camera(sh,B+np.array([2.5,-4.6,1.15])*(1-uu)+np.array([3.5,2.6,1.75])*uu+np.array([1.3,0,0])*(4*uu*(1-uu)),P*np.array([.7,1,0])+np.array([-.45,.9,1.30])*(1-uu)+np.array([-.15,-.1,1.42])*uu,lens=29,f=3.2,focus=4.9,shake=1.1,rough=1.,lag=9.);skyfill((.6,-1,.5),1.35)
    l=bpy.data.lights.new('jl','POINT');l.color=(1,.45,.14);l.shadow_soft_size=.25;o=bpy.data.objects.new('jl',l);link(o);ride(o,sh,P,(0,-1.6,1.1));key(l,'energy',0,sh.fr,260*(1+.35*sims.noise1(sh.t*22,3)));return sh
def s11():
    n=93;F=[RUMBLE,(1,-3.4,3.4,8,15.5,1.65,0)];sh=Shot('s11',n,['toilet','duck'],sun_az=228,sky='tex/sky5.hdr',F=F,wet=.85,ts=.31,yr=(-30,50),sun_e=6.5);setdress(gap=30,seed=15);TT_=n/24+.1
    st=W.rockmat('rampst',(.52,.45,.40),.5);Hr=lambda y:1.65*min(1,max(0,(y-8)/7.5));rg=np.random.default_rng(3);B_=[]
    import inspect
    for sx in (-1,1):
        for k in range(6):
            y0=8.15+k*1.23;h=Hr(y0+1.2)+.10
            if h>.2:B_.append(box('rb',(.42,1.19,h),(sx*3.58,y0+.6,h/2),st,bev=.05))
    for k in range(5):
        for j in range(2):B_.append(box('rf',(1.40,.40,.83),(-2.86+k*1.43+(.0 if j else 0),15.72,.42+j*.85),st,bev=.05))
    bevel(B_,.02);cr=pbr('signpaint',(.86,.83,.74),.6);text('t','NO REFUNDS','anton-400.ttf',1.02,cr,ext=.012,loc=(0,15.935,.46),rot=(R(90),0,R(180)))
    a=sims.run_vehicle('toilet',0.,5.5,19,TT_,F=F,ts=.31,path=[(-1e3,0),(1e3,.3)],speed=[(0,19),(9,19)]);b=sims.run_vehicle('duck',-1.0,-9.5,19.5,TT_,F=F,ts=.31,path=[(-1e3,-1.0),(1e3,-1.2)],speed=[(0,19.5),(9,19.5)])
    ma=drive(sh,'toilet',a,jig=1.6);drive(sh,'duck',b,jig=1.5);streamer(sh,ma,L=4.2,warm=50);spray(sh,a,drops=5200,mist=90,sizes=1.15);spray(sh,b,k=1.4,drops=5200,mist=90,sizes=1.4);P=pos(a,sh)
    for a_ in range(1,len(sh.fr)):
        if sh.t[a_]<.95:p=np.array(ma[a_]@V((0,-.4,1.0)));add(sh,a_,p0=p,v=np.array(a['V'][a_])*.93+np.array([0,0,1.3]),spread=(.55,.5,.7),life=1.2,size=.0075,type=0,rate=900,jit=.35,var=.3)
    camera(sh,lambda t:lerp((8.6,25.5,.55),(7.6,26.5,.75),t/1.1),P+np.array([-.2,.4,1.1]),lens=lambda t:34+4*t,f=2.8,focus=P+np.array([0,0,1.2]),shake=.5,lag=7.);skyfill((.7,.7,.4),1.35);return sh
def s12():
    n=62;sh=Shot('s12',n,['toilet','duck','piano','trolley','craft'],sun_az=8,wet=.86,yr=(-30,120),xr=(-20.,20.),ppm=78);setdress(gap=22,seed=21);T=n/24+.1
    for k,x,y,v in (('duck',-2.8,8,21),('toilet',1.7,11.5,21.3),('trolley',4.6,2.5,21.6),('craft',-5.6,-.5,21.8)):
        s=sims.run_vehicle(k,x,y,v,T,F=sh.F,path=[(-1e3,x),(25,x),(45,x*.8),(70,x*1.05),(1e3,x)],speed=[(0,v),(9,v+1)]);m=drive(sh,k,s);spray(sh,s,k=1.5 if k!='craft' else .5,sizes=1.4,mist=60)
        if k=='trolley':jet_fx(sh,m,s['V'],[(.82,-.95,1.12),(-.82,-.95,1.12)],900,.15,10)
        if k=='toilet':streamer(sh,m,L=4.)
    y=1.+19.5*sh.t;g=sims.gait(PL,[(-1e3,1.0),(1e3,.9)],y-3.2,None,sh.F,cycle=.29,duty=.40);spider(sh,g)
    B=np.stack([0*y,y,0*y],1);u=np.array([ease(q) for q in np.linspace(0,1,len(y))])[:,None];camera(sh,B+np.array([13,-15,10.5])*(1-u)+np.array([4.5,-13.,4.6])*u,B+np.array([0,7,0.5])*(1-u)+np.array([0,9,1.8])*u,lens=27,f=5.6,focus=17,shake=.8,rough=.25,roll=lambda t:-.09*math.sin(t*1.3));skyfill((.4,-1,.7),1.2);skyflash(sh,[(24,1,.7)]);return sh
def s13():
    n=41;sh=Shot('s13',n,['toilet','duck','piano','trolley','craft'],sun_az=218,wet=.84,yr=(-110,-6),ppm=100);W.rocks(gap=34,seed=7,y0=-420,y1=60);W.lamps(-130,20);W.crowd(-95,-10,900);T=n/24+.1
    for k,x,y,v in (('duck',-2.6,-88,20),('toilet',1.5,-85.5,20.4),('trolley',4.7,-92,21),('craft',-6.0,-93.5,21)):
        s=sims.run_vehicle(k,x,y,v,T,F=sh.F,path=[(-1e3,x),(1e3,x*.9)],speed=[(0,v),(9,v+1)]);m=drive(sh,k,s);spray(sh,s,k=1.6 if k!='craft' else .5,sizes=1.4,mist=70)
        if k=='trolley':jet_fx(sh,m,s['V'],[(.82,-.95,1.12),(-.82,-.95,1.12)],900,.15,10)
    y=-91+20*sh.t;spider(sh,sims.gait(PL,[(-1e3,.0),(1e3,0)],y-5,None,sh.F,cycle=.29,duty=.40));P=np.stack([0*y,y,0*y],1);camera(sh,(1.6,-14,.95),lambda t:(-.3,-90+20*t,1.75),lens=95,f=4.,focus=P+np.array([0,4.,1.]),shake=1.3,rough=.5);skyfill((.1,1,.35),1.4);return sh
# ------------ the finish ---------
SEED=24
def wreck(sh,T,racers=True):
    """play back the Bullet collapse on an arbitrary (ramped) clock T"""
    d=np.load(ROOT+f'sim/collapse{SEED}.npz');HZ=96;mt=W.rockmat('gaterest',(.50,.44,.40),.5,rest=True);n0=len(d['MF'])
    with bpy.data.libraries.load(ROOT+'lib/frags.blend') as (a,b):b.objects=sorted(a.objects)
    fr=b.objects;fr=sorted([o for o in fr if o],key=lambda o:o.name)
    for o in fr:link(o);o.data.materials.clear();o.data.materials.append(mt)
    def at(A,t):
        x=np.clip(t*HZ,0,n0-1.001);i=int(x);f=x-i;P,Q_=M(A[i].tolist()),M(A[i+1].tolist());l,q,_=P.decompose();l2,q2,_=Q_.decompose();m=q.slerp(q2,f).to_matrix().to_4x4();m.translation=l.lerp(l2,f);return m
    MF=d['MF']
    for i,o in enumerate(fr):bake(o,sh.fr,[at(MF[:,i],t) for t in T])
    keep=set(d['keep'].tolist());allg=gate(-7.);kept=[o for o in allg if o.name in keep];gone=[o for o in allg if o.name not in keep];bevel(allg);RS={}
    if racers:
        rel=dict(zip(d['names'].tolist(),d['rel'].tolist()))
        for n in ('toilet','duck','piano','trolley','craft'):
            A=d['R_'+n]
            if n!='piano':c=np.load(ROOT+f'sim/col_{n}.npz');v0=np.array([0,np.gradient(c['P'][:,1])[2]*HZ,0])
            else:v0=np.array([0,15.,0])
            ms=[]
            for t in T:
                m=at(A,max(t,0));
                if t<0:m=m.copy();m.translation+=V(v0*t)
                ms.append(m)
            RS[n]=ms;r=rel[n]/HZ
            if n!='piano':
                X=lambda k,t:c[k][int(np.clip(t*HZ,0,len(c[k])-1))];dr=np.array([ease((t-r-.1)/.35) for t in T]);sp=np.array([X('spin',min(max(t,0),r))+min(t,0)*v0[1]/sims.SPEC[n]['r']+max(0,t-r)*14*math.exp(-max(0,t-r)*.55) for t in T]);tr=np.array([X('tr',max(t,0)) for t in T])*(1-dr)[:,None]-sims.SPEC[n]['droop']*.8*dr[:,None]
                P=np.array([m.translation[:] for m in ms]);sim=dict(P=P,Q=np.array([m.to_quaternion()[:] for m in ms]),tr=tr,steer=.35*dr*np.sin(T*5),spin=sp,ct=np.array([[t<r+.25]*4 for t in T]),V=np.gradient(P,axis=0)/np.maximum(np.gradient(T),1e-6)[:,None],rate=RATE,ts=1,name=n);tt=sh.t.copy();sh.t=np.array(T)-T[0];drive(sh,n,sim,ms=ms,jig=1.3);sh.t=tt;RS[n+'_sim']=sim
            else:
                foot=np.zeros((len(T),6,3));con=np.zeros((len(T),6),bool);k=np.arange(int(8*96))/96-2.5;yy=np.interp(k,np.arange(n0)/HZ,A[:,1,3]);yy=np.where(k<0,A[0,1,3]+15.*k,yy);
                gg=sims.gait(PL,[(-1e3,A[0,0,3]),(1e3,A[0,0,3])],yy,None,sh.F,rate=4,cycle=.31,duty=.42);curl=np.array([ease((t-r)/.5) for t in T])
                for a,t in enumerate(T):
                    Bm=ms[a];gi=int(np.clip((t+2.5)*96,0,len(k)-1))
                    for i in range(6):
                        h=PL['hips'][i];s_=1 if h[0]>0 else -1;tw=.10*math.sin(t*9+i*1.7)*max(0,1-max(0,t-r)*.25);c_=Bm@V((s_*(.62+tw),h[1]*1.05,-.62+.3*tw+.12*(i%3)));foot[a,i]=np.array(gg['foot'][gi,i])*(1-curl[a])+np.array(c_)*curl[a]
                spider(sh,dict(foot=foot,x=T),ms)
    return dict(frags=fr,MF=MF,at=at,gone=gone,RS=RS,vol=d['vol'],HZ=HZ)
def finishset(sh,cy=(-46,26),cn=800):W.rocks(gap=36,seed=7,y0=-420,y1=200);W.lamps(-130,60);W.crowd(*cy,cn)
def s14():
    n=112;ON=13;sh=Shot('s14',n,['toilet','duck','piano','trolley','craft'],sun_az=196,wet=.8,yr=(-60,28),finish=0.,ppm=125);finishset(sh)
    f=sh.fr;rate=np.where(f<ON+2,1.,np.where(f<ON+10,1-(f-ON-2)/8*.62,np.where(f<78,.38,np.minimum(1.,.38+(f-78)/14*.62))));T=np.concatenate([[0],np.cumsum((rate[1:]+rate[:-1])/2)/48]);T=T-np.interp(ON,f,T);sh.t=T-T[0];w=wreck(sh,T)
    for o in w['frags']:key(o,'hide_render',0,[0,ON],[1,0],'CONSTANT')
    for o in w['gone']:key(o,'hide_render',0,[0,ON],[0,1],'CONSTANT')
    bolts(sh,(-30,-120,190),(0,-7,13.2),23,ON-1,r=.16,light=2.6e5,lat=(0,5,0));skyflash(sh,[(ON-1,1,1.2),(ON+2,2,1.)])
    camera(sh,lambda t:lerp((3.6,17.0,.85),(2.2,12.6,1.0),ease(t/2.4)),lambda t:lerp((-.6,-7,8.3),(-.1,-9,2.1),ease((t-.58)/.8)),lens=lambda t:23+13*ease((t-.75)/.9),f=4.,focus=22,shake=.6,rough=.9);skyfill((.15,1,.45),2.2)
    H_=w['HZ'];MF=w['MF'];n0=len(MF);vol=w['vol'];big=np.argsort(-vol)[:120];rs=np.random.default_rng(0)
    for a in range(1,len(T)):
        t=T[a]
        if t<0:continue
        i=int(min(t*H_,n0-2));dt=T[a]-T[a-1];gain=1/24/RATE/max(dt,1e-5)
        if t<.05:p=np.array([0,-7,12.6]);add(sh,a,p0=p-np.array([2.5,0,.4]),p1=p+np.array([2.5,0,.3]),v=(0,3,2),spread=(6,5,4),life=1.2,size=.022,type=2,rate=26000,jit=.8,var=1.);add(sh,a,p0=p-np.array([3,0,.6]),p1=p+np.array([3,0,.3]),v=(0,1.5,.5),spread=(3,2.6,2),life=2.6,size=1.0,type=4,rate=4200,jit=1.4);add(sh,a,p0=p-np.array([3,0,.6]),p1=p+np.array([3,0,.3]),v=(0,3,1.5),spread=(4.5,4,3.5),life=3.,size=.045,type=5,rate=9000,jit=1.2)
        for q in big[::2] if a%2 else big[1::2]:
            p=MF[i,q,:3,3];v=(MF[i+1,q,:3,3]-p)*H_;s_=np.linalg.norm(v);v2=(MF[max(i-2,0),q,:3,3]-MF[max(i-3,0),q,:3,3])*H_
            if s_>2.5:add(sh,a,p0=p,v=v*.35,spread=.5,life=1.5,size=.30,type=4,rate=34,jit=.4)
            if p[2]<1.3 and v2[2]<-5 and v[2]>v2[2]+3:add(sh,a,p0=(p[0],p[1],.1),v=(0,.6,.9),spread=(2.8,2.8,.7),life=2.2,size=.55,type=4,rate=1500,jit=.5);add(sh,a,p0=(p[0],p[1],.05),v=(0,.5,3.),spread=(2.2,2.2,1.5),life=.9,size=.008,type=0,rate=16000,jit=.4)
    for k in ('toilet','duck','trolley','craft'):
        s=w['RS'][k+'_sim'];spray(sh,dict(s,ct=s['ct']),k=1.3,sizes=1.2)
    for k in ('toilet','duck','piano','trolley','craft'):
        ms=w['RS'][k]
        for a in range(2,len(T)):
            v=(np.array(ms[a].translation)-np.array(ms[a-1].translation))/max(T[a]-T[a-1],1e-5)
            if T[a]>.5 and ms[a].translation.z<1.2 and np.linalg.norm(v[:2])>3:add(sh,a,p0=np.array(ms[a].translation)+np.array([0,.5,.1]),v=v*.5+np.array([0,0,1.6]),spread=(2,1.6,1.),life=.8,size=.007,type=0,rate=2600,jit=.8);add(sh,a,p0=np.array(ms[a].translation)+np.array([0,0,.05]),v=v*.6+np.array([0,0,1.5]),spread=1.5,life=.6,size=.008,type=2,rate=1100,jit=.5)
    return sh
def s16():
    n=124;sh=Shot('s16',n,['toilet','duck','piano','trolley','craft','gnome'],sun_az=203,wet=.86,yr=(-40,24),finish=0.,ppm=150);finishset(sh);T=4.1+sh.t*.08;w=wreck(sh,np.minimum(T,4.7))
    for o in w['gone']:bpy.data.objects.remove(o)
    X=-.95;yf=lambda t:-3.9+1.02*t
    def gp(t):return (X+.10*math.sin(t*1.25)-.03*t,yf(t))
    drive(sh,'gnome',gnome_path(sh,gp,0.0));L=w['MF'][-1][:,:3,3];near=[(round(float(p[0]),1),round(float(p[1]),1)) for p in L if abs(p[0]-X)<.75 and -4.5<p[1]<2.2];print('debris in the gnome lane',near)
    for i,o in enumerate(w['frags']):
        p=L[i]
        if abs(p[0]-X)<.72 and -4.6<p[1]<2.6:o.hide_render=True;o.animation_data_clear() if False else None
    P=np.array([(*gp(t),0) for t in sh.t]);u=np.linspace(0,1,len(P))[:,None];uu=u*u*(3-2*u)
    camera(sh,np.array([-2.15,4.7,.40])*(1-uu)+np.array([-1.75,3.9,.36])*uu,P*np.array([.8,.55,0])+np.array([.15,-.35,.62])*(1-uu)+np.array([.10,.05,.52])*uu,lens=lambda t:30,f=3.0,focus=P+np.array([0,0,.4]),shake=.35,lag=4.);skyfill((-.5,1,.45),3.6)
    groundfog(sh,-9,9,-17,-3,rate=6,size=.9,life=4.5,z=.12);rs=np.random.default_rng(1)
    for a in range(1,len(sh.fr)):
        if sh.t[a]<1.1:add(sh,a,p0=(-7,-9,.6),p1=(7,-6,2.2),v=(.3,.25,-.1),spread=.5,life=3.,size=.85,type=4,rate=170*(1.1-sh.t[a]),jit=1.6)
        for q,(x,y) in enumerate(((1.0,-3.6),(-2.,-10.5),(4.5,-10.5))):add(sh,a,p0=(x,y,1.2),v=(.12,.1,.9),spread=.25,life=2.6,size=.20,type=6,rate=16,jit=.25)
        tc=(1.02**-1)*(3.9)
        if tc<sh.t[a]<tc+.30:
            for sx in (-6.9,6.9):add(sh,a,p0=(sx,.4,1.0),v=(-sx*.95,.6,6.8),spread=(1.6,1.6,1.6),life=5.,size=.017,type=7,rate=2600,jit=.15,var=.7)
    return sh
def s17():
    n=148;sh=Shot('s17',n,['gnome'],sun_az=196,sky='tex/sky5.hdr',wet=.86,yr=(-24,24),ppm=130,plain=True);W.rocks(gap=30,seed=31,y0=-300,y1=200,n_near=60);W.crowd(-16,7,520,bob=(.42,7.));st=W.rockmat('podst',(.5,.44,.4),.5);gold=pbr('gold',(1.,.62,.18),.16,1);RRm=MAT
    B=[box('pod1',(1.0,.9,.95),(0,0,.475),st,bev=.03),box('pod2',(1.0,.9,.62),(1.02,0,.31),st,bev=.03),box('pod3',(1.0,.9,.42),(-1.02,0,.21),st,bev=.03)]
    for x,z,s in ((0,.62,'1'),(1.02,.38,'2'),(-1.02,.24,'3')):text('t',s,'anton-400.ttf',.38,gold,ext=.012,loc=(x,.462,z+.05),rot=(R(90),0,R(180)))
    drive(sh,'gnome',gnome_path(sh,lambda t:(0,0)));ob('gnome.root').location;[key(ob('gnome.root'),'location',i,[1],[v]) for i,v in enumerate((0,0,.916))]
    v=[];f=[];ns=48;prof=((.0,.115),(.035,.115),(.09,.055),(.098,0),(.088,0),(.07,.05),(.0,.085))
    for i in range(ns):
        for (rr,z) in prof:v.append((rr*math.cos(2*math.pi*i/ns),rr*math.sin(2*math.pi*i/ns),z))
    k=len(prof)
    for i in range(ns):
        for j in range(k-1):f.append((i*k+j,((i+1)%ns)*k+j,((i+1)%ns)*k+j+1,i*k+j+1))
    p=join([mesh_obj('t',v,f,gold),cyl('t',(0,0,.10),(0,0,.55),.014,gold,seg=24)],'trophy');p.location=(.30,.18,.955)
    camera(sh,lambda t:lerp((1.05,3.9,.98),(.62,2.95,1.22),ease(t/6.0)),lambda t:lerp((0,0,1.13),(0,0,1.38),ease(t/5.2)),lens=40,f=2.2,focus=lambda t:4.0-1.0*ease(t/6.0),shake=.3);skyfill((.5,1,.4),2.4)
    for a in range(1,len(sh.fr)):add(sh,a,p0=(-4,-3.5,4.2),p1=(4,2.2,4.2),v=(0,.1,-1.),spread=.8,life=6.2,size=.013,type=7,rate=420,jit=1.8,var=.3)
    for a in range(1,3):add(sh,a,p0=(-3,-3,2.4),p1=(3,2,3.4),v=(0,.1,-1.),spread=.8,life=6.2,size=.013,type=7,rate=9000,jit=2.6,var=.3)
    for w_,x_ in (('WIN',.75),('NER',-4.95)):neon(sh,w_,(x_,-9,2.15),4.4,None,(.0,.40,.34),1.,ext=.06,base=(.0,.05,.045))
    skyflash(sh,[(34,1,.7)]);return sh
SH={k:v for k,v in globals().items() if k[0]=='s' and k[1:].isdigit()}
def run(name,mode,args):
    t=time.time();sh=SH[name]()
    if 'glowcyan' in bpy.data.materials:
        for m in bpy.data.materials:
            if m.name.startswith('glowcyan'):set_in(m,Emission_Strength=2.6)
    if not hasattr(sh,'fog'):sh.fog=None
    pickle.dump(dict(name=sh.name,n=sh.n,cam=sh.cam,em=sh.em,sun=sh.sun,flash=sh.flash,ts=sh.ts,wind=sh.wind,expo=sh.expo,over=sh.over,rate=RATE,fog=sh.fog),open(sh.dir+'meta.pkl','wb'));print(name,'built',round(time.time()-t,1),flush=True)
    for m in bpy.data.materials:
        if m.use_nodes and m.name!='jetcore':m.cycles.emission_sampling='NONE'
    if mode=='still':
        for f in args:png(sh.dir+f'still_{f}.png',int(f),expo=.5+sh.expo,pct=int(os.environ.get('PCT','45')),spp=int(os.environ.get('SPP','8')))
    if mode in('exr','final'):
        vl=S().view_layers[0];vl.use_pass_z=True;a=vl.aovs.add();a.name='wet';a.type='VALUE';settings(spp=int(os.environ.get('SPP','12')),pct=100,w=int(os.environ.get('W','1536')),h=int(os.environ.get('H','643')));r=S().render;im=r.image_settings
        try:im.media_type='MULTI_LAYER_IMAGE'
        except Exception as e:print(e)
        im.file_format='OPEN_EXR_MULTILAYER';im.color_depth='16';im.exr_codec='ZIP'
        fs=[int(f) for f in args] if args else range(1,sh.n+1)
        for f in fs:
            p=sh.dir+f'f{f:04d}.exr'
            if os.path.exists(p) and mode=='final':continue
            t=time.time();S().frame_set(f);r.filepath=p+'.tmp.exr';bpy.ops.render.render(write_still=True);os.replace(p+'.tmp.exr',p);print('EXR',name,f,round(time.time()-t,1),flush=True)
if __name__=='__main__':run(sys.argv[1],sys.argv[2],sys.argv[3:])

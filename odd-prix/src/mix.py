"""The Odd Prix sound mix: every event is pinned to a shot frame, music ducks under the commentator, everything stops dead when the lightning hits."""
import numpy as np,subprocess,json,sys
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;RAW='audio/raw/';A=json.load(open('audio/pick.json')) if len(sys.argv)<0 else {}
SHOTS=[('s01',103),('s02',62),('s03',41),('s04',41),('s05',52),('s06',51),('s07',72),('s08',93),('s09',51),('s10',82),('s11',93),('s12',62),('s13',41),('s14',112),('s16',124),('s17',148)]
T0={};k=0
for s,n in SHOTS:T0[s]=k/24;k+=n
END=k/24;TOTAL=END+110/24
at=lambda s,f=1:T0[s]+(f-1)/24
_c={}
def L(k,tempo=1.,pitch=1.):
    key=(k,tempo,pitch)
    if key not in _c:
        af=[]
        if pitch!=1:af+=[f'asetrate={int(SR*pitch)}',f'aresample={SR}']
        if tempo!=1:af+=[f'atempo={tempo}']
        _c[key]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',RAW+k+'.mp3','-ar',str(SR),'-ac','2']+(['-af',','.join([f'aresample={SR}']+af)] if af else [])+['-f','f32le','-'],capture_output=True).stdout,'f4').reshape(-1,2).astype('f8')
    return _c[key]
def cut(x,a,b=None,fi=.004,fo=.03):
    y=x[int(a*SR):None if b is None else int(b*SR)].copy();n=min(int(fi*SR),len(y));y[:n]*=np.linspace(0,1,n)[:,None];n=min(int(fo*SR),len(y));y[-n:]*=np.linspace(1,0,n)[:,None]**1.5;return y
def filt(x,lo=None,hi=None,o=2):
    if lo:x=sosfilt(butter(o,lo,'highpass',fs=SR,output='sos'),x,axis=0)
    if hi:x=sosfilt(butter(o,hi,'lowpass',fs=SR,output='sos'),x,axis=0)
    return x
db=lambda d:10**(d/20)
class Bus:
    def __init__(s):s.x=np.zeros((int((TOTAL+3)*SR),2))
    def add(s,y,t,g=0.,pan=0.):
        i=int(round(t*SR));
        if i<0:y=y[-i:];i=0
        y=y[:len(s.x)-i]*db(g);p=(pan+1)*np.pi/4;y=y*np.array([np.cos(p),np.sin(p)])*2**.5 if pan else y;s.x[i:i+len(y)]+=y
def rms(x,w=.03):
    n=int(w*SR);k=np.ones(n)/n;return np.sqrt(np.maximum(fftconvolve((x**2).mean(1),k,'same'),1e-12))
def ir(sec,seed,dark=3500):
    r=np.random.default_rng(seed);n=int(sec*SR);t=np.arange(n)/SR;x=r.normal(size=(n,2))*np.exp(-6.9*t/sec)[:,None];x[:int(.012*SR)]*=.2;return filt(x,150,dark)/np.sqrt((x**2).sum()/2)
def rev(x,sec,seed=1,dark=3500):h=ir(sec,seed,dark);return np.stack([fftconvolve(x[:,c],h[:,c])for c in(0,1)],1)
def norm(x,d):return x*db(d)/np.sqrt(np.mean(x[np.abs(x).max(1)>1e-3]**2)+1e-12)
def env(x,pts):
    t=np.arange(len(x))/SR;return x*np.interp(t,[p[0] for p in pts],[p[1] for p in pts])[:,None]
V,M,F,X=Bus(),Bus(),Bus(),Bus()   # voice, music, effects, effects that survive the music stop
K=dict(vA='HWaj3eZQbRmHXRiQz7oB',vB='4pS12TGCOkR2n03TORuT',vC='6GlXJ1u3SK8NUSLugEMv',mus='x0FjBtG6H2IU5MxLnGtJ',shy='FZH4EP1K45NYcFvpdKsY',win='j1JzniYyzvGUPSZxp4re',rev='V9Vt0orm1TAAEXD0cxI4',rev2='a45hm768OfnWmpmzPee4',pack='2nzCT5TOzQMzUsXMiLDM',pack2='LEJb7g4Yl6wAwGn22OPv',eng='Qbchxx7MN1WabNjUxZkf',eng2='SAyZNY6yCWJBemXNMmf3',jet='QegYBa8Y64hpHuOxle3d',vac='k7SwRRv6HEU4Rv16pI8B',bolt='3quhW50suLtbmjfQ0Jca',bolt2='NPot3UJGITq16qtTPEDW',arch='nf4mcxef5plX0CVYw6fL',arch2='VsKJlzuuYeBkH8vEKddl',piano='Le3VhtBfsay8QcVhSxSh',piano2='gi7d2nzMB5MxgoA2hWoo',crowd='6iLQ5jdg2eyKJB9tLLXo',crowd2='YzJQtZQNksCpGO3Sxei7',gasp='S6Azcu0rolDYFQq6lFvn',flush='mAprCAsjrsOBq2AWFhD2',squeak='GkQfbYMlobhTWH0S8TpB',squeak2='oYvAc9oib0vfckzJVZCD',gal='5cuqzHCz4eF4Ddj3UK4K',gal2='DjRRyGAwirlwahzFHN05',conf='BqbpkhLknZAvrrsA9zuL',conf2='D3v79dZHkwn9ks3siSnZ',buzz='c6nKkMEpAgirC4NJFcPI')
S=lambda n,*a,**k:L(K[n],*a,**k)
BOLT=at('s14',12)+.02;FORK=at('s06',30);LINE=at('s16')+3.82
# ---- commentator ------------------------------------------------------------------
vo=[]
def say(k,a,b,t,tempo=1.,g=0.,name=''):
    y=cut(S(k),a-.03,b+.10,.01,.06)
    if tempo!=1:
        r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af',f'atempo={tempo}','-f','f32le','-'],input=y.astype('f4').tobytes(),capture_output=True).stdout;y=np.frombuffer(r,'f4').reshape(-1,2).astype('f8')
    e=20*np.log10(np.percentile(rms(y,.05),85)+1e-9);V.add(y,t,-18-e+g);vo.append((round(t,2),round(t+len(y)/SR,2),name))
say('vA',.05,1.77,.55,1.03,name='Welcome');say('vA',2.09,5.07,2.38,1.06,name='finest..Earth')
say('vA',6.52,7.23,at('s02')+1.05,name='Number two.');say('vA',7.75,8.30,at('s02')+1.98,name='Naturally.',g=-1)
say('vA',9.53,11.36,at('s03')+.22,1.04,name='piano');say('vA',12.51,14.28,at('s04')+.40,1.04,name='vehicle');say('vA',15.37,16.29,at('s05')+.85,name='gnome',g=-1);say('vA',17.62,18.53,at('s06')+.12,name='fork',g=-2)
say('vB',.12,1.10,at('s07')+.03,name='OFF',g=1);say('vB',2.36,3.14,at('s07')+2.05,name='Most of them',g=-1)
say('vB',4.30,8.59,at('s08')+.28,1.05,name='wheel to wheel');say('vB',9.49,11.13,at('s09')+.62,1.03,name='tempo');say('vB',12.21,15.82,at('s10')+.30,1.06,name='bad wheel')
say('vB',16.80,21.06,at('s11')+.98,1.05,name='AIRBORNE',g=.5);say('vB',22.05,23.35,at('s12')+1.42,name='final straight');say('vB',23.49,25.07,at('s12')+2.80,name='Nothing can stop',g=.5)
say('vC',.17,1.10,at('s14',108),name='Except that',g=-2);say('vC',2.50,2.86,at('s16')+1.25,name='hang on',g=-5);say('vC',3.70,4.32,at('s16')+2.25,name='hang on',g=-4)
say('vC',5.46,9.57,LINE+.08,name='GNOME',g=1);say('vC',10.62,11.27,at('s17')+2.98,name='Top speed',g=-.5);say('vC',11.56,13.50,at('s17')+3.80,name='3.7',g=-.5)
for a,b in zip(vo,vo[1:]):
    if b[0]<a[1]-.12:print('OVERLAP',a,b)
print(vo)
v=filt(V.x,95,11000);v=v+.35*filt(v,1800,5200)          # broadcast presence
r=np.maximum(rms(v,.012),1e-5);thr=db(-19);v=v*(np.minimum(1,(thr/r))**.55)[:,None]*db(4)
pa=np.zeros_like(v)                                     # stadium loudspeaker slap
for d,g in((.118,-15),(.236,-20),(.41,-25)):
    n=int(d*SR);pa[n:]+=filt(v[:-n],300,3200)*db(g)
v=v+pa+rev(filt(v,300,4000),1.6,5)[:len(v)]*db(-27)
# ---- music ------------------------------------------------------------------------
m0=at('s07')-32*60/140-.003;m=S('mus');M.add(cut(m,0,BOLT-m0,.002,.012),m0,-4.5);tail=cut(m,BOLT-m0-.35,BOLT-m0,.05,.01);X.add(rev(tail,2.6,7,2500),BOLT-.35,-20)
M.add(env(cut(S('shy'),0.,5.2),[(0,1),(3.9,1),(4.3,.0)]),LINE-4.22,0.);w=S('win');M.add(w,LINE-.02,-4.)
# ---- grid -------------------------------------------------------------------------
def loop(x,sec,xf=.6):
    n=int(xf*SR);o=x.copy();f=np.linspace(0,1,n)[:,None]
    while len(o)<(sec+1)*SR:o=np.concatenate([o[:-n],o[-n:]*np.sqrt(1-f)+x[:n]*np.sqrt(f),x[n:]])
    return o[:int(sec*SR)]
cr=lambda sec:norm(loop(np.concatenate([cut(S('crowd'),1.5,7.5,.3,.3)]),sec)+.8*loop(cut(S('crowd2'),1.5,8.,.3,.3),sec),-24)
g=cr(at('s07')+3.4);F.add(env(filt(g,200,6000),[(0,0),(.6,1),(at('s02'),.8),(at('s05')-.1,.7),(at('s05')+.1,.35),(at('s06'),.55),(FORK,.7),(FORK+.4,1.5),(at('s07')+1.8,1.2),(at('s07')+3.4,0)]),0,-3)
F.add(cut(S('rev'),.45,4.2,.02,.5),.15,-13,-.3);F.add(cut(S('rev2'),0,3.2,.02,.6),at('s02')-.06,-7.5,.15);F.add(cut(S('rev'),2.,3.3,.02,.4),at('s02')+1.5,-15,.4)
F.add(cut(S('gal2'),0,1.7,.01,.25),at('s03')-.02,7);F.add(cut(S('piano2'),.9,2.6,.05,.4),at('s03')+.35,-4);F.add(filt(cut(S('rev2'),4.,5.7,.1,.2),None,900),at('s03'),0)
t=np.arange(int(1.9*SR))/SR;hum=sum(np.sign(np.sin(2*np.pi*f0*t+np.sin(2*np.pi*.7*t)*2))*a for f0,a in((55,.5),(55.6,.5),(82.5,.3)));sw=np.sin(2*np.pi*(210+60*np.sin(2*np.pi*3.1*t))*t*.5+4*np.sin(2*np.pi*5.2*t));hum=np.stack([filt(hum[:,None],40,420)[:,0]+.12*sw,filt(hum[:,None],40,480)[:,0]+.12*np.roll(sw,400)],1);HUM=env(norm(hum,-22),[(0,0),(.12,1),(1.65,1),(1.9,0)]);F.add(HUM,at('s04')-.06,0)
F.add(env(cut(S('vac'),7,9.4,.1,.15),[(0,1)]),at('s05')-.02,11);F.add(cut(S('piano2'),1.2,2.,.05,.3),at('s04')+.3,-12,.6)
F.add(cut(S('buzz'),0,None,.02,.01),FORK-2.03,7);F.add(cut(S('bolt'),0.,7,.001,2.),FORK-.015,-3.5);F.add(cut(S('bolt2'),0,3,.001,1.),FORK,-9,.4)
sub=lambda f0,f1,d,a:np.repeat((np.sin(2*np.pi*np.cumsum(np.linspace(f0,f1,int(d*SR)))/SR)*np.exp(-np.arange(int(d*SR))/SR/a))[:,None],2,1)
F.add(sub(75,32,1.4,.5),FORK,-9)
# ---- race -------------------------------------------------------------------------
F.add(cut(S('rev'),.6,2.6,.005,.6),at('s07')-.02,-5,-.3);F.add(cut(S('pack'),.95,6.,.02,1.2),at('s07')-.10,-2.5);F.add(cut(S('gal'),3.3,5.2,.01,.4),at('s07')+.25,2,-.5);F.add(env(cut(S('vac'),7,8.6,.2,.1),[(0,1)]),at('s07')+1.75,11)
def doppler(x,r0,r1):
    n=len(x);r=np.linspace(r0,r1,n);p=np.cumsum(r);p=p[p<n-1];i=p.astype(int);f=(p-i)[:,None];return x[i]*(1-f)+x[i+1]*f
F.add(cut(S('eng'),1.,4.95,.02,.08),at('s08')-.03,-6);F.add(cut(S('eng2'),4.,8.,.02,.08),at('s08')-.03,-10,-.5)
F.add(S('squeak'),at('s08')+.95-.5,-9,.4);F.add(S('squeak2',1.,1.12),at('s08')+2.75-.5,-11,.4)
F.add(cut(S('eng2'),8.,10.2,.02,.08),at('s09')-.02,-13);F.add(filt(cut(S('eng'),6.,8.2,.02,.08),None,2200),at('s09')-.02,-9)

gt=np.arange(0,2.13,.31/6);rg=np.random.default_rng(4)
for i,q in enumerate(gt):
    a=float(rg.uniform(0,.02));y=cut(S('piano'),.0+a,.16+a,.001,.12);y=doppler(y,*(2*[float(rg.choice([.8,.9,1.,1.12,1.25,1.5]))]));F.add(y,at('s09')+q,-9+3*(i%3==0),float(rg.uniform(-.5,.5)))
F.add(cut(S('gal'),3.2,5.35,.01,.1),at('s09'),8)
F.add(cut(S('jet'),3.,6.5,.02,.10),at('s10')-.03,-3.5);F.add(cut(S('jet'),0.,3.4,.02,.1),at('s10')-.02,-9,.5)
for q in np.arange(.15,3.35,.24):                       # the bad wheel
    d=.10;tt=np.arange(int(d*SR))/SR;fq=2350+rg.uniform(-120,120);y=np.sin(2*np.pi*np.cumsum(fq*(1+.10*np.sin(np.pi*tt/d)))/SR)*np.sin(np.pi*tt/d)**.7;y=y+.4*np.sin(2*np.pi*np.cumsum(2.02*fq*(1+.10*np.sin(np.pi*tt/d)))/SR)*np.sin(np.pi*tt/d);F.add(np.repeat(y[:,None],2,1),at('s10')+q,-26,.25)
# slow motion
t=np.arange(int(4.*SR))/SR;ns=np.random.default_rng(2).normal(size=(len(t),2));wh=filt(ns,60,320)*3+filt(ns,300,900)*.8;F.add(env(norm(wh,-20),[(0,0),(.25,1.4),(.9,.5),(2.2,1.),(3.,1.5),(3.88,.6),(3.95,0)]),at('s11')-.03,-1)
F.add(filt(cut(S('eng',1.,.45),2,5.95,.03,.1),None,700),at('s11')-.03,-3);F.add(sub(90,28,1.8,.7),at('s11'),-8)
F.add(cut(S('flush'),.18,3.4,.01,1.),at('s11')+1.55,-1.5);F.add(S('squeak',1.,.55),at('s11')+2.6-.9,-9,-.3)
F.add(cut(S('eng2'),2.2,4.85,.02,.05),at('s12')-.02,-6);F.add(cut(S('jet'),6.,8.65,.02,.05),at('s12')-.02,-8,.4);F.add(cut(S('gal'),3.2,5.7,.01,.1),at('s12'),4,-.2)
F.add(cut(S('pack2'),2.7,5.2,.05,.02),at('s13')-.03,-1);F.add(cut(S('eng'),10.,12.5,.05,.02),at('s13'),-9)
# ---- the finish line --------------------------------------------------------------
c14=lambda f:at('s14',f)
F.x[int(BOLT*SR):]*=np.exp(-np.arange(len(F.x)-int(BOLT*SR))/SR/.05)[:,None]
X.add(cut(S('bolt'),0,None,.001,1.),BOLT-.012,-1);X.add(cut(S('bolt2'),0,None,.001,1.),BOLT-.01,-5,-.4);X.add(sub(70,24,3.,1.),BOLT,-4)
X.add(filt(cut(S('eng',1.,.42),6,10.2,.05,.8),None,520),BOLT+.25,-6);X.add(env(filt(S('arch',1.,.62),None,2600),[(0,0),(.4,1),(3,.8),(6,0)]),BOLT+.15,-9)
X.add(S('gasp'),BOLT+.35-.5,-2)
X.add(filt(S('piano2',1.,.7),200,None),c14(34),-15);X.add(sub(80,30,.8,.25),c14(34),-6);X.add(cut(S('conf'),.24,.6,.001,.2),c14(34),-9)
X.add(S('squeak',1.,.8),c14(56)-.62,-4,.35);X.add(sub(70,28,1.,.3),c14(56),-6)
X.add(S('piano'),c14(66)-.01,1.5,-.25);X.add(S('piano2',1.,.85),c14(92)-.02,2,-.2)
X.add(cut(S('conf2'),.24,.7,.001,.2),c14(79),-8,.3);X.add(cut(S('bolt2'),0,1.2,.001,.6),c14(85),-10,-.4)
X.add(cut(S('arch'),0,None,.004,2.),c14(91),-1.5);X.add(cut(S('arch2'),0,None,.004,2.),c14(97),-4,.3)
s16=at('s16');X.x[int((s16+.2)*SR):]*=np.interp(np.arange(len(X.x)-int((s16+.2)*SR))/SR,[0,1.4,3.],[1,.35,.16])[:,None]
# ---- the gnome --------------------------------------------------------------------
Y=Bus();Y.add(cut(S('vac'),6.5,12.,.5,.5),s16+.35,12.5);Y.add(cut(S('piano2'),2.4,4.,.02,.6),s16+1.9,0,-.4);Y.add(S('squeak2',1.,.7),s16+3.05-.72,-19,.5)
Y.add(cut(S('conf'),.2,None,.001,.5),LINE+.06,-3,-.6);Y.add(cut(S('conf2'),.2,None,.001,.5),LINE+.11,-3,.6)
g=cr(END-LINE+3.);Y.add(env(g,[(0,0),(.25,1),(2,1.25),(END-LINE-.6,1.),(END-LINE+.5,.35),(END-LINE+3,0)]),LINE+.02,3.5);Y.add(env(np.roll(g,30000,0)[:,::-1],[(0,0),(.4,1),(2.5,.7),(END-LINE,0)]),LINE+.1,1)
Y.add(S('squeak'),END+3.7-.5,-6)
# ---- mix --------------------------------------------------------------------------
side=np.convolve(np.clip(rms(v,.06)/db(-26),0,1),np.ones(9600)/9600,'same')
mu=filt(M.x,28)*(1-.50*side)[:,None];fx=(F.x)*(1-.34*side)[:,None]+X.x*(1-.25*side)[:,None]+Y.x*(1-.28*side)[:,None]
gd=np.interp(np.arange(len(mu))/SR,[at('s05')-.05,at('s05')+.08,at('s06')-.1,at('s06')+.1,at('s07')+1.75,at('s07')+1.95,at('s07')+2.85,at('s08'),at('s11'),at('s11')+.15,at('s12')-.3,at('s12')],[1,.5,.5,1,1,.42,.42,1,1,.72,.72,1])
mu=mu*gd[:,None];sl=(np.arange(len(mu))/SR>at('s11'))&(np.arange(len(mu))/SR<at('s12')-.12)
lp=filt(mu,None,1400);k=np.convolve(sl.astype(float),np.ones(4800)/4800,'same')[:,None];mu=mu*(1-.75*k)+lp*.95*k          # the slow-motion filter dip
mix=mu*db(-1.5)+fx*db(-1.)+v*db(1.5)
n=int(TOTAL*SR);mix=mix[:n];fo=int(1.0*SR);mix[-int(.25*SR):]*=np.linspace(1,0,int(.25*SR))[:,None]
if __name__=='__main__':
    # look-ahead limiter
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    mix*=db(-.8);pk=np.abs(mix).max(1);e=maximum_filter1d(pk,int(.008*SR));gn=np.minimum(1,.84/np.maximum(e,1e-6));gn=uniform_filter1d(gn,int(.008*SR));y=mix*gn[:,None]
    import wave
    for nm,z in (('mix',y),('stem_voice',v[:n]),('stem_music',mu[:n]),('stem_fx',fx[:n])):
        with wave.open(f'audio/{nm}.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(z,-1,1)*32767).astype('<i2').tobytes())
    st=lambda z:' '.join(f'{a:.0f}' for a in 20*np.log10(np.sqrt((z[:len(z)//SR*SR].reshape(-1,SR,2)**2).mean((1,2)))+1e-9))
    print('END',END,'TOTAL',TOTAL);print('voice',st(v[:n]));print('music',st(mu[:n]));print('fx   ',st(fx[:n]));print('mix  ',st(y));print('limiter max reduction dB',round(20*np.log10(gn.min()),1),'share>1dB',round(float((gn<.89).mean()),3))

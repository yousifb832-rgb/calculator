"""GPU particles: a GLSL compute shader integrates every particle (drag, gravity, curl noise, bounce)."""
import moderngl,numpy as np
CTX=None
def ctx():
    global CTX
    if CTX is None:CTX=moderngl.create_standalone_context(backend='egl',require=430)
    return CTX
CS='''
#version 430
layout(local_size_x=256) in;
struct P{vec4 p;vec4 v;vec4 a;};            // p.w=age  v.w=life  a=(size,type,rand,spin)
layout(std430,binding=0) buffer B{P q[];};
struct E{vec4 p0;vec4 p1;vec4 v;vec4 s;vec4 k;ivec4 r;};  // emitter: segment p0->p1, velocity, spread, (life,size,type,sizevar), (start,count)
layout(std430,binding=1) readonly buffer C{E em[];};
uniform int NE,N,mode,ei;uniform float dt,T,seed;uniform vec3 wind;uniform float ground;
uint st;float rnd(){st=st*747796405u+2891336453u;uint w=((st>>((st>>28u)+4u))^st)*277803737u;w=(w>>22u)^w;return float(w)/4294967295.;}
vec3 h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx)*2.-1.;}
vec3 vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec3 r=vec3(0);for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,o);r+=w.x*w.y*w.z*h(i+o);}return r;}
vec3 curl(vec3 p){const float e=.15;vec3 dx=vnoise(p+vec3(e,0,0))-vnoise(p-vec3(e,0,0)),dy=vnoise(p+vec3(0,e,0))-vnoise(p-vec3(0,e,0)),dz=vnoise(p+vec3(0,0,e))-vnoise(p-vec3(0,0,e));
 return vec3(dy.z-dz.y,dz.x-dx.z,dx.y-dy.x)/(2.*e);}
void main(){uint id=gl_GlobalInvocationID.x;
 if(mode==0){E e=em[ei];if(id>=uint(e.r.y))return;uint k=(uint(e.r.x)+id)%uint(N);st=k*9781u+uint(T*7919.)*6271u+uint(seed*131.)+uint(ei)*911u+1u;rnd();rnd();
  float u=rnd();vec3 g=vec3(rnd()+rnd()+rnd()-1.5,rnd()+rnd()+rnd()-1.5,rnd()+rnd()+rnd()-1.5)*1.2;P o;o.p.xyz=mix(e.p0.xyz,e.p1.xyz,u)+vec3(rnd()-.5,rnd()-.5,rnd()-.5)*e.p0.w;
  float m=pow(rnd(),1.6);o.v.xyz=e.v.xyz*mix(1.,.25+m*1.1,e.p1.w)+g*e.s.xyz;o.p.xyz+=o.v.xyz*rnd()*dt;o.p.w=0.;o.v.w=e.k.x*(.45+.9*rnd());o.a=vec4(e.k.y*(1.+(rnd()*2.-1.)*e.k.w),e.k.z,rnd(),rnd()*6.283);q[k]=o;return;}
 if(id>=uint(N))return;P o=q[id];if(o.p.w>o.v.w){o.a.x=0.;q[id]=o;return;}int ty=int(o.a.y+.5);
 float drag=ty==0?.55:ty==1?2.6:ty==2?.35:ty==3?5.:ty==4?1.9:ty==5?.3:ty==6?2.2:2.4;float gr=ty==0?-9.8:ty==1?-.25:ty==2?-9.8:ty==3?1.5:ty==4?-.12:ty==5?-9.8:ty==6?1.3:-2.6;
 float tb=ty==0?1.2:ty==1?6.5:ty==2?2.5:ty==3?12.:ty==4?4.5:ty==5?.5:ty==6?5.:9.;vec3 c=curl(o.p.xyz*(ty==1||ty==4?.55:.9)+vec3(0,0,T*.35));
 vec3 rel=wind-o.v.xyz;o.v.xyz+=(rel*drag+vec3(0,0,gr)+c*tb)*dt;o.p.xyz+=o.v.xyz*dt;
 if(o.p.z<ground){o.p.z=ground;if(ty==2||ty==5){o.v.z=abs(o.v.z)*.42;o.v.xy*=.7;}else if(ty==0){o.p.w+=o.v.w*.5;o.v.z=abs(o.v.z)*.16;o.v.xy*=.4;}else o.v.z=abs(o.v.z)*.3;}
 o.p.w+=dt;q[id]=o;}
'''
class Sim:
    def __init__(s,N,seed=1,ground=0.01):
        c=ctx();s.N=N;s.cs=c.compute_shader(CS);s.buf=c.buffer(np.tile(np.array([0,0,-99,1,0,0,0,0,0,0,0,0],'f4'),N).tobytes());s.em=c.buffer(reserve=96*256,dynamic=True);s.head=0;s.t=0.;s.seed=seed;s.acc={}
        s.set('seed',float(seed));s.set('ground',ground);s.set('N',N)
    def set(s,k,v):
        if k in s.cs:s.cs[k]=v
    def step(s,dt,ems,wind=(0,0,0)):
        """ems: dicts(p0,p1,v,spread,life,size,type,rate,var,jit,szvar)"""
        s.buf.bind_to_storage_buffer(0);s.em.bind_to_storage_buffer(1);s.set('dt',dt);s.set('T',s.t);s.set('wind',tuple(map(float,wind)));L=[];C=[]
        for j,e in enumerate(ems):
            a=s.acc.get(j,0.)+e['rate']*dt;n=int(a);s.acc[j]=a-n
            if n<=0:continue
            n=min(n,s.N//4);sp=e.get('spread',1.);sp=(sp,)*3 if np.isscalar(sp) else sp
            r=np.zeros(24,'f4');r[0:3]=e['p0'];r[3]=e.get('jit',.05);r[4:7]=e.get('p1',e['p0']);r[7]=e.get('var',.7);r[8:11]=e['v'];r[12:15]=sp;r[16:20]=(e['life'],e['size'],e['type'],e.get('szvar',.6));r[20:22]=np.array([s.head,n],'i4').view('f4');L.append(r);C.append(n);s.head=(s.head+n)%s.N
        if L:
            s.em.write(np.array(L,'f4').tobytes());s.set('mode',0)
            for i,n in enumerate(C):s.set('ei',i);s.cs.run(-(-n//256));ctx().memory_barrier()
        s.set('mode',1);s.cs.run(-(-s.N//256));ctx().memory_barrier();s.t+=dt
    def read(s):
        a=np.frombuffer(s.buf.read(),'f4').reshape(-1,12);return a[(a[:,8]>0)&(a[:,2]>-50)&(a[:,3]<a[:,7])].copy()
if __name__=='__main__':
    import time;S=Sim(400000);t=time.time()
    for f in range(48):
        for k in range(4):S.step(1/96,[dict(p0=(0,f*.8,.05),p1=(0,f*.8+.2,.05),v=(0,-6,5),spread=1.5,life=1.2,size=.01,type=0,rate=80000),dict(p0=(0,f*.8,.1),v=(0,-4,2),spread=1,life=2,size=.3,type=1,rate=1500)])
    a=S.read();print(ctx().info['GL_RENDERER'],len(a),a[:,:3].min(0),a[:,:3].max(0),'sec',round(time.time()-t,2))

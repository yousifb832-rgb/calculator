# Volumetric clouds + atmosphere, raymarched in a GLSL compute shader, written as equirect EXR/NPY domes.
import moderngl,numpy as np,sys,time,cv2
W=int(sys.argv[1]) if len(sys.argv)>1 else 1024
seed=float(sys.argv[2]) if len(sys.argv)>2 else 0.0
out=sys.argv[3] if len(sys.argv)>3 else 'tex/sky'
STEPS=int(sys.argv[4]) if len(sys.argv)>4 else 72
H=W//2
c=moderngl.create_standalone_context(backend='egl',require=430)
NOISE='''
#version 430
layout(local_size_x=8,local_size_y=8,local_size_z=8) in;
layout(rgba16f,binding=0) uniform writeonly image3D img; uniform int N;
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec3 p,int per){p=((p%per)+per)%per;return vec3(pcg(uvec3(p)+uvec3(per*7)))/float(0xffffffffu);}
float grad(vec3 x,int per){ivec3 i=ivec3(floor(x));vec3 f=fract(x),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;
 for(int k=0;k<8;k++){ivec3 o=ivec3(k&1,(k>>1)&1,k>>2);vec3 g=h3(i+o,per)*2.-1.;vec3 w=mix(1.-u,u,vec3(o));r+=w.x*w.y*w.z*dot(g,f-vec3(o));}return r;}
float wor(vec3 x,int per){ivec3 i=ivec3(floor(x));vec3 f=fract(x);float d=9.;
 for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 o=vec3(a,b,c);vec3 q=o+h3(i+ivec3(o),per)-f;d=min(d,dot(q,q));}return 1.-sqrt(d);}
void main(){vec3 p=(vec3(gl_GlobalInvocationID)+.5)/float(N);
 float pe=0.,a=.5;int f=4;for(int k=0;k<5;k++){pe+=a*grad(p*f,f);a*=.5;f*=2;}pe=pe*.9+.5;
 float w1=wor(p*4.,4)*.625+wor(p*8.,8)*.25+wor(p*16.,16)*.125;
 float w2=wor(p*8.,8)*.625+wor(p*16.,16)*.25+wor(p*32.,32)*.125;
 float pw=clamp((pe-(w1-1.)*-1.*0.0),0.,1.);pw=mix(pe,w1,.45);
 imageStore(img,ivec3(gl_GlobalInvocationID),vec4(pw,w1,w2,pe));}
'''
SKY='''
#version 430
layout(local_size_x=16,local_size_y=16) in;
layout(rgba32f,binding=0) uniform image2D img; layout(rgba32f,binding=1) uniform image2D fl;
uniform sampler3D nz; uniform ivec2 off,res; uniform float seed; uniform vec3 sun; uniform int STEPS;
const float PI=3.14159265;
const float R=600.;            // planet radius in km (small alien world)
const float B0=1.5,B1=7.5;     // cloud base / top, km
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float rm(float x,float a,float b,float c,float d){return c+(x-a)/(b-a)*(d-c);}
float cover(vec2 p){ // storm bank everywhere except an open slot on the horizon toward the sun
  float n=textureLod(nz,vec3(p*.0085+seed*.13,.37+seed*.11),0.).w; float m=textureLod(nz,vec3(p*.028+seed*.31,.71),0.).x;
  float s=dot(normalize(p+1e-4),normalize(sun.xy)); float d=length(p);
  float slot=smoothstep(.55,.98,s)*smoothstep(10.,34.,d);
  float over=.60+.34*smoothstep(.40,.60,n)+.30*(m-.5)*2.;
  vec2 pd=normalize(vec2(-.62,.62));float gap=smoothstep(.93,.995,dot(normalize(p+1e-4),pd))*smoothstep(5.,11.,d);
  return clamp(over-slot*.42-gap*.40,0.,1.);}
float dens(vec3 p,float h,bool hi){
  float cv=cover(p.xy);
  vec3 q=p; q.xy+=h*1.6; // wind shear
  vec4 n=textureLod(nz,q*.062+vec3(seed*.17,.0,seed*.07),0.);
  float type=clamp((cv-.35)*1.8,0.,1.); // 0 stratocumulus shelf .. 1 towering
  float topH=mix(.28,1.,type); float hb=h-(n.y-.45)*.22;float prof=smoothstep(0.,.07,hb)*smoothstep(topH,topH*.45,h);
  float b=n.x*prof; float d=clamp(rm(b,1.-cv*.92,1.,0.,1.),0.,1.);
  if(d>0.&&hi){vec4 e=textureLod(nz,q*.31+vec3(0.,seed*.2,0.),0.);vec4 e2=textureLod(nz,q*.95,0.);
    float er=mix(e.z*.7+e2.z*.3,1.-(e.z*.7+e2.z*.3),clamp(h*6.,0.,1.));d=clamp(rm(d,er*.38,1.,0.,1.),0.,1.);}
  return d;}
float hg(float c,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*c,1.5));}
float alt(vec3 p){return length(p+vec3(0,0,R))-R;}
vec2 shell(vec3 ro,vec3 rd,float r){vec3 o=ro+vec3(0,0,R);float b=dot(o,rd),c=dot(o,o)-r*r,d=b*b-c;if(d<0.)return vec2(-1.);d=sqrt(d);return vec2(-b-d,-b+d);}
vec3 atmo(vec3 rd){ // stylised single-scatter look: ember horizon, teal mid, deep indigo zenith
  float z=max(rd.z,0.);float c=max(dot(rd,sun),0.);
  float hz=exp(-z*7.);float az=pow(max(dot(normalize(rd.xy),normalize(sun.xy)),0.),2.);
  vec3 zen=vec3(.022,.045,.10),mid=vec3(.10,.22,.31),warm=vec3(1.55,.62,.20),pink=vec3(.62,.27,.24);
  vec3 col=mix(zen,mid,exp(-z*2.6)); col=mix(col,mix(pink*.42,warm,az),hz*mix(.55,1.,az));
  col+=vec3(1.6,.75,.28)*pow(c,9.)*.55*exp(-z*3.); col+=vec3(3.,1.7,.8)*pow(c,120.)*1.4; col+=vec3(6.,3.6,1.8)*pow(c,1400.)*3.;
  return col;}
vec3 hazeC(vec3 rd,float z){float az=pow(max(dot(normalize(rd.xy),normalize(sun.xy)),0.),3.);vec3 a=mix(vec3(.13,.17,.22),vec3(1.05,.46,.17),az);return mix(a,vec3(.06,.10,.15),clamp(z*2.2,0.,1.));}
vec3 planet(vec3 rd,vec3 bg){ // ringed giant
  vec3 P=normalize(vec3(-.62,.62,.30)); vec3 u=normalize(cross(P,vec3(0,0,1))),v=cross(u,P);
  vec2 q=vec2(dot(rd,u),dot(rd,v)); if(dot(rd,P)<0.)return bg; float rad=.155;float r=length(q)/rad; vec3 col=bg;
  vec2 rq=mat2(cos(.42),sin(.42),-sin(.42),cos(.42))*q; float rr=length(vec2(rq.x,rq.y*4.3))/rad;
  float ring=smoothstep(1.35,1.42,rr)*smoothstep(2.35,2.28,rr)*(.55+.45*sin(rr*38.)*sin(rr*17.+1.))*(1.-.8*smoothstep(.02,.0,abs(rr-1.95)-.03));
  vec3 rc=vec3(.55,.42,.34)*.55; bool front=rq.y<0.;
  if(!front)col=mix(col,rc,ring*.6);
  if(r<1.){vec3 n=vec3(q/rad,sqrt(1.-r*r)); vec3 sl=normalize(vec3(dot(sun,u),dot(sun,v),.35));
    float l=clamp(dot(n,sl)*1.15+.1,0.,1.); float band=textureLod(nz,vec3(rq.y*2.2,rq.x*.25,.3),0.).x; band=.5+.5*sin(rq.y*70.+band*9.);
    vec3 pc=mix(vec3(.50,.27,.20),vec3(.72,.55,.42),band)*l*.95; float a=smoothstep(1.,.975,r); col=mix(bg*.85,pc+bg*.55,a);}
  if(front)col=mix(col,rc,ring*.7);
  return mix(bg,col,smoothstep(.0,.16,rd.z));}
void main(){ivec2 px=ivec2(gl_GlobalInvocationID.xy)+off;if(px.x>=res.x||px.y>=res.y)return;
  float ph=(float(px.x)+.5)/float(res.x)*2.*PI-PI, th=(.5-(float(px.y)+.5)/float(res.y))*PI;
  vec3 rd=vec3(cos(th)*sin(ph),cos(th)*cos(ph),sin(th)); if(rd.z<-.03){imageStore(img,px,vec4(hazeC(rd,0.),1));imageStore(fl,px,vec4(0));return;}
  rd.z=max(rd.z,.0005);rd=normalize(rd);
  vec3 bg=atmo(rd); // faint stars near zenith
  vec2 sg=floor(vec2(ph,th)*420.);float st=step(.9975,hash(sg))*smoothstep(.25,.7,rd.z);bg+=st*vec3(.5,.6,.8)*hash(sg+3.);
  bg=planet(rd,bg);
  vec3 ro=vec3(0,0,.02);float t0=shell(ro,rd,R+B0).y,t1=shell(ro,rd,R+B1).y;t1=min(t1,t0+60.);
  float jit=hash(vec2(px)+seed);float T=1.;vec3 L=vec3(0);float F=0.,Fb=0.;float td=0.,tw=0.;
  float mu=dot(rd,sun);float dt=(t1-t0)/float(STEPS);float t=t0+dt*jit;
  vec3 sunC=vec3(9.5,3.9,1.45)*3.4, amb0=vec3(.034,.060,.088), amb1=vec3(.12,.18,.24);
  for(int i=0;i<STEPS&&T>.012;i++,t+=dt){
    vec3 p=ro+rd*t;float h=(alt(p)-B0)/(B1-B0);if(h<0.||h>1.)continue;
    float d=dens(p,h,true);if(d<=.001)continue;
    float od=0.;float s=.15;vec3 lp=p;for(int k=0;k<8;k++){lp+=sun*s;float lh=(alt(lp)-B0)/(B1-B0);if(lh>=0.&&lh<=1.)od+=dens(lp,lh,k<3)*s;s*=1.95;}
    float sig=4.2;vec3 sc=vec3(0);float a=1.,b=1.,g=1.; // Wrenninge multi-scatter octaves
    for(int k=0;k<4;k++){float phs=mix(hg(mu,-.22*g),hg(mu,.72*g),.62);sc+=b*phs*exp(-sig*od*a);a*=.42;b*=.34;g*=.5;}
    vec3 S=sunC*sc*(1.-.55*exp(-d*5.)) + mix(amb0,amb1,h)*(.55+.45*h) + vec3(.16,.050,.018)*exp(-h*5.)*pow(max(dot(normalize(rd.xy),normalize(sun.xy)),0.),2.)*.8;
    float e=exp(-d*sig*dt);float w=T*(1.-e);L+=w*S;td+=w*t;tw+=w;
    // lightning flash response: two charge centres deep in the storm
    vec3 c1=vec3(-8.,17.,3.6),c2=vec3(12.,15.,3.4);float r1=length(p-c1),r2=length(p-c2);
    F+=w*(exp(-r1*.42)/(1.+r1*r1*.05));Fb+=w*(exp(-r2*.42)/(1.+r2*r2*.05));
    T*=e;}
  float dist=tw>0.?td/tw:t1; float az=pow(max(dot(normalize(rd.xy),normalize(sun.xy)),0.),2.);
  float haze=1.-exp(-dist*.010); vec3 hz=hazeC(rd,rd.z);
  vec3 cl=mix(L,hz*(1.-T),haze*.75); vec3 col=cl+bg*T;
  col=mix(col,hazeC(rd,0.)+vec3(1.6,.7,.25)*pow(max(dot(rd,sun),0.),60.),exp(-rd.z*30.)*.8);
  imageStore(img,px,vec4(col,T));imageStore(fl,px,vec4(F*(1.-haze*.6),Fb*(1.-haze*.6),0,1));}
'''
t=time.time()
N=128;ns=c.compute_shader(NOISE);tx=c.texture3d((N,N,N),4,dtype='f2');tx.repeat_x=tx.repeat_y=tx.repeat_z=True;tx.filter=(moderngl.LINEAR,moderngl.LINEAR)
tx.bind_to_image(0,read=False,write=True);ns['N']=N;ns.run(N//8,N//8,N//8);c.finish();print('noise',time.time()-t,flush=True)
sk=c.compute_shader(SKY);a=c.texture((W,H),4,dtype='f4');f=c.texture((W,H),4,dtype='f4')
a.bind_to_image(0,read=True,write=True);f.bind_to_image(1,read=True,write=True);tx.use(3);sk['nz']=3
el=np.radians(4.2);sun=np.array([0.0,np.cos(el),np.sin(el)])
sk['res']=(W,H);sk['seed']=seed;sk['sun']=tuple(sun);sk['STEPS']=STEPS
for y in range(0,H//2+32,64):
    sk['off']=(0,y);sk.run(W//16,4,1);c.finish()
print('sky',time.time()-t,flush=True)
A=np.frombuffer(a.read(),'f4').reshape(H,W,4).copy();F=np.frombuffer(f.read(),'f4').reshape(H,W,4).copy()
hor=H//2+20
A[hor:]=A[hor-1:hor];F[hor:]=0
np.save(out+'.npy',A.astype('f2'));
import os;os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
cv2.imwrite(out+'.hdr',A[:,:,2::-1].astype('f4'));cv2.imwrite(out+'_flash.hdr',np.dstack([F[:,:,1],F[:,:,1],F[:,:,0]]).astype('f4'))
def tm(x):x=np.maximum(x,0)*1.1;return (np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)**(1/2.2)*255).astype('u1')
P=tm(A[:H//2+8,:,:3]);Q=tm(A[:H//2+8,:,:3]*.35+F[:H//2+8,:,:1]*np.array([22,28,40.])+F[:H//2+8,:,1:2]*np.array([22,28,40.]))
cv2.imwrite('th/sky.png',np.vstack([P,Q])[:,:,::-1])

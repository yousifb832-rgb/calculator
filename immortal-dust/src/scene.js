// The painted world and everything made of chi, in raw WebGL2.
// Bodies are point clouds sampled from sculpted models; each point knows where it
// belongs, so a body can breathe, fill with light, blow apart and gather again.
const TAU = Math.PI * 2;

const HASH = `
uint uh(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
vec4 rnd(int i){uint a=uh(uint(i)+1u),b=uh(a),c=uh(b),d=uh(c);return vec4(a,b,c,d)/4294967295.;}`;

const FS_DOT = `#version 300 es
precision mediump float;in vec4 v;in float vo;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float a=(1.-d);a*=a*v.a;o=vec4(v.rgb*a,a*vo);}`;

const VS_BODY = `#version 300 es
precision highp float;
layout(location=0) in uint a_p;layout(location=1) in vec2 a_n;
uniform vec2 u_res,u_c,u_tgt;uniform vec3 u_c0,u_c1,u_c2,u_core;
uniform float u_s,u_yaw,u_pitch,u_t,u_px,u_dis,u_comp,u_absorb,u_fill,u_alpha,u_op,u_br,u_hit,u_heat,u_roll;
out vec4 v;out float vo;${HASH}
void main(){
 vec3 p=vec3(float(a_p&2047u)/2047.,float((a_p>>11)&2047u)/2047.,float(a_p>>22)/1023.)*2.-1.;
 vec2 e=a_n*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));
 if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);
 n=normalize(n);
 vec4 r=rnd(gl_VertexID);vec3 q=p;
 float chest=exp(-pow((p.y+.02)*2.6,2.))*u_br;
 p+=n*(.028*chest+.006*sin(u_t*1.6+r.x*40.))+vec3(0.,.012*u_br*smoothstep(-.6,.6,p.y),0.);
 float c=smoothstep(r.z*.5,r.z*.5+.5,u_comp);
 p=mix(p,u_core+(p-u_core)*.05,c);
 float d=smoothstep(r.y*.55,r.y*.55+.45,u_dis);
 vec3 w=vec3(sin(q.y*5.+u_t+r.x*6.),cos(q.x*4.-u_t*.7+r.y*6.),sin(q.z*6.+r.z*6.));
 p+=d*(n*.55+(r.xyz-.5)*1.7+w*.28+vec3(0.,.35*r.w,0.))*(.35+d);
 p+=n*u_hit*.09*r.w;
 float cr=cos(u_roll),sr=sin(u_roll);p.xy=vec2(cr*p.x-sr*p.y,sr*p.x+cr*p.y);
 float cy=cos(u_yaw),sy=sin(u_yaw),cp=cos(u_pitch),sp=sin(u_pitch);
 p=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z);n=vec3(cy*n.x+sy*n.z,n.y,-sy*n.x+cy*n.z);
 p=vec3(p.x,cp*p.y-sp*p.z,sp*p.y+cp*p.z);n=vec3(n.x,cp*n.y-sp*n.z,sp*n.y+cp*n.z);
 float per=1./(1.-p.z*.2);
 vec2 s=u_c+p.xy*u_s*per;
 float k=smoothstep(r.x*.5,r.x*.5+.5,u_absorb);
 vec2 to=u_tgt-s;s+=to*k*k+vec2(-to.y,to.x)*sin(k*3.1416)*(r.w-.5)*.7;
 float diff=max(dot(n,normalize(vec3(.35,.75,.6))),0.),rim=pow(1.-max(n.z,0.),2.6),face=smoothstep(-.3,.25,n.z);
 face=mix(face,1.,max(d,k));
 float fy=mix(-1.12,1.12,u_fill)+.025*sin(q.x*9.+u_t*2.),lit=smoothstep(.05,-.05,q.y-fy),edge=exp(-abs(q.y-fy)*16.)*step(.004,u_fill)*step(u_fill,.996);
 vec3 col=mix(u_c0,u_c1,.18+.82*diff)*(.42+.75*lit)+u_c2*(rim*.5+edge*.9+u_heat*(.25+.5*diff));
 col+=vec3(1.,.35,.25)*u_hit*.6;
 col=mix(col,u_c2,max(c*.8,k*.7));
 float a=u_alpha*mix(.1,1.,face)*(1.-.55*d)*(1.-smoothstep(.75,1.,k));
 a*=mix(1.,.25,c)*(.72+.5*r.z+edge*.5);
 v=vec4(col,a);vo=u_op;
 gl_Position=vec4(s/u_res*2.-1.,0.,1.);
 gl_PointSize=max(1.,u_px*(.75+.8*r.w)*per*(1.+edge*.7+d*.6));
}`;

// Chi drawn out of the world into the dantian. No state: a point is a function of time.
const VS_CHI = `#version 300 es
precision highp float;
uniform vec2 u_res,u_c;uniform float u_s,u_t,u_ph,u_px,u_a,u_n,u_reach,u_op;uniform vec3 u_c1,u_c2;
out vec4 v;out float vo;${HASH}
void main(){
 vec4 r=rnd(gl_VertexID+500000),q=rnd(gl_VertexID+900000);
 vec3 p;float a,sz;
 if(r.w<.2){
  float f=fract(u_t*.018*(.5+r.x)+r.y);
  p=vec3((q.x-.5)*5.6+.25*sin(u_t*.3+r.z*20.),f*4.4-2.2,(q.y-.5)*1.6);
  a=sin(f*3.1416)*.5*(.5+.5*sin(u_t*1.3+r.x*50.));sz=1.1+q.z*1.5;
 }else{
  float f=fract(u_ph*(.55+.9*r.x)+r.y),arm=floor(r.z*4.)/4.*${TAU};
  float rad=mix(u_reach*(.62+.65*q.w),.03,pow(f,1.25));
  float ang=arm+(q.x-.5)*1.05*(1.-f*.7)+f*4.6-u_t*.06;
  p=vec3(cos(ang)*rad,(q.y-.5)*.9*(1.-f)*(1.-f)+.16*rad*sin(ang*2.+u_t*.8+arm)-.5*f,sin(ang)*rad);
  p.y+=p.z*.24;
  a=smoothstep(0.,.18,f)*smoothstep(1.,.9,f)*(.35+.65*f);sz=.7+1.5*q.z*(1.-f*.5);
 }
 float per=1./(1.-p.z*.16);
 vec2 s=u_c+p.xy*u_s*per;
 v=vec4(mix(u_c1,u_c2,r.w<.2?.6:q.z*.7),a*u_a);vo=u_op;
 gl_Position=vec4(s/u_res*2.-1.,0.,1.);gl_PointSize=max(1.,u_px*sz*per);
}`;

const VS_SPARK = `#version 300 es
precision highp float;
layout(location=0) in vec4 a0;layout(location=1) in vec4 a1;layout(location=2) in vec4 a2;
uniform vec2 u_res;uniform float u_t;out vec4 v;out float vo;
void main(){
 float g=(u_t-a0.z)/a0.w;
 if(g<0.||g>1.||a0.w<=0.){gl_Position=vec4(9.);gl_PointSize=1.;v=vec4(0.);vo=0.;return;}
 float k=(1.-exp(-3.2*g))/.96;
 vec2 p=a0.xy+a1.xy*k+vec2(sin(g*7.+a1.w*9.)*6.,-a2.w*g*g);
 v=vec4(a2.rgb,(1.-g)*(1.-g)*1.2);vo=.15;
 gl_Position=vec4(p/u_res*2.-1.,0.,1.);gl_PointSize=a1.z*(1.-g*.6);
}`;

const VS_BOLT = `#version 300 es
precision highp float;layout(location=0) in vec4 a;uniform vec2 u_res;out vec2 q;
void main(){q=a.zw;gl_Position=vec4(a.xy/u_res*2.-1.,0.,1.);}`;
const FS_BOLT = `#version 300 es
precision mediump float;in vec2 q;out vec4 o;uniform vec3 u_c1;
void main(){float d=abs(q.x),core=smoothstep(.16,.04,d),glow=pow(1.-d,3.);o=vec4((vec3(1.)*core+u_c1*glow*.75)*q.y,0.);}`;

// The landscape: blue-and-green mountains with gold outlines, climbing as the realms do.
const VS_FULL = `#version 300 es
out vec2 uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS_SKY = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;
uniform vec2 u_res,u_c;uniform float u_s,u_t,u_alt,u_storm,u_flash,u_star,u_halo;
uniform vec3 u_st,u_sl,u_top,u_foot,u_mist,u_line,u_sun,u_sunp;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.;a*=.5;}return s;}
float ridge(float x,float s){
 float a=n1(x*1.15+s),b=n1(x*2.9+s*3.1),c=n1(x*7.5+s*7.7),d=n1(x*21.+s);
 float pk=pow(a,1.7);
 return pk*.66+(1.-abs(b*2.-1.))*.27*(.25+pk)+c*.075*(.35+pk)+d*.016;}
void main(){
 float ar=u_res.x/u_res.y,x=(uv.x-.5)*ar,y=uv.y,px=1./u_res.y;
 vec3 col=mix(u_sl,u_st,smoothstep(.22,1.02,y+.06*(fbm(vec2(x*1.4,y*3.))-.5)));
 vec2 sp=vec2(u_sunp.x*min(ar,1.5)*.62,u_sunp.y);float sd=length(vec2(x,y)-sp);
 col+=u_sun*.32*exp(-sd*4.2);
 col=mix(col,u_sun,smoothstep(u_sunp.z+px*1.5,u_sunp.z,sd)*.93);
 if(u_star>.01){vec2 g=vec2(x,y)*46.,gi=floor(g);float hh=h2(gi);vec2 of=vec2(h2(gi+3.),h2(gi+7.))*.7+.15;
  float st=smoothstep(.09,.0,length(fract(g)-of))*step(.86,hh)*(.6+.4*sin(u_t*1.5+hh*90.));
  col+=vec3(.95,.97,1.)*st*u_star*smoothstep(.25,.6,y);
  float mw=fbm(vec2(x*1.6+y*1.8,y*2.2-x*.7)*1.6+4.);col+=u_sl*.8*u_star*smoothstep(.5,.85,mw)*smoothstep(.2,.8,y);}
 for(int i=0;i<4;i++){float fi=float(i);vec2 cp=vec2(x*.9+u_t*(.004+.003*fi)+fi*5.3,y*(5.5-fi)+fi*2.);
  float cl=fbm(cp),band=exp(-pow((y-(.86-.13*fi))*7.5,2.));
  float m=smoothstep(.5,.66,cl)*band;
  col=mix(col,mix(u_mist,u_sun,.25),m*.38);
  col=mix(col,u_line,smoothstep(.012,.0,abs(cl-.52))*band*.28);}
 for(int i=0;i<6;i++){
  float f=float(i)/5.,sc=mix(2.5,.85,f),fi=float(i);
  float base=mix(.44,-.06,f)-u_alt*mix(.012,.062,f),amp=mix(.25,.5,f)*(1.-.35*exp(-pow(x*1.7,2.))*f);
  float hg=base+amp*ridge(x*sc+fi*13.7+u_alt*.21*(.4+f),fi*5.31),d=hg-y;
  if(d>-px*2.){
   float t=clamp(d/(amp*.7),0.,1.),w=n2(vec2(x*sc*5.,y*8.)+fi*3.);
   float fold=n2(vec2(x*sc*17.+w*4.,d*8.-w*2.)),slope=n1(x*sc*7.5+fi*13.7*3.);
   vec3 c=mix(u_top,u_foot,smoothstep(.08,.72,t+(w-.5)*.55));
   c*=.7+.5*fold;c+=(slope-.5)*.09*u_line;
   float ct=abs(fract(d*8.5/amp*.32+w*1.9)-.5);
   c=mix(c,u_line,smoothstep(.055,.0,ct)*.2*(1.-t));
   c=mix(c,u_line,exp(-max(d,0.)*u_res.y*.42)*.9);
   c=mix(c,mix(u_sl,u_mist,.35),(1.-f)*.6);
   col=mix(col,c,smoothstep(-px,px,d));
  }
  float fog=fbm(vec2(x*1.5+u_t*(.01+.012*f)+fi*4.7,y*4.5-u_t*.006));
  float m=smoothstep(base+amp*.34,base-.06,y)*(.35+.95*fog);
  col=mix(col,u_mist,clamp(m,0.,1.)*mix(.5,.78,f));
 }
 vec2 hq=(gl_FragCoord.xy-u_c)/u_s;float hd=length(hq*vec2(.78,.72)-vec2(0.,-.06));
 col=mix(col,u_st*.5,u_halo*exp(-hd*hd*1.05));
 if(u_storm>.01){float cl=fbm(vec2(x*1.7-u_t*.05,y*2.6+u_t*.02)+fbm(vec2(x*2.,y*3.-u_t*.04)));
  col=mix(col,col*.3+vec3(.015,.02,.035),u_storm*.72);
  col=mix(col,mix(vec3(.05,.06,.09),vec3(.24,.27,.34),cl),u_storm*smoothstep(.5,1.,y+cl*.25)*.9);
  col+=vec3(.75,.85,1.)*u_flash*(.18+.6*cl*smoothstep(.45,1.,y));}
 else col+=u_sun*u_flash*.35;
 col*=1.-.32*pow(length((uv-.5)*vec2(1.05,1.15)),2.4);
 col*=.975+.05*h2(floor(gl_FragCoord.xy*.5))+.02*sin(gl_FragCoord.y*1.9);
 o=vec4(col,1.);}`;
const FS_BLIT = `#version 300 es
precision mediump float;in vec2 uv;out vec4 o;uniform sampler2D u_tex;uniform vec2 u_shake;void main(){o=texture(u_tex,uv*.985+.0075+u_shake);}`;

export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

export function createScene(canvas, bytes, index) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (vs, fs) => {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, set = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
    return { use(vals) { gl.useProgram(p); this.set(vals); }, set(vals) {
      for (const k in vals) { const l = u['u_' + k]; if (!l) continue; const x = vals[k];
        if (l[1] === gl.FLOAT) gl.uniform1f(l[0], x); else if (l[1] === gl.FLOAT_VEC2) gl.uniform2fv(l[0], x); else if (l[1] === gl.FLOAT_VEC3) gl.uniform3fv(l[0], x); else gl.uniform1i(l[0], x); } } };
  };

  // --- point clouds: the packed file, then a few shapes made here ---
  const made = {}, pk = [], nk = [];
  const total = bytes.length / 6, src = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const push = (x, y, z, nx, ny, nz) => {
    const q = (v, m) => Math.round(Math.min(1, Math.max(0, v * .5 + .5)) * m);
    pk.push((q(x, 2047) | q(y, 2047) << 11 | q(z, 1023) << 22) >>> 0);
    const s = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) || 1; nx /= s; ny /= s; nz /= s;
    if (nz < 0) { const a = nx, b = ny; nx = (1 - Math.abs(b)) * (a >= 0 ? 1 : -1); ny = (1 - Math.abs(a)) * (b >= 0 ? 1 : -1); }
    nk.push(q(nx, 255), q(ny, 255));
  };
  const make = (name, fn) => { const a = total + pk.length; fn(); made[name] = [a, total + pk.length - a]; };
  let seed = 9; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  make('core', () => { for (let i = 0; i < 1500; i++) { const y = 1 - 2 * (i + .5) / 1500, r = Math.sqrt(1 - y * y), a = i * 2.399963, k = .92 + .08 * Math.sin(a * 3 + y * 9); push(Math.cos(a) * r * k, y * k, Math.sin(a) * r * k, Math.cos(a) * r, y, Math.sin(a) * r); } });
  // The gathering array: rings, and the eight trigrams between them.
  const TRI = [7, 3, 5, 1, 0, 4, 2, 6];
  make('array', () => {
    for (const [r, n] of [[.98, 900], [.94, 700], [.62, 520], [.34, 360]]) for (let i = 0; i < n; i++) { const a = i / n * TAU; push(Math.cos(a) * r, (R() - .5) * .006, Math.sin(a) * r, 0, 1, 0); }
    TRI.forEach((t, k) => { const a = k / 8 * TAU, ca = Math.cos(a), sa = Math.sin(a);
      for (let b = 0; b < 3; b++) for (let i = 0; i < 90; i++) { const u = (R() - .5) * .34, v = .7 + b * .075 + (R() - .5) * .028; if (!(t >> b & 1) && Math.abs(u) < .04) continue; push(ca * v - sa * u, 0, sa * v + ca * u, 0, 1, 0); } });
    for (let i = 0; i < 700; i++) { const f = R(), a = f * TAU, r = .34 * Math.abs(Math.cos(a * 4)) ** .5 * R() ** .2; push(Math.cos(a) * r, 0, Math.sin(a) * r, 0, 1, 0); }
  });
  // The wheel of the Dao: stands behind the head.
  make('wheel', () => {
    for (const [r, n] of [[.99, 900], [.9, 700], [.52, 420]]) for (let i = 0; i < n; i++) { const a = i / n * TAU; push(Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, 1); }
    for (let k = 0; k < 24; k++) for (let i = 0; i < 70; i++) { const u = R(), a = (k + (k % 2 ? .0 : .0) + (R() - .5) * .5 * (1 - u)) / 24 * TAU, r = .54 + u * (k % 2 ? .34 : .2); push(Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, 1); }
  });
  make('sword', () => {
    for (let i = 0; i < 520; i++) { const y = R(), w = .055 * (y > .82 ? (1 - y) / .18 : 1), x = (R() - .5) * 2; push(x * w, -.35 + y * 1.35, (1 - Math.abs(x)) * .02 * (R() < .5 ? 1 : -1), x, 0, 1 - Math.abs(x)); }
    for (let i = 0; i < 120; i++) push((R() - .5) * .36, -.37 + (R() - .5) * .04, 0, 0, 0, 1);
    for (let i = 0; i < 130; i++) push((R() - .5) * .05, -.4 - R() * .4, 0, 0, 0, 1);
  });

  const P = new Uint32Array(total + pk.length), N = new Uint8Array((total + pk.length) * 2);
  for (let i = 0; i < total; i++) { P[i] = src.getUint32(i * 6, true); N[i * 2] = bytes[i * 6 + 4]; N[i * 2 + 1] = bytes[i * 6 + 5]; }
  P.set(pk, total); N.set(nk, total * 2);
  for (const [k, a, n] of index) made[k] = [a, n];

  const buf = (data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
  const vaoBody = gl.createVertexArray(); gl.bindVertexArray(vaoBody);
  buf(P); gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 1, gl.UNSIGNED_INT, 0, 0);
  buf(N); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, true, 0, 0);
  const vaoNone = gl.createVertexArray();
  const SPARKS = 4096, sp = new Float32Array(SPARKS * 12); let spi = 0, spLo = 1e9, spHi = -1;
  const vaoSpark = gl.createVertexArray(); gl.bindVertexArray(vaoSpark); const bSpark = buf(sp, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); }
  const vaoBolt = gl.createVertexArray(); gl.bindVertexArray(vaoBolt); const bBolt = buf(new Float32Array(4), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const pBody = prog(VS_BODY, FS_DOT), pChi = prog(VS_CHI, FS_DOT), pSpark = prog(VS_SPARK, FS_DOT), pBolt = prog(VS_BOLT, FS_BOLT), pSky = prog(VS_FULL, FS_SKY), pBlit = prog(VS_FULL, FS_BLIT);
  const tex = gl.createTexture(), fbo = gl.createFramebuffer(); let fw = 0, fh = 0, frame = 0;
  const bolts = [];
  const api = {
    gl, lost: false, quality: 1, W: 1, H: 1, dpr: 1,
    size(w, h, dpr) {
      dpr = Math.min(dpr, 2); this.dpr = dpr; this.W = Math.max(1, Math.round(w * dpr)); this.H = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== this.W || canvas.height !== this.H) { canvas.width = this.W; canvas.height = this.H; }
      const k = Math.min(1, 1.15 / dpr) * (this.quality < .6 ? .6 : this.quality < .9 ? .8 : 1);
      const a = Math.max(2, Math.round(this.W * k)), b = Math.max(2, Math.round(this.H * k));
      if (a !== fw || b !== fh) {
        fw = a; fh = b; frame = 0; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (const [x, y] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, x, y);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    },
    // Positions in CSS pixels from the top left, like everything outside this file.
    spark(x, y, n, o = {}) {
      const d = this.dpr, c = o.color || [1, 1, 1], t = this.now;
      n = Math.round(n * (this.quality < .6 ? .5 : 1));
      for (let i = 0; i < n; i++) {
        const a = o.dir != null ? o.dir + (Math.random() - .5) * (o.spread ?? 1) : Math.random() * TAU, v = (o.speed ?? 120) * (.25 + Math.random() * .95) * d, j = spi * 12;
        const w = Math.random() * (o.white ?? .4);
        sp.set([(x + (Math.random() - .5) * (o.r ?? 4)) * d, this.H - (y + (Math.random() - .5) * (o.r ?? 4)) * d, t + Math.random() * (o.delay ?? 0), (o.life ?? .9) * (.5 + Math.random() * .7),
          Math.cos(a) * v, -Math.sin(a) * v, (o.size ?? 5) * (.4 + Math.random() * .9) * d, Math.random(),
          c[0] + (1 - c[0]) * w, c[1] + (1 - c[1]) * w, c[2] + (1 - c[2]) * w, (o.fall ?? 0) * d], j);
        spLo = Math.min(spLo, spi); spHi = Math.max(spHi, spi); spi = (spi + 1) % SPARKS;
      }
    },
    bolt(x0, y0, x1, y1, o = {}) {
      const segs = [], d = this.dpr, H = this.H;
      const walk = (ax, ay, bx, by, w, depth) => {
        let pts = [[ax, ay], [bx, by]], off = Math.hypot(bx - ax, by - ay) * .16;
        for (let k = 0; k < 6; k++) { const q = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [px, py] = pts[i - 1], [cx, cy] = pts[i], m = (Math.random() - .5) * off, L = Math.hypot(cx - px, cy - py) || 1; q.push([(px + cx) / 2 - (cy - py) / L * m, (py + cy) / 2 + (cx - px) / L * m], pts[i]); } pts = q; off *= .52; }
        segs.push([pts, w]);
        if (depth < 2) for (let k = 0; k < (depth ? 2 : 4); k++) { const i = 6 + Math.floor(Math.random() * (pts.length - 14)), [px, py] = pts[i], l = Math.hypot(bx - ax, by - ay) * (.12 + Math.random() * .2), a = Math.atan2(by - ay, bx - ax) + (Math.random() - .5) * 1.7; walk(px, py, px + Math.cos(a) * l, py + Math.sin(a) * l, w * .45, depth + 1); }
      };
      walk(x0, y0, x1, y1, (o.w ?? 15) * d / 2, 0);
      const out = [];
      for (const [pts, w] of segs) for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1].map(v => v * d), [bx, by] = pts[i].map(v => v * d), L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * w, ny = (bx - ax) / L * w;
        const A = [ax + nx, H - ay - ny, 1], B = [ax - nx, H - ay + ny, -1], C = [bx + nx, H - by - ny, 1], D = [bx - nx, H - by + ny, -1];
        out.push(A, B, C, B, D, C);
      }
      bolts.push({ v: out, born: this.now, life: o.life ?? .42, c: o.color || [.7, .85, 1] });
    },
    now: 0,
    draw(V) {
      if (gl.isContextLost()) return;
      const { W, H, dpr } = this, res = [W, H], t = V.t; this.now = t;
      const pt = b => [b.x * dpr, H - b.y * dpr], pal = V.pal;
      gl.disable(gl.BLEND);
      if (frame++ % (this.quality < .9 ? 3 : 2) === 0 || V.flash > .02) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh); gl.bindVertexArray(vaoNone);
        const h = pt(V.hero), k = fw / W;
        pSky.use({ res: [fw, fh], c: [h[0] * k, h[1] * k], s: V.hero.s * dpr * k, t, alt: V.alt, storm: V.storm, flash: V.flash, star: V.stars, halo: V.halo,
          st: pal[0], sl: pal[1], top: pal[2], foot: pal[3], mist: pal[4], line: pal[5], sun: pal[6], sunp: V.sun });
        gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.viewport(0, 0, W, H); gl.bindVertexArray(vaoNone); gl.bindTexture(gl.TEXTURE_2D, tex);
      pBlit.use({ tex: 0, shake: [V.shake[0] / W * dpr, V.shake[1] / H * dpr] }); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.bindVertexArray(vaoBody); pBody.use({ res, t });
      for (const b of V.bodies) {
        if (!b || b.alpha <= .004) continue;
        const m = made[b.cloud], n = Math.round(m[1] * (b.part ?? 1) * (this.quality < .6 ? .6 : 1));
        pBody.set({ c: [(b.x + V.shake[0]) * dpr, H - (b.y + V.shake[1]) * dpr], s: b.s * dpr, yaw: b.yaw || 0, pitch: b.pitch || 0, roll: b.roll || 0,
          px: b.px * dpr * (this.quality < .6 ? 1.25 : 1), dis: b.dis || 0, comp: b.comp || 0, absorb: b.absorb || 0, fill: b.fill ?? 1, alpha: b.alpha, op: b.op ?? .5, br: b.breath || 0, hit: b.hit || 0, heat: b.heat || 0,
          tgt: b.tgt ? pt(b.tgt) : [0, 0], c0: b.c0, c1: b.c1, c2: b.c2, core: b.core || [0, -.5, .1] });
        gl.drawArrays(gl.POINTS, m[0], n);
      }
      gl.bindVertexArray(vaoNone);
      const nChi = Math.round(V.chiN * (this.quality < .6 ? .4 : this.quality < .9 ? .7 : 1));
      pChi.use({ res, c: pt(V.hero), s: V.hero.s * dpr, t, ph: V.phase, px: V.chiPx * dpr, a: V.chiA, reach: V.reach, op: V.chiOp, c1: pal[7], c2: pal[8] });
      gl.drawArrays(gl.POINTS, 0, nChi);

      if (spHi >= 0) { gl.bindBuffer(gl.ARRAY_BUFFER, bSpark); gl.bufferSubData(gl.ARRAY_BUFFER, spLo * 48, sp, spLo * 12, (spHi - spLo + 1) * 12); spLo = 1e9; spHi = -1; }
      gl.bindVertexArray(vaoSpark); pSpark.use({ res, t }); gl.drawArrays(gl.POINTS, 0, SPARKS);

      for (let i = bolts.length; i--;) if (t - bolts[i].born > bolts[i].life) bolts.splice(i, 1);
      if (bolts.length) {
        gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(vaoBolt); gl.bindBuffer(gl.ARRAY_BUFFER, bBolt); pBolt.use({ res });
        for (const b of bolts) {
          const g = (t - b.born) / b.life, k = (1 - g) * (V.calm ? .6 : .75 + .25 * Math.sin(t * 90)), a = new Float32Array(b.v.length * 4);
          b.v.forEach((p, i) => { a[i * 4] = p[0]; a[i * 4 + 1] = p[1]; a[i * 4 + 2] = p[2]; a[i * 4 + 3] = k; });
          gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); pBolt.set({ c1: b.c }); gl.drawArrays(gl.TRIANGLES, 0, b.v.length);
        }
      }
      gl.bindVertexArray(null);
    },
  };
  return api;
}

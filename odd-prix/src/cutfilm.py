"""Assemble graded frames + broadcast graphics + credits + sound -> odd-prix.mp4"""
import numpy as np,cv2,subprocess,sys,os
from PIL import Image,ImageDraw,ImageFont
SHOTS=[('s01',103),('s02',62),('s03',41),('s04',41),('s05',52),('s06',51),('s07',72),('s08',93),('s09',51),('s10',82),('s11',93),('s12',62),('s13',41),('s14',112),('s16',124),('s17',148)]
W,H=1920,804;ss=2;R='/home/user/wgp/';ft=lambda n,s:ImageFont.truetype(R+'fonts/'+n,s*ss)
AN,BB='anton-400.ttf','bebas-neue-400.ttf'
ease=lambda x:1-(1-min(1,max(0,x)))**4
def layer(draw):
    im=Image.new('RGBA',(W*ss,H*ss),(0,0,0,0));draw(ImageDraw.Draw(im));a=np.asarray(im.resize((W,H),Image.LANCZOS),'f4')/255;return a[...,2::-1],a[...,3:]
def lower(num,name,sub,right=False):
    """number block + name + dry fact, bottom corner, safe margins"""
    def d(g):
        x=96*ss if not right else (W-96)*ss;y=640*ss;f1,f2,f3=ft(AN,64),ft(AN,40),ft(BB,36);wn=g.textlength(num,font=f1) if num else 0;w2=max(g.textlength(name,font=f2),g.textlength(sub,font=f3));pad=20*ss;bw=wn+2*pad if num else 0
        if right:x=x-(bw+(pad if num else 0)+w2)
        if num:g.rectangle((x,y,x+bw,y+92*ss),fill=(255,196,64,255));g.text((x+pad,y+46*ss),num,font=f1,fill=(20,14,8,255),anchor='lm')
        x2=x+bw+(pad if num else 0)
        for o,a in ((3,110),(6,60)):g.text((x2+o,y+20*ss+o),name,font=f2,fill=(0,0,0,a),anchor='lm')
        g.text((x2,y+20*ss),name,font=f2,fill=(255,255,255,255),anchor='lm');g.text((x2+2,y+68*ss+3),sub,font=f3,fill=(0,0,0,130),anchor='lm');g.text((x2,y+68*ss),sub,font=f3,fill=(255,240,212,255),anchor='lm')
    c,m=layer(d);sh=np.clip(cv2.GaussianBlur(m[...,0],(0,0),16)*1.5+cv2.GaussianBlur(m[...,0],(0,0),4)*.7,0,.62)[...,None];a=m+sh*(1-m);return c*m/np.maximum(a,1e-4),a   # soft shadow keeps it readable on bright ground
LT={'s02':(('2','TOILET','6 LITRES PER FLUSH'),10,58,True),'s03':(('88','GRAND PIANO','6 LEGS. NO BRAKES.'),6,38,False),'s04':(('51','FLYING SAUCER','HAS A LICENCE'),6,38,False),'s05':(('?','GNOME','ON A ROBOT VACUUM'),12,49,False),'s17':(('1','GNOME','TOP SPEED 3.7 KM/H'),74,148,False)}
_L={}
def overlay(x,s,f):
    if s in LT:
        a,f0,f1,right=LT[s]
        if s not in _L:_L[s]=lower(*a,right=right)
        k=ease((f-f0)/9)*(1-ease((f-f1+5)/6) if s!='s17' else 1)
        if k>.002:
            c,m=_L[s];dx=int(round((1-k)*(46 if right else -46)));c=np.roll(c,dx,1);m=np.roll(m,dx,1)*k;x=x*(1-m)+c*m
    return x
CREDITS=[('THE ODD PRIX',AN,58,(255,255,255),0),('No toilets were harmed. The duck would like a word with its lawyer.',BB,27,(255,210,130),66),
 ('3D models from Sketchfab, CC BY 4.0, modified',BB,24,(255,196,64),142),
 ('Toilet by HippoStance   /   Rubber duck by Ikki_3d   /   Grand piano by Chenchanchong   /   High Fidelity Garden Gnome by caitlyn',BB,24,(225,225,225),176),
 ('Roomba Low Poly by Matvey Elkin   /   Shopping Trolley by MehraN   /   Jet Engine by nekiv   /   Classic Grey Alien by Mat Rex',BB,24,(225,225,225),208),
 ('All terrain wheel by SDC PERFORMANCE   /   Simple Toilet Paper 2.0 by Blender3D   /   Textures by Poly Haven (CC0)',BB,24,(225,225,225),240),
 ('Commentary, music and sound effects made with ElevenLabs   /   Rendered in Blender Cycles',BB,24,(225,225,225),284)]
def credits():
    def d(g):
        for t,f,s,c,y in CREDITS:g.text((W*ss//2,(238+y)*ss),t,font=ft(f,s),fill=(*c,255),anchor='mm')
    return layer(d)
def frames(src='g'):
    k=0
    for s,n in SHOTS:
        for f in range(1,n+1):
            x=cv2.imread(f'{R}out/{s}/{src}/{f:04d}.png')
            if x is None:raise SystemExit(f'missing {s} {f}')
            if x.shape[1]!=W:x=cv2.resize(x,(W,H),interpolation=cv2.INTER_CUBIC)
            x=overlay(x.astype('f4')/255,s,f);k+=1
            if k<=14:x=x*ease((k-1)/20)          # up from black
            last=x;yield x
    b=cv2.GaussianBlur(cv2.resize(last,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),9);b=cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC);c,m=credits();N=110
    for i in range(N):
        q=ease(i/12);z=last*(1-q)+b*.16*q;a=m*np.clip((i-4)/10,0,1);x=z*(1-a)+c*a;x=x*np.clip((N-1-i)/10,0,1);yield x
if __name__=='__main__':
    out=sys.argv[1];src=sys.argv[2] if len(sys.argv)>2 else 'g'
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','24','-i','-','-i',R+'audio/master.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset',os.environ.get('PRE','slow'),'-crf',os.environ.get('CRF','16'),'-tune','film','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','320k','-movflags','+faststart',out],stdin=subprocess.PIPE)
    n=0
    for x in frames(src):p.stdin.write((np.clip(x,0,1)*255+.5).astype('u1').tobytes());n+=1
    p.stdin.close();print('frames',n,n/24,'s','ffmpeg',p.wait())

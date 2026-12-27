from PIL import Image,ImageDraw,ImageFont
import numpy as np
def num(t,f,col=(15,15,18),plate=(240,238,230),ring=(190,20,15),shape='circle',wear=.16):
    S=512;im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im)
    if shape=='circle':
        d.ellipse((14,14,S-14,S-14),fill=(*ring,255));d.ellipse((38,38,S-38,S-38),fill=(*plate,255))
    ft=ImageFont.truetype('fonts/anton-400.ttf',330 if len(t)==1 else 270);b=d.textbbox((0,0),t,font=ft);d.text(((S-b[2]-b[0])/2,(S-b[3]-b[1])/2),t,font=ft,fill=(*col,255))
    a=np.array(im).astype(float);rng=np.random.default_rng(len(t)*7+ord(t[0]))
    n=np.zeros((S,S))
    for k in (8,16,32,64,128):n+=np.array(Image.fromarray((rng.random((k,k))*255).astype('u1')).resize((S,S),Image.BICUBIC)).astype(float)/255/ (k**.35)
    n=(n-n.min())/np.ptp(n);thr=np.quantile(n,wear*.5);a[...,3]*=np.clip((n-thr)*14,0,1)
    a[...,:3]*=(.86+.14*n[...,None]);Image.fromarray(a.clip(0,255).astype('u1')).save(f)
num('2','tex/d2.png');num('22','tex/d22.png',ring=(20,60,190));num('88','tex/d88.png',ring=(200,150,40),plate=(12,12,14),col=(238,232,220))

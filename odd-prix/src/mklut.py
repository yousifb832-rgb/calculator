from common import *
reset();n=65;LO,HI=-10.,7.;s=bpy.context.scene;g=2.**(LO+(HI-LO)*np.arange(n)/(n-1));a=np.ones((n*n,n,4),'f4')
R_,G,B=np.meshgrid(g,g,g,indexing='ij');a[...,0]=R_.reshape(n*n,n);a[...,1]=G.reshape(n*n,n);a[...,2]=B.reshape(n*n,n)
im=bpy.data.images.new('l',n,n*n,float_buffer=True,alpha=False);im.colorspace_settings.name='Linear Rec.709';im.pixels.foreach_set(a.ravel());im.update()
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.render.image_settings.file_format='PNG';s.render.image_settings.color_depth='16';s.render.image_settings.color_mode='RGB';im.save_render(ROOT+'tex/agx.png',scene=s)
import cv2
p=cv2.imread(ROOT+'tex/agx.png',-1)[...,::-1].astype('f4')/65535.;p=p[::-1].reshape(n,n,n,3);np.save(ROOT+'tex/agx65.npy',p);i=int((np.log2(.18)-LO)/(HI-LO)*(n-1)+.5);print('mid grey ->',p[i,i,i],'white',p[-1,-1,-1],'black',p[0,0,0],'red',p[45,20,20])

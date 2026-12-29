import numpy as np
from PIL import Image, ImageFilter, ImageDraw
o=lambda n: Image.open(n).convert('RGB')
W,H=o('p_eyes.png').size; s=W/400
def crop(src,out,x,y,w): o(src).crop((int(x*s),int(y*s),int((x+w)*s),int((y+w*1360/768)*s))).resize((1080,1912),3).filter(ImageFilter.UnsharpMask(2,60,2)).save(out)
crop('p_eyes.png','q_eye.png',8,0,252); crop('p_tusk2.png','q_tusk.png',0,0,318)
im=o('p_axe2.png').resize((1080,1912),3); a=np.asarray(im).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
H,W=r.shape; y,x=np.mgrid[0:H,0:W]
m=Image.fromarray(((b-r>14)*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)); P=Image.new('L',(W,H)); ImageDraw.Draw(P).polygon([(u*2.7,v*2.7) for u,v in [(207,78),(172,150),(154,241),(235,214),(250,250),(312,297),(352,225),(375,150),(368,102),(285,98)]],fill=255); m=np.asarray(m.filter(ImageFilter.GaussianBlur(1.5)))/255.*(1-np.asarray(P.filter(ImageFilter.GaussianBlur(3)))/255.)
bg=np.stack([8+10*np.exp(-((x-250)**2+(y-900)**2)/5e5),24+18*np.exp(-((x-250)**2+(y-900)**2)/5e5),62+30*np.exp(-((x-250)**2+(y-900)**2)/5e5)],-1)
Image.fromarray((a*(1-m[...,None])+bg*m[...,None]).clip(0,255).astype('uint8')).save('q_axe.png')
o('p_modak2.png').resize((1080,1912),3).save('q_modak.png')
S=Image.new('RGB',(1600,708)); [S.paste(o(f'q_{n}.png').resize((400,708)),(i*400,0)) for i,n in enumerate(['eye','tusk','axe','modak'])]; S.save('sheet3.jpg',quality=88)

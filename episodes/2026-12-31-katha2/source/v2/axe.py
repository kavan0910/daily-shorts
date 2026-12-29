import numpy as np
from PIL import Image, ImageFilter, ImageDraw
a=np.asarray(Image.open('p_axe2.png').convert('RGB').resize((1080,1912),3)).astype(float); H,W=a.shape[:2]; r,b=a[...,0],a[...,2]
P=Image.new('L',(W,H)); k=1080/500; ImageDraw.Draw(P).polygon([(u*k,v*k) for u,v in [(258,92),(345,118),(460,122),(478,180),(462,280),(390,374),(345,345),(352,400),(395,520),(380,618),(406,668),(418,752),(432,745),(470,655),(500,650),(500,890),(232,890),(196,742),(150,745),(105,722),(118,670),(166,562),(130,505),(178,420),(250,345),(284,322),(272,296),(200,318),(186,270),(210,160)]],fill=255)
G=Image.new('L',(W,H)); ImageDraw.Draw(G).polygon([(u*k,v*k) for u,v in [(282,312),(328,326),(182,686),(134,672)]],fill=255); bgm=((np.asarray(P)<128)|((b-r>12)&(r<75)))&(np.asarray(G)<128); m=Image.fromarray((bgm*255).astype('uint8')).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.6)); m=np.asarray(m)/255.
y,x=np.mgrid[0:H,0:W]; g=np.exp(-((x-420)**2+(y-900)**2)/6e5)[...,None]; bg=np.array([7,18,48])+g*np.array([22,30,48.])
for u,v,s in [(150,300,34),(90,820,46),(250,560,22),(960,980,30),(900,200,20),(130,1500,40),(1010,1240,24)]: bg=bg+np.exp(-((x-u)**2+(y-v)**2)/(2*s*s))[...,None]*np.array([235,160,60])*.75
Image.fromarray((a*(1-m[...,None])+bg*m[...,None]).clip(0,255).astype('uint8')).save('q_axe.png')

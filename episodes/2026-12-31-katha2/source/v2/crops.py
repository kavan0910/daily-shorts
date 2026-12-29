from PIL import Image
im=Image.open('/Users/kavanbrahmbhatt/code/daily-shorts/cast/ganesha.png').convert('RGB'); d='/Users/kavanbrahmbhatt/.claude/jobs/bfc93866/tmp/art/g2/'
for n,b in dict(eyes=(230,250,540,799),axe=(12,400,172,683),tusk=(255,420,455,774)).items(): im.crop(b).resize((768,1360),3).save(d+'c_'+n+'.png')
im.resize((384,680),3).save(d+'m.jpg')

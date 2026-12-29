import subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
d = Path(__file__).parent; p = lambda n: (d / f's{n}.path').read_text().strip()
S = [(p(8), 0, 1.2, 1), (p(1), 0, 2.4, 1), (p(2), 0, 2.4, 1), (p(3), .7, 1.9, 1), (str(d / 'axe.mp4'), .5, 1.7, 1), (p(5), 0, 1.2, 1), (p(6), 0, .6, 2), (p(7), 0, 1.3, 2.4 / 1.3), (p(8), 0, 4, 4.2 / 4)]
def text(name, s, size, y, font='/System/Library/Fonts/Supplemental/Georgia Bold.ttf'):
    im = Image.new('RGBA', (1080, 1920)); g = ImageDraw.Draw(im); f = ImageFont.truetype(font, size); w = g.textlength(s, font=f); assert w < 960, s
    g.text(((1080 - w) / 2, y), s, font=f, fill='#FFE9B8', stroke_width=5, stroke_fill='#2A1206'); im.save(d / name)
text('t1.png', 'Like & subscribe for Bappa', 58, 1430); text('t2.png', 'Ganpati Bappa Morya', 84, 210)
i, f = [], []
for k, (c, a, b, slow) in enumerate(S):
    i += ['-i', c]; smooth = 'minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,' if slow > 1.1 else ''
    f.append(f'[{k}:v]trim={a}:{b},setpts=(PTS-STARTPTS)*{slow:.4f},{smooth}scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,unsharp=5:5:0.5,fps=30,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=1,trim=duration={(b - a) * slow:.4f},setpts=PTS-STARTPTS[v{k}]')
n = len(S); f.append(''.join(f'[v{k}]' for k in range(n)) + f'concat=n={n}:v=1[c]')
f.append(f"[c][{n}:v]overlay=enable='between(t,8.5,10.7)'[o1];[{n + 1}:v]format=rgba,fade=t=in:st=14.4:d=0.4:alpha=1[t2];[o1][t2]overlay=enable='between(t,14.4,17)'[v]")
subprocess.run(['ffmpeg', '-v', 'error', '-y', *i, '-loop', '1', '-t', '18', '-i', str(d / 't1.png'), '-loop', '1', '-t', '18', '-i', str(d / 't2.png'), '-filter_complex', ';'.join(f), '-map', '[v]', '-t', '17.4', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', str(d / 'picture.mp4')], check=True)

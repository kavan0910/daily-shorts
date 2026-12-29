"""Two edits of the same story, each cut to its own song. (clip, from, used seconds, screen seconds)"""
import subprocess, sys, os
from pathlib import Path
d = Path(__file__).parent; P2 = lambda n: d / f'{n}.path2'
c = lambda n: (P2(n) if P2(n).exists() else d / f'{n}.path').read_text().strip() if n != 'glow' or P2(n).exists() else str(d / 'L_glow.mp4'); L = lambda n: str(d / f'L_{n}.mp4'); G = str(d.parent / 'gv')
dim = Path(G, 's1.path').read_text().strip(); songs = str(d.parents[1] / 'songs') + '/'
V = {'morya': dict(song='morya_raja.mp3', at=61.9, shots=[(c('lamp'), 0, 2.9, 2.9), (c('face'), 0, 2.2, 2.6), (dim, .1, 1.0, 2.5), (L('sleep'), 0, 2.2, 2.2), (c('face'), 1.0, 1.65, 2.4), (c('out'), 0, 2.4, 2.4), (c('eye'), 0, 2.1, 2.1), (L('axe'), 0, 1.0, 1.0), (L('tusk'), 0, 1.0, 1.0), (c('glow'), 0, 2.5, 2.5), (L('modak'), 0, 1.0, 1.0), (L('palm'), 0, 1.9, 1.9), (c('glow'), .3, 2.3, 2.7), (c('ride'), 0, 2.0, 4.1)], words=[('cta', 8, 10.2), ('w1', 15.2, 17.1), ('w2', 19.1, 21.5)]),
     'shloka': dict(song='festive.mp3', at=3.9, shots=[(c('lamp'), 0, 2.9, 2.9), (c('face'), 0, 2.6, 2.7), (c('out'), 0, 2.4, 1.5), (c('eye'), 0, 2.1, 1.6), (c('glow'), 0, 2.65, 4.3), (L('axe'), 0, 2.1, 2.1), (L('tusk'), 0, 1.9, 1.9), (L('modak'), 0, 1.9, 1.9), (L('palm'), 0, 2.9, 2.9), (c('ride'), 0, 2.0, 3.9)], words=[('s1', .3, 5.4), ('s2', 7.2, 12.0), ('s3', 13.1, 18.6), ('s4', 21.9, 25.2), ('cta', 18.9, 21)])}
def near(p, a, k, v): return 'crop=iw/1.35:ih/1.35:iw*.13:ih*.08,scale=1080:1920:flags=lanczos,' if p == c('face') and a == 1.0 else ''   # a closer view, so the lamp may sit differently
def flash(p, k, v): return ',fade=t=in:st=0:d=0.35:color=white' if p == c('glow') and k == min(i for i, s in enumerate(v['shots']) if s[0] == p) else ''
def make(n):
    v = V[n]; i, f, total = [], [], sum(s[3] for s in v['shots'])
    for k, (p, a, use, on) in enumerate(v['shots']):
        i += ['-i', p]; r = on / use; mv = f'minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,' if r > 1.15 else ''
        f.append(f'[{k}:v]trim={a}:{a + use},setpts=(PTS-STARTPTS)*{r:.4f},{mv}scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,cas=0.45,{'eq=gamma=1.42:contrast=1.1:brightness=-0.02:saturation=1.15,' if p == c('lamp') else ''}{near(p, a, k, v)}fps=30,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=1,trim=duration={on},setpts=PTS-STARTPTS{flash(p, k, v)}[v{k}]')
    N = len(v['shots']); f.append(''.join(f'[v{k}]' for k in range(N)) + f'concat=n={N}:v=1[o0]')
    for k, (w, a, b) in enumerate(v['words']):
        i += ['-loop', '1', '-framerate', '30', '-t', f'{total:.2f}', '-i', str(d / f'{w}.png')]
        f.append(f'[{N + k}:v]format=rgba,fade=t=in:st={a}:d=0.18:alpha=1,fade=t=out:st={b - .2}:d=0.2:alpha=1[t{k}];[o{k}][t{k}]overlay=shortest=0[o{k + 1}]')
    i += ['-ss', str(v['at']), '-t', f'{total:.2f}', '-i', songs + v['song']]; A = N + len(v['words'])
    f.append(f"[{A}:a]aresample=48000,loudnorm=I=-14:TP=-1.5:LRA=14,aresample=48000,afade=t=in:d=0.08,afade=t=out:st={total - .45:.2f}:d=0.45[a]")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *i, '-filter_complex', ';'.join(f), '-map', f"[o{len(v['words'])}]", '-map', '[a]', '-t', f'{total:.2f}', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', str(d / f'{n}.mp4')], check=True); print(n, round(total, 2))
if __name__ == '__main__': make(sys.argv[1])

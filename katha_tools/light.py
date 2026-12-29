"""A sharp painting comes alive with light only: it wakes from the dark on the beat, a gleam crosses the metal, sparks rise, slow push in. Nothing can be invented."""
import subprocess, sys
import numpy as np
from PIL import Image
def go(src, out, T, focus, wake=.18, start=.12, zoom=(1.04, 1.13), pulse=None, rays=0, F=30):
    im = Image.open(src).convert('RGB').resize((1080, 1920), 3); a = np.asarray(im, 'f4') / 255; H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype('f4')
    lum = a.mean(2); hot = np.clip((lum - .5) * 2.6, 0, 1); warm = np.array([1, .84, .5], 'f4'); rg = np.random.default_rng(5); fx, fy = focus
    sp = np.stack([rg.uniform(0, W, 46), rg.uniform(0, H, 46), rg.uniform(120, 380, 46), rg.uniform(2, 5.5, 46), rg.uniform(0, 6, 46)], 1); near = np.exp(-(((x - fx) / 620) ** 2 + ((y - fy) / 760) ** 2)); n = round(T * F)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1080x1920', '-r', str(F), '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for i in range(n):
        t = i / F; u = i / max(1, n - 1)
        if pulse: L = start + .16 * sum(np.exp(-((t - b) / .13) ** 2) for b in pulse); fl = 0
        else: L = start + (1 - start) * min(1, t / wake); fl = 1.1 * np.exp(-max(0, t - wake) * 5) * (t >= wake * .6)
        band = np.exp(-(((x + .5 * y) - (200 + 1900 * u)) / 95) ** 2) * hot * (0 if pulse else .8)
        f = a * (L * (.82 + .34 * near) * (1 + .025 * np.sin(i * .9)))[..., None] + (band + fl * near * (.12 + .5 * hot))[..., None] * warm
        if rays: f += (rays * u * np.exp(-np.hypot(x - fx, y - fy) / 620) * (.55 + .45 * np.sin(np.arctan2(y - fy, x - fx) * 14 + t * 1.3) * np.sin(np.arctan2(y - fy, x - fx) * 9 - t)))[..., None] * warm
        if not pulse:
            for sx, sy, v, r, ph in sp:
                cx, cy = sx + 26 * np.sin(t * 2 + ph), (sy - v * t) % H; x0, x1, y0, y1 = int(max(0, cx - 24)), int(min(W, cx + 24)), int(max(0, cy - 24)), int(min(H, cy + 24))
                if x1 > x0 and y1 > y0: f[y0:y1, x0:x1] += (np.exp(-((x[y0:y1, x0:x1] - cx) ** 2 + (y[y0:y1, x0:x1] - cy) ** 2) / (2 * r * r)) * min(1, t / wake) * (.7 + .3 * np.sin(9 * t + ph)))[..., None] * warm
        e = 1 - (1 - u) ** 2; z = zoom[0] + (zoom[1] - zoom[0]) * e; w, h = W / z, H / z; ox = min(max(fx - w / 2, 0), W - w) * .6 + (W - w) * .2; oy = min(max(fy - h / 2, 0), H - h) * .6 + (H - h) * .2
        p.stdin.write(Image.fromarray((f.clip(0, 1) * 255).astype('uint8')).resize((1080, 1920), 3, box=(ox, oy, ox + w, oy + h)).tobytes())
    p.stdin.close(); assert p.wait() == 0
J = dict(axe=('q_axe.png', 'L_axe.mp4', 2.2, (700, 480)), tusk=('q_tusk.png', 'L_tusk.mp4', 2.2, (560, 850)), modak=('q_modak2.png', 'L_modak.mp4', 2.2, (560, 980)), palm=('p_palm2.png', 'L_palm.mp4', 2.9, (530, 860)), glow=('p_glow2.png', 'L_glow.mp4', 4.3, (540, 900)), sleep=('q_eye.png', 'L_sleep.mp4', 2.4, (400, 1300)))
n = sys.argv[1]; go(*J[n], **(dict(pulse=[.3, .62, 1.3, 1.62], start=.42) if n == 'sleep' else dict(rays=.55, wake=.5) if n == 'palm' else {}))

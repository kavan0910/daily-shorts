"""The axe: his own painting, a slow push in, light gliding along the blade. Nothing is invented."""
import subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image
d = Path(__file__).parent; src = sys.argv[1]; T, F = 2.0, 30
im = Image.open(src).convert('RGB').resize((1080, 1912), 3).crop((0, 0, 1080, 1912)); a = np.asarray(im).astype(float) / 255; H, W = a.shape[:2]
y, x = np.mgrid[0:H, 0:W]; lum = a.mean(2); metal = np.clip((lum - .42) * 3, 0, 1) * np.clip((735 - y) / 60, 0, 1) * (x > 380)      # only the blade takes the light
warm = np.array([1, .86, .55]); n = int(T * F)
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1080x1920', '-r', str(F), '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', str(T), '-c:v', 'libx264', '-crf', '15', '-pix_fmt', 'yuv420p', '-c:a', 'aac', str(d / 'axe.mp4')], stdin=subprocess.PIPE)
for i in range(n):
    t = i / (n - 1); e = t * t * (3 - 2 * t); c = 380 + 760 * e
    band = np.exp(-(((x + .45 * y) - c - 200) / 85) ** 2) * metal
    flick = 1 + .03 * np.sin(i * .9) + .02 * np.sin(i * 2.3)
    f = a * (.80 + .22 * e) * flick + band[..., None] * warm * .75
    z = 1.05 + .07 * e; w, h = W / z, W / z * 16 / 9; ox, oy = (W - w) / 2, (H - h) * .42
    p.stdin.write(Image.fromarray((np.clip(f, 0, 1) * 255).astype('uint8')).resize((1080, 1920), 3, box=(ox, max(0, oy), ox + w, max(0, oy) + h)).tobytes())
p.stdin.close(); p.wait()

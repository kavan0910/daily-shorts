"""Our own Ganpati track: drone, bells and flute, a rising dhol, near silence for Mushak, then everything at 13.2 s. 100 bpm."""
import numpy as np, wave
from pathlib import Path
SR, L = 48000, 17.4; n = int(SR * L); out = np.zeros(n); wet = np.zeros(n); r = np.random.default_rng(3); B = .6; D = 146.83   # Sa = D
def put(buf, at, s, g):
    i = int(at * SR)
    if 0 <= i < n: s = s[:n - i]; buf[i:i + len(s)] += g * s
T = lambda d: np.arange(int(SR * d)) / SR
def bell(f, d=4): t = T(d); return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-k * t) for m, a, k in [(1, 1, 1.1), (2.01, .6, 1.8), (2.76, .45, 2.6), (4.1, .3, 4), (5.4, .18, 6)]) * np.clip(t / .002, 0, 1)
def pluck(f, d=2.6): t = T(d); return sum(np.sin(2 * np.pi * f * k * t + .3 * k) / k ** .9 * np.exp(-(.7 + .12 * k) * t) * (1 + .5 * np.sin(2 * np.pi * (.4 + .13 * k) * t)) for k in range(1, 16)) * np.clip(t / .01, 0, 1)
def dha(d=.7): t = T(d); return np.tanh(1.8 * np.sin(2 * np.pi * (58 * t + 5.5 * (1 - np.exp(-14 * t)))) * np.exp(-5.5 * t)) + .35 * r.normal(size=len(t)) * np.exp(-70 * t)
def tin(d=.22): t = T(d); return (np.sin(2 * np.pi * 410 * t) + .6 * np.sin(2 * np.pi * 655 * t)) * np.exp(-26 * t) + .5 * np.diff(r.normal(size=len(t) + 1)) * np.exp(-55 * t)
def jhanj(d=.5): t = T(d); return np.diff(r.normal(size=len(t) + 2), 2) * np.exp(-9 * t) * .25
def flute(f, d): t = T(d); e = np.clip(t / .12, 0, 1) * np.clip((d - t) / .18, 0, 1); p = 2 * np.pi * np.cumsum(f * (1 + .006 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / .4, 0, 1))) / SR; return e * (np.sin(p) + .28 * np.sin(2 * p) + .1 * np.sin(3 * p) + .03 * r.normal(size=len(t)))
def reed(f, d): t = T(d); e = np.clip(t / .05, 0, 1) * np.clip((d - t) / .08, 0, 1); p = 2 * np.pi * np.cumsum(f * (1 + .008 * np.sin(2 * np.pi * 5.6 * t))) / SR; return e * np.tanh(1.5 * sum(np.sin(k * p) / k ** .8 for k in range(1, 9)))
def conch(d): t = T(d); e = np.clip(t / .5, 0, 1) * np.clip((d - t) / .4, 0, 1); p = 2 * np.pi * np.cumsum(D * 2 * (1 - .05 * np.exp(-4 * t))) / SR; return e * sum(np.sin(k * p) / k ** 1.3 for k in range(1, 8))
H = {s: D * 2 ** (v / 12) for s, v in dict(S=0, R=2, G=4, P=7, N=11, S2=12, R2=14, G2=16, P2=19).items()}   # Hamsadhwani
for i in range(29): put(wet, i * B, pluck([H['P'] / 2, D, D, D / 2][i % 4]), .10 if not 10.8 <= i * B < 13.2 else .05)
def groove(a, b, g, full):
    for i in range(int(round((b - a) / (B / 2)))):
        t = a + i * B / 2
        if i % 8 in (0, 3, 4): put(out, t, dha(), g)
        if full or i % 2: put(out, t, tin(), g * .45); put(out, t + B / 4, tin(), g * .25)
        if full and i % 2 == 0: put(wet, t, jhanj(), g * .5)
def hit(t, g): put(out, t, dha(1.1), g); put(out, t + .012, dha(.9), g * .7); put(wet, t, bell(587), g * .35); put(wet, t, bell(880), g * .2); put(wet, t, jhanj(1.6), g * .7)
hit(0, .8); [put(wet, .08, reed(f, 1.0), .07) for f in (H['S2'], H['P'])]
put(wet, 1.3, conch(2.2), .11); put(wet, 3.6, bell(587), .22)
for t, s, d in [(3.7, 'P', .55), (4.2, 'N', .55), (4.75, 'S2', 1.2)]: put(wet, t, flute(H[s] * 2, d), .13)
groove(6, 9.6, .42, False); groove(9.6, 10.5, .55, True)
for t in (6, 7.2, 8.4, 9.6): put(out, t, dha(.9), .5); put(wet, t, bell(1175, 2), .13)
for t, s, d in [(6, 'S2', .55), (6.6, 'R2', .55), (7.2, 'G2', 1.1), (8.4, 'P2', .55), (9, 'G2', .55), (9.6, 'R2', .5), (10.2, 'S2', .5)]: put(wet, t, flute(H[s], d), .15)
put(wet, 10.8, bell(1760, 3), .10); put(wet, 12.0, bell(1760, 1.6), .07)
for i in range(6): put(out, 12.9 + i * .05, tin(), .08 + .04 * i)
hit(13.2, 1.15); groove(13.2, 17.4, .62, True)
for t, s, d in [(13.2, 'S2', .58), (13.8, 'G2', .58), (14.4, 'P2', 1.15), (15.6, 'G2', .3), (15.9, 'R2', .3), (16.2, 'S2', 1.1)]:
    for k, g in ((1, .10), (.5, .07), (1.498, .035)): put(wet, t, reed(H[s] * k, d), g)
ir = r.normal(size=(int(1.8 * SR), 2)) * np.exp(-3.2 * T(1.8))[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); N = 2 ** int(np.ceil(np.log2(n + len(ir))))
rev = np.stack([np.fft.irfft(np.fft.rfft(wet + .25 * out, N) * np.fft.rfft(ir[:, c], N))[:n] for c in (0, 1)], 1)
gate = np.interp(np.arange(n) / SR, [0, 10.8, 11.1, 13.1, 13.2], [1, 1, .4, .4, 1]); x = np.tanh((out + wet)[:, None] * .9 + rev * .3 * gate[:, None]); x[-960:] *= np.linspace(1, 0, 960)[:, None]
w = wave.open(str(Path(__file__).parent / 'own.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x / abs(x).max() * .92 * 32767).astype('<i2').tobytes()); w.close()
e = [round(float(np.sqrt((x[int(t * SR):int((t + .6) * SR)] ** 2).mean())) * 100) for t in np.arange(0, L, .6)]; print(e)
assert max(e) in e[22:24] and max(e[19:21]) < .3 * max(e), 'the drop must be quiet, then loudest'

// Katha Unheard: camera moves over old paintings. katha.py puts the data in. No outer names may clash with stage.html.
(() => {
  const D = __DATA__;
  window.HOOK = D.hook;
  const pics = [];
  const load = window.loadEpisode;
  // Playwright waits for this promise, so every picture is decoded before the first frame
  window.loadEpisode = async ep => {
    load(ep);
    await Promise.all(D.imgs.map(async (src, i) => { const im = new Image(); im.src = src; await im.decode(); pics[i] = await createImageBitmap(im); }));
  };
  // the painting stays bright: a light vignette, and a soft shade only where the captions sit
  const shade = document.createElement('canvas'); shade.width = 1080; shade.height = 1920;
  {
    const g = shade.getContext('2d');
    const v = g.createRadialGradient(540, 900, 700, 540, 960, 1250); v.addColorStop(0, 'rgba(10,4,0,0)'); v.addColorStop(1, 'rgba(10,4,0,.22)');
    g.fillStyle = v; g.fillRect(0, 0, 1080, 1920);
    g.translate(540, 1405); g.scale(1, .26);
    const b = g.createRadialGradient(0, 0, 0, 0, 0, 620); b.addColorStop(0, 'rgba(8,3,0,.28)'); b.addColorStop(.6, 'rgba(8,3,0,.16)'); b.addColorStop(1, 'rgba(8,3,0,0)');
    g.fillStyle = b; g.fillRect(-620, -620, 1240, 1240);
  }
  window.SCENES = D.scenes.map(sc => (c, t, d, k) => {
    const s = sc.shots.find(x => t < x.t1) || sc.shots[sc.shots.length - 1];
    const p = k.clamp((t - s.t0) / (s.t1 - s.t0)), e = .4 * p + .6 * p * p * (3 - 2 * p);
    const [cx, cy, w] = [0, 1, 2].map(i => k.lerp(s.a[i], s.b[i], e)), h = w * 16 / 9;
    c.save(); c.imageSmoothingQuality = 'high'; c.translate(540, 960); c.rotate(s.tilt * (2 * e - 1)); c.scale(1.03, 1.03);  // the overscan hides the tilted corners
    c.drawImage(pics[s.img], cx - w / 2, cy - h / 2, w, h, -540, -960, 1080, 1920); c.restore();
    const T = sc.start + t;
    c.save(); c.globalCompositeOperation = 'soft-light';
    const x = -900 + ((T / 11) % 1) * 2900, l = c.createLinearGradient(x - 450, 0, x + 450, 500);
    l.addColorStop(0, 'rgba(255,190,90,0)'); l.addColorStop(.5, 'rgba(255,215,140,.3)'); l.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = l; c.fillRect(0, 0, 1080, 1920); c.restore();
    c.drawImage(shade, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i++) {
      const y = 1960 - ((k.rand(i) * 2000 + T * (28 + 40 * k.rand(i + 50))) % 2000), ex = k.rand(i + 100) * 1080 + Math.sin(T * .6 + i) * 30, r = 2 + 3 * k.rand(i + 150);
      k.glow(c, ex, y, r * 4, '#ff9a2e', .35); k.circle(c, ex, y, r * .6, 'rgba(255,214,140,.55)');
    }
    c.restore();
  });
  // a short dissolve between scenes instead of the stage's slide
  window.drawAt = (T, withCaptions = true) => {
    let i = EP.scenes.findIndex(s => T < s.start + s.dur); if (i < 0) i = EP.scenes.length - 1;
    const t = T - EP.scenes[i].start;
    if (i > 0 && t < CUT) {
      drawScene(i - 1, EP.scenes[i - 1].dur - .001); octx.drawImage(cv, 0, 0);
      drawScene(i, t); ctx.globalAlpha = 1 - t / CUT; ctx.drawImage(old, 0, 0); ctx.globalAlpha = 1;
    } else drawScene(i, t);
    hook(T);
    if (withCaptions) captions(T);
    ask(T);  // the like and subscribe buttons
  };
})();

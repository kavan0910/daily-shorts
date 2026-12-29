"""3D scenes on the stage (needs a GPU). Run: .venv/bin/python -m unittest discover tests"""
import base64, io, sys, tempfile, unittest
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import shorts

# grass, pit, water and spray: the things most likely to carry state between frames
S_PIT = """{
  build(K3, k) { window.BUILDS = (window.BUILDS || []).concat('pit');
    const w = K3.world({ light: 'day', ground: 'grass', tufts: 1500, pit: { x: 0, z: 0, w: 5, d: 4, cut: true } });
    const ex = K3.make.excavator(); ex.position.set(-4, 0, -1); ex.rotation.y = 1.35; w.put(ex);
    const sp = K3.spray({ n: 80, kind: 'water', from: [1, 0, 1], dir: [0, 4, 0] }); w.put(sp); return { world: w, ex, sp }; },
  draw(o, t, d, k, K3) { o.world.dig(.5 + t, t * .5, t); o.ex.pose(.5 + .4 * Math.sin(t * 3), .6, .5); o.sp.tick(t);
    K3.shot([3, 3.4, 13], [1.5, 2.8, 11], [0, .9, 0], [0, .5, 0], t / d, { t, shake: .03 }); K3.label('CLAY', [1.5, -.5, 2], { p: k.prog(t, .1, .4) }); } }"""
S_2D = "(c, t, d, k) => { k.bg(c, '#246'); k.circle(c, 200 + 600 * t / d, 900, 180, '#fc3'); }"


def s_box(name, color):
    return """{ build(K3) { window.BUILDS = (window.BUILDS || []).concat('%s'); const w = K3.world({ light: 'golden', ground: 'sand', tufts: 0 });
      const b = K3.box(2, 2, 2, 'paint', { color: '%s', at: [0, 1, 0] }); w.put(b); return { world: w, b }; },
      draw(o, t, d, k, K3) { o.b.rotation.y = t * 2; K3.shot([4, 3, 8], [2, 3, 7], [0, 1, 0], null, t / d); } }""" % (name, color)


MIXED = [S_PIT, S_2D, s_box("red", "#c33"), s_box("blue", "#36c")]


class ThreeD(unittest.TestCase):
    def episode(self, scenes, raw=None):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); ep = Path(t.name)
        (ep / "scenes.js").write_text(raw or "window.SCENES = [%s];" % ",\n".join(scenes))
        n = len(scenes)
        words = [{"word": "Dig", "start": .1, "end": .6}]
        shorts.write(ep / "timeline.json", {"duration": float(n), "scenes": [{"start": float(i), "dur": 1.0} for i in range(n)],
                                            "captions": [{"start": .1, "end": .9, "words": words}], "words": words, "accent": "#C6F24E"})
        return ep

    def frame(self, st, T):
        data = st.page.evaluate("T => { drawAt(T, true, BLUR); return cv.toDataURL('image/png').slice(22) }", T)
        return Image.open(io.BytesIO(base64.b64decode(data))).convert("RGB")

    def assertSame(self, a, b, what):
        diff = ImageChops.difference(a, b)
        self.assertLess(sum(ImageStat.Stat(diff).mean) / 3, .1, what)
        loud = sum(diff.convert("L").histogram()[13:])
        self.assertLess(loud, 500, f"{what}: {loud} pixels differ visibly")

    def test_fit_fills_the_picture(self):
        with shorts.Stage(self.episode([s_box("red", "#c33")])) as st:
            for box, yaw in (([[-1, 0, -.5], [1, 1, .5]], 0), ([[-.4, 0, -.2], [.4, 3, .2]], 35)):
                w, h, y = st.page.evaluate("""([b, yaw]) => { K3.fit({ on: b, fill: .8, yaw }, null, 0); K3.cam.updateMatrixWorld(); const X = [], Y = [];
                  for (let i = 0; i < 8; i++) { const v = K3.ball(.1, 'matte').position.clone().set(b[i & 1][0], b[(i >> 1) & 1][1], b[(i >> 2) & 1][2]).project(K3.cam); X.push(v.x); Y.push(v.y); }
                  const s = a => Math.max(...a) - Math.min(...a); return [s(X) / 2, s(Y) / .9, (Math.max(...Y) + Math.min(...Y)) / 2]; }""", [box, yaw])
                self.assertTrue(.68 < max(w, h) < .82, (w, h)); self.assertTrue(0 < y < .15, y)

    def test_frames_do_not_depend_on_what_was_drawn_before(self):
        ep = self.episode(MIXED)
        times = [.5, 2.1, 2.6, 3.7]  # 2.1 is inside the slide from the 2D scene to a 3D one
        cold = {}
        for T in times:
            with shorts.Stage(ep) as st:
                cold[T] = self.frame(st, T)
        with shorts.Stage(ep) as st:
            for T in times:  # forwards
                self.frame(st, max(0, T - .2))
                self.assertSame(self.frame(st, T), cold[T], f"forwards to {T}")
            self.assertEqual(st.page.evaluate("BUILDS").count("pit"), 1)
            for T in reversed(times):  # backwards, after the early scenes were freed
                self.assertSame(self.frame(st, T), cold[T], f"back to {T}")
            self.assertEqual(st.page.evaluate("BUILDS").count("pit"), 2, "scene 1 was not freed and rebuilt")

    def test_mixed_episode_passes_through_inspect(self):
        ep = self.episode(MIXED)
        with shorts.Stage(ep) as st:
            self.assertTrue(st.three)
        faults, sheets = shorts.inspect(ep, shorts.read(ep / "timeline.json"))
        self.assertEqual([f for f in faults if "hardly moves" not in f], [])
        self.assertTrue(sheets)

    def test_2d_episode_loads_nothing_extra(self):
        with shorts.Stage(self.episode([S_2D.replace("=> {", "=> { /* build the sky */")])) as st:
            self.assertFalse(st.three)
            self.assertEqual(st.page.evaluate("typeof THREE"), "undefined")

    def test_the_example_new_engineering_videos_learn_from_works(self):
        import builds
        with shorts.Stage(self.episode([S_2D], raw=builds.BENCH_EXAMPLE)) as st:
            self.assertGreater(max(ImageStat.Stat(self.frame(st, .9)).stddev), 20)

    def test_broken_3d_scene_names_the_scene(self):
        broken = {"boom in build": "{ build() { throw new Error('boom in build') }, draw() {} }",
                  "boom in draw": "{ build(K3) { return { world: K3.room() } }, draw() { throw new Error('boom in draw') } }",
                  "build must return": "{ build() { return {} }, draw() {} }"}
        for message, scene in broken.items():
            with self.subTest(message), shorts.Stage(self.episode([scene, S_2D, S_2D, s_box("ok", "#3a3")])) as st:
                with self.assertRaisesRegex(Exception, f"scene 1 at t=0.50: .*{message}"):
                    st.page.evaluate("drawAt(.5)")
                st.page.evaluate("drawAt(3.5)")  # a later good scene still draws

    def test_scenes_that_do_not_load_say_why_and_leave_nothing_running(self):
        with self.assertRaisesRegex(RuntimeError, "error loading scenes.js: .*token"):
            shorts.Stage(self.episode([S_2D], raw="window.SCENES = [ { build( ;"))
        with shorts.Stage(self.episode([S_2D])) as st:
            st.page.evaluate("drawAt(.5)")


if __name__ == "__main__":
    unittest.main()

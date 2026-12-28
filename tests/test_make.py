"""The automatic Blender maker: what may run, and how patches land."""
import sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(R), str(R / "blender")]
import make


def test_a_scene_file_can_only_make_pictures():
    ok = "from kit import *\nimport math\ndef a01(): cam((0, 0, 1), (0, 1, 1), (0, 0, 0), (0, 0, 0))\n"
    assert make.safe(ok) is None
    for bad in ("import os", "import subprocess", "from pathlib import Path", "open('x')", "eval('1')", "os.remove('x')", "bpy.app.handlers", "().__class__", "bpy.ops.wm.save_mainfile()", "def x(:"):
        assert make.safe(ok + bad), bad


def test_a_patch_replaces_only_what_it_names():
    new = make.merge("A = 1\ndef a(): return 1\n# keep\ndef b(): return 2\n", "def a(): return 9\ndef c(): return 3\nA = 5")
    d = {}; exec(new, d)
    assert (d["A"], d["a"](), d["b"](), d["c"]()) == (5, 9, 2, 3) and "# keep" in new


def test_only_shots_touched_by_a_change_are_drawn_again():
    a = "R = 1\ndef slab(): return R\ndef a01(): slab()\ndef a02(): return 2\n"
    same = lambda b: [s for s in ("a01", "a02") if make.used(a, s) == make.used(b, s)]
    assert same(a + "# note") == ["a01", "a02"] and same(a.replace("R = 1", "R = 2")) == ["a02"] and same(a.replace("return 2", "return 3")) == ["a01"] and same("import math\n" + a) == []


def test_blender_can_start_a_written_scene():
    """The real program draws one tiny picture from code as the writer returns it."""
    import subprocess, tempfile
    p = R / "blender/day_test_only.py"; out = tempfile.mkdtemp()
    p.write_text(make.runnable('"""Test."""\nfrom kit import *\ndef a01():\n    box(.5, .5, .5, plain("red", (.8, .1, .1), .5), (0, 0, 0), (0, 0, 0), .01)\n    cam((0, -3, 1), (0, -3, 1), (0, 0, 0), (0, 0, 0), 35)\n'))
    try: r = subprocess.run([make.render.BLENDER, "-b", "--factory-startup", "-P", str(p), "--", "a01", out, "10", "12", "0.5", "0.6"], capture_output=True, text=True, timeout=120)
    finally: p.unlink()
    assert list(Path(out).glob("a01_*.jpg")), (r.stdout + r.stderr)[-600:]


def test_a_note_changes_a_copy_and_keeps_the_finished_pictures():
    """Everything but the slow parts (Claude, Blender, the encoder) is real."""
    import json, tempfile
    from unittest import mock
    ep = Path(tempfile.mkdtemp()) / "2030-01-02"; was, work = ep / "new", ep / "rework-new"; (was / "frames-100-24").mkdir(parents=True); work.mkdir()
    code = '"""x"""\nfrom kit import *\ndef a01(): return 1\ndef a02(): return 2\n'; (was / "scene.txt").write_text(code)
    for f, v in (("script.json", {}), ("timeline.json", {"duration": 1}), ("voice.wav", 0), ("music.wav", 0)): (ep / f).write_text(json.dumps(v))
    (was / "shots.json").write_text(json.dumps({"scene": "day_2030_01_02", "shots": [["a01", 0], ["a02", .5]]}))
    for x in ("a01", "a02"): (was / f"frames-100-24/{x}_0001.jpg").touch()
    good, lacking = {"score": 5, "ok": False, "problems": [], "improvements": []}, {"score": 5, "ok": False, "problems": [{"shot": "NOTE", "problem": "p", "fix": "f", "serious": True}], "improvements": []}
    asked = []
    def claude(p, *a, **k): asked.append(p); return f"```python\ndef a02(): return {len(asked) + 2}\n```"
    try:
        with mock.patch.object(make, "brief", return_value=""), mock.patch.object(make.shorts, "claude", claude), mock.patch.object(make.shorts, "log"), mock.patch.object(make, "stills", return_value=[]), \
             mock.patch.object(make.render, "main") as render, mock.patch.object(make.review, "main", side_effect=[lacking, good]):
            make.main(ep, {}, {"duration": 1}, "closer please")
    finally: (R / "blender/day_2030_01_02.py").unlink(missing_ok=True)
    assert len(asked) == 2 and "closer please" in asked[0] and "return 4" in (work / "scene.txt").read_text() and (was / "scene.txt").read_text() == code
    assert [p.name for p in (work / "frames-100-24").glob("*.jpg")] == ["a01_0001.jpg"] and render.call_args[0] == (work, 100, 24)


def test_an_engineering_video_has_no_people_and_names_its_yellow_words():
    ok = "from bench import *\nKEYS = ['pin']\nSFX = [[1, .5, 'tick']]\ndef a01(): view((0, (0, -5, 1), (0, 0, 1)))\n"; c = lambda code: make.check(code, [["a01", 0]], {"duration": 3}, True)
    assert c(ok) == [] and make.lists(ok) == {"KEYS": ["pin"], "SFX": [[1, .5, "tick"]]}
    assert c(ok + "x = Person('you')\n") and c(ok.replace("KEYS", "K")) and c(ok.replace("bench", "kit"))


def test_answers_are_split_and_the_shot_list_is_checked():
    c, s = make.parts('x\n```python\ndef a01(): pass\n```\n```json\n[["a01", 0]]\n```')
    assert s == [["a01", 0]] and make.check(c, s, {"duration": 3}) == [] and make.check(c, [["a02", 0]], {"duration": 3}) and make.check(c, [["a01", 1]], {"duration": 3})


if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"): f(); print("ok", n)

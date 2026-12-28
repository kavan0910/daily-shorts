"""The parts of the Blender video maker that can be checked without Blender."""
import importlib.util, math, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent; sys.path.insert(0, str(R))


def load(n):
    s = importlib.util.spec_from_file_location("b_" + n, R / "blender" / f"{n}.py"); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


def test_shots_are_cut_on_whole_frames():
    p = load("render").plan([["a", 0], ["b", 1.01], ["c", 2.5]], 4, 24)
    assert p == [("a", 24), ("b", 36), ("c", 36)] and sum(n for _, n in p) == 96


def test_a_serious_fault_or_a_low_average_stops_a_video():
    v = load("review").verdict; bad = {"shot": "a", "problem": "", "fix": "", "serious": True}
    assert v([{"score": 8.5, "improvements": [], "problems": []}, {"score": 7.5, "improvements": [], "problems": [{**bad, "serious": False}]}], 8)["ok"]
    assert not v([{"score": 9, "improvements": [], "problems": [bad]}, {"score": 9, "improvements": [], "problems": []}], 8)["ok"]
    assert [g["points"] for g in v([{"score": 6, "problems": [], "improvements": [{"points": 1}, {"points": 3}]}, {"score": 8, "problems": [], "improvements": [{"points": 2}]}], 8)["improvements"]] == [2.25, .75]  # biggest loss first, together 10 - 7
    assert not v([{"score": 8, "improvements": [], "problems": []}, {"score": 7.8, "improvements": [], "problems": []}], 8)["ok"]


def test_the_stone_always_rests_inside_its_supports():
    s = (R / "blender" / "stone_table.py").read_text(); spots = eval(re.search(r"^SPOTS = (\[.*?\])", s, re.M)[1]); off = eval(re.search(r"^OFF = (\(.*?\))", s, re.M)[1])
    assert max(abs(off[0]), abs(off[1])) < min(abs(x) for p in spots for x in p) and all(math.hypot(x, y) + .075 < .35 for x, y in spots)      # .35: radius of the base


if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"): f(); print("ok", n)

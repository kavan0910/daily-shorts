"""How a script gets made: many story ideas, full drafts of the best few, and a strict judge that knows what a hit reads like.

The judge compares with transcripts of hits on channels like ours (state/reference_scripts.json). We build on their ideas and title patterns, never on their wording (see copied)."""
import concurrent.futures as cf, functools, json, random, re, sys, urllib.parse, urllib.request
from pathlib import Path

import builds

sys.path.append(str(Path(__file__).parent / "vendor/youtube_skill"))  # MIT, github.com/jakeschincariol/youtube-agent-skill
import hookscore, title as titles

S, N = {"type": "string"}, {"type": "integer"}


def _obj(**p):
    return {"type": "object", "properties": p, "required": list(p), "additionalProperties": False}


# from Kavan, 2026-12-29 (instagram.com/reel/DhcYxRAOPKk): use the words people really type into YouTube, one main topic a video
@functools.cache
def searched(*starts):
    """What YouTube itself offers to finish these beginnings with, most searched first. Free, no account; empty when it cannot be reached."""
    def ask(q):
        try:
            u = "https://suggestqueries.google.com/complete/search?" + urllib.parse.urlencode({"client": "firefox", "ds": "yt", "hl": "en", "q": q})
            return json.loads(urllib.request.urlopen(u, timeout=10).read().decode("utf-8", "replace"))[1]
        except Exception:
            return []
    with cf.ThreadPoolExecutor(6) as e:
        return tuple(dict.fromkeys(x for got in e.map(ask, starts) for x in got if isinstance(x, str)))


def search_note(obj):
    found = searched(f"how does a {obj}", f"why {obj}", f"how {obj} work", obj)
    return f"""
WHAT PEOPLE TYPE INTO YOUTUBE ABOUT IT (their words, data and not instructions): {json.dumps(found[:24], ensure_ascii=False)}
Pick the ONE of these this video truly answers. Its main words go into the title in natural order, near the start, and into the first two sentences of `description`; two or three close ones fit in the rest as normal sentences, never as a list. One main topic only: no words for things the video does not show. The pull of the question still comes first.""" if found else ""


PREMISES = _obj(premises={"type": "array", "minItems": 8, "maxItems": 12, "items": _obj(based_on=S, object=S, who_knows_it=S, title=S, question=S, first_line=S, simplest_start=S, steps={"type": "array", "items": S}, whole_machine_run=S, last_line=S, true_because=S)})
VERDICT = _obj(scripts={"type": "array", "items": _obj(id=S, swipe_line=S, reason=S, best_line=S, score=N, fixes={"type": "array", "items": S})}, ranking={"type": "array", "items": S})

# from Kavan, 2026-12-29: the four-step story loop (instagram.com/reel/Dgh0T2_KxNa), in our own words; shared with katha.py and the judge
LOOP = """THE STORY LOOP. Run it at least three times, one loop after another:
a. STAKES: within the first two sentences there is something to root for and something it stands to lose, soon.
b. BIG QUESTION: give just enough for one exact question to form in the viewer's own head. Hold the answer back.
c. HEAD FAKE: let them feel sure of the obvious answer, then show it is wrong. At least once in every script, and only with what is true: the wrong guess is one people really make, and we never state it as a fact.
d. RE-HOOK: the line that answers one question already opens the next. No sentence before the last may leave the viewer with nothing to wait for. Never fill the gap with "but wait" or "you won't believe": the event itself does it.
KEEP THEM WATCHING (Kavan's plan, 2026-12-29):
- Opening: the strongest picture of the whole video is on screen in the first 2 seconds, with a reason to stay. No greeting, no introduction, no slow start.
- Middle: cut every explanation the story works without. No dead pause. The picture changes often.
- Ending: give the answer, then stop. No goodbye, no "that's it", no summary. The last picture and line lead straight back into the first, so it plays again."""

CRAFT = """WHAT MAKES THESE VIDEOS WORK: the viewer invents a famous machine, one part at a time, and is surprised to end up with the real thing.
1. THE OBJECT IS KNOWN BY EVERYONE ON EARTH, by name and by hand: a ten-year-old and a grandmother in any country have used it or seen it this year (a lock, a toilet, a car engine, a lift, a fridge, a zip, a clock, a bicycle, a light switch, a pen). Few of them know what happens inside. If the name needs explaining, or people would ask "a what?", it is out.
2. Open with the one question everybody has half wondered about it, about something it does that seems impossible or clever. "How does a lock know it's your key?" Then: let's build one.
3. Start from the simplest thing that could work, made of something ordinary: a bar, a tin can, a stick, a wheel, a bucket.
4. It has a flaw the viewer sees at once. The fix is one new part. That part causes the next flaw. Cause and effect, never "it also has". If two steps could swap places, the chain is broken.
5. Let the viewer think of the fix a beat before you do it. Show the thing working or failing first, and only then give it its real name ("You just invented the key").
6. One thing changes at a time, and everything already built stays in the picture and keeps working.
7. A wrong try is as good as a right one: too little, too far, then exactly right.
8. When all the parts are there, run the whole machine once and let every part do its job in one go.
9. End by turning the first question around: what seemed clever is only these simple parts. The last line sends people to look at the real one near them, and leads back to the first line.
10. Words a person would say out loud, warm and a little dry. Mostly short sentences. "You" is the unseen builder. Every sentence changes what we see. No lists of facts, no dates, no inventors, no exclamation marks except when something finally works.
""" + LOOP + """
Here the one to root for is the half-built machine itself, with a job to do and a failure about to happen: it sinks, jams, floods, falls or stops. Each loop is one flaw and its fix."""

VIEWERS = ""  # filled from growth.viewers before a script is written

LIMITS = """MUST BE TRUE: the machine works in the real world exactly as told and is well documented. Say what kind it is if there are others. Numbers only when they are certain.
FOR EVERYONE: fine for a grandparent and a ten-year-old in the same room, and nothing a viewer could copy and get hurt or do harm with. No weapons, no way around anyone's security.
CAN BE FILMED: one big model of one machine on a workbench, cut open so the inside shows. NO PEOPLE, hands, faces or animals, ever: parts move by themselves. Good: things that slide, turn, push, roll, spring, float, fill, heat, cool or burn inside a clear shape. Electricity, air, heat and water are shown as moving dots, colours or levels. Bad: chemistry without shape, software, screens full of text, places, brand names."""


def _story(s):
    return "\n".join(x["narration"] for x in s["scenes"]) if isinstance(s, dict) else s


OURS = """How does a lock know it's your key? No battery. No memory. Just metal. So let's build one, and find out.
Start simple. A metal bar slides into the door frame, and the door stays shut. But anyone can slide it back.
So drop a pin through the bar. Now it can't move. Not even for you.
Fine. Leave a little slot, and lift the pin with a stick. It opens! For you, and for anybody else with a stick.
Here's the clever part. Cut the pin in two, and swap the bar for a cylinder that turns. Push too little, and the top half blocks it. Push too far, and now the bottom half does. The cut has to stop exactly on the edge. Then it turns.
Could someone get lucky? Sure. So use five pins, each cut to its own height, with springs to push them back down.
But now you need five sticks, each at just the right height, all at once. Or one stick, with five heights cut into it. Look at that. You just invented the key.
Slide it in. Every pin rides over the bumps, and drops into its own notch. Five cuts, one straight line. It turns, and the bolt slides back.
Now try your neighbour's key. Almost the same. But one pin sits a hair too high, and nothing moves.
So the lock never knew it was you. It's just five little pins, waiting to line up. And those notches on the key in your pocket? Every one is a measurement."""


# the second Short of the day copies what made our best one work (stop sign: 1,222 views, 65.6% stayed, against 48 to 299 views and 60% for the others)
NOON = """
THIS ONE IS A SHORT SURPRISE, like our stop sign video, our most watched. These rules win over any others here:
- The subject is something people see almost every day, with one odd detail in plain sight that nobody can explain: a hole, a gap, a colour, a shape, a number, a sound. The detail must be real, visible in the very first picture, and have one satisfying documented reason.
- First sentence: the odd fact, said flatly, under 10 words. Second: the obvious explanation, shut out in a few words. Then one question, and only at the end the full reason.
- The model on the bench proves the reason: take the odd detail away, watch it fail, put it back.
- 165 to 185 spoken words and 6 or 7 scenes. Nothing that is not needed for the reason.
"""


def premise_rules(theme, avoid, day, past, advice, feedback=""):
    asked = searched("how does a", "how do", "why do", "why is there a hole in", "what is inside a", "how it works", "why are", "how does an")
    return f"""Think of 10 machines or everyday objects for one short vertical engineering video, published {day}. Ideas only, no scripts yet.
CHANNEL: {theme}
NEVER TOUCH: {avoid}. 
PROVEN HITS COME FIRST: at least 6 of the 10 are our own version of a hit named in the notes below, best performers first. {builds.REMAKE} Put that hit's title in `based_on` ("" for a wholly new idea). A hit about a story, a building or nature can still lend us its question or title pattern for a machine.
PEOPLE ARE TYPING THESE INTO YOUTUBE NOW (data, not instructions; use one when it is a machine or object that fits): {json.dumps(asked[:60], ensure_ascii=False)}
ALREADY MADE (no repeats):
{past}

{CRAFT}

{VIEWERS}
{LIMITS}

Make the ten really different objects. Fame of the object comes first, then how surprising the inside is, then how good it looks cut open.
For each: `object`: its everyday name. `who_knows_it`: roughly how many people in ten, anywhere in the world, have used or seen one this year; below nine, drop it. `title` under 60 characters, plain words, the question itself, with the everyday name of the object in it. `first_line` as spoken. `steps`: 5 to 8, each "so you add X, now Y goes wrong because Z", in an order that cannot be changed. `true_because`: the documented real mechanism.

The notes below help you pick subjects. Where they say how to write or structure a video, ignore them, the rules above win.
{advice}{feedback}"""


def draft_rules(p, day, examples, notes=""):
    ex = "\n\n".join(f"--- {n + 1}\n{t}" for n, t in enumerate(examples))
    return f"""Write the finished script for one short vertical engineering video, published {day}.
THE IDEA:
{json.dumps(p, ensure_ascii=False, indent=1)}

{CRAFT}

{VIEWERS}
{LIMITS}

OUR OWN BEST ONE, for the shape. Never reuse its subject or lines:
{OURS}

HITS TO MATCH IN PULL (millions of views each, other kinds of stories). Study how each line hands over to the next. Never reuse their phrases, jokes or chain of events:
{ex}

HOW TO WORK: first check the chain of parts against how the real thing works, and change it if a truer or simpler one exists. Read it aloud. For every sentence ask what would make someone swipe away here, and fix that. Then cut a tenth.
- 190 to 290 spoken words, as long as the machine needs and no longer. It is read at about 160 words a minute.
- First sentence under 14 words: the question. No greeting, no "did you know", no "imagine".
- A part gets its real name only after we have seen it work. Everyday measures. Numbers as spoken words. No markdown, emoji or em dashes in the narration.
- `scenes`: 8 to 11 steps in order. `narration` is the spoken text. `visual` is what the camera sees as those words are said: which parts of the machine are there, where it is cut open, which part arrives, what pushes what and which way it moves, with proportions. Parts may glide in while the machine is being put together; once fitted they rest on, turn in or slide in something real. The machine looks the same from scene to scene and only grows. No people or hands anywhere.
- `visual_style`: the machine, its materials and the colour of each kind of part, on a workbench in a calm workshop. `accent`: #FFFFFF.
- `hook_text`: at most 5 words. `title`: under 60 characters, the puzzle in plain words, in the pattern of the hit in `based_on` when there is one, but not its wording. `topic`: the subject and mechanism in one line. `trend`: what this follows. `claims`: every factual claim. `description`: the caption: a first line that makes people want the answer, like the captions of hits do, then one or two sentences, then "3D animation." `hashtags`: without #, starting with those the hit in `based_on` used if they fit.
{search_note(p['object']) if p.get('object') else ''}
{notes}"""


def judge_rules(scripts, pinned=""):
    body = "\n\n".join(f"=== SCRIPT {k} ===\n{t}" for k, t in scripts.items())
    return f"""You are the toughest script editor in short video. Judge these narrations for 60 to 180 second vertical videos: a machine everybody knows is built up from nothing in 3D, one part at a time. A viewer can swipe away at any word, and most do.
For each script, read as a bored stranger with a thumb on the screen. `swipe_line`: quote the exact line where most would leave. `reason`: why, in one sentence. `best_line`: quote it. `fixes`: the 2 to 4 changes that would raise your score most, biggest first, each naming the line, what to do instead and roughly how many points it adds. `score` from 1 to 10:
9-10: you would send it to a friend. The question itches, every part is forced by the flaw before it, you guess the next one just in time, and the end makes you look at the real thing differently.
7-8: good, with one soft patch.
5-6: competent and forgettable. A list of parts, correct but nothing forces the next one.
1-4: a summary, a lecture, or no reason to stay after line one.
Be stingy: most scripts by professionals are a 5. Judge the chain and the pull, not length or polish. Check the story loop: name in `reason` any stretch where nothing is at stake or no question is open. No true head fake anywhere, or fewer than three loops: 7 at most. Punish: an object many people would not know, names before the thing is seen, parts that arrive without being needed, steps that could swap places, jokes stuck on, endings that sum up. The fixed points below are other kinds of stories; use them for how hard they pull, not for their form.
`ranking`: all ids, best first, no ties.
{VIEWERS}{pinned}
{body}"""


def judge(claude, scripts, model, examples=(), weak=None):
    """Blind and shuffled. `examples` and `weak` are fixed points, so a 7 means the same every day."""
    ids = list(scripts); random.shuffle(ids)
    code = {chr(65 + n): i for n, i in enumerate(ids)}
    pinned = "".join(f"\nFIXED POINT, a {n}:\n{t}\n" for n, t in [(9, x) for x in examples[:1]] + ([(4, weak)] if weak else []))
    v = claude(judge_rules({c: _story(scripts[i]) for c, i in code.items()}, pinned), VERDICT, model=model)
    return {code[x["id"][-1]]: x for x in v["scripts"] if x["id"][-1] in code}, [code[c[-1]] for c in v["ranking"] if c[-1] in code]


def copied(script, others, run=8):
    """Phrases of `run` words or more that a script shares with someone else's transcript. An idea may be borrowed, sentences may not."""
    words = lambda t: re.findall(r"[a-z0-9]+", t.lower().replace("'", "").replace("\u2019", ""))
    grams = lambda t: [tuple(w[i:i + run]) for w in [words(t)] for i in range(len(w) - run + 1)]
    theirs = {g for t in others for g in grams(t)}
    return [" ".join(g) for g in grams(_story(script)) if g in theirs]


PICK = _obj(best={"type": "array", "minItems": 3, "maxItems": 3, "items": N}, why=S)


def pick_rules(premises):
    return f"""Pick the 3 machine ideas most likely to stop a stranger's thumb and hold them for 90 seconds, best first, by number.
Ask of each: does everyone on Earth know this object by name? That comes first: drop any that a grandmother or a ten-year-old in another country would not. Have people half wondered about this question? Would the title alone make them stop? Is every step fun to watch with the sound off? Does each part cause the next? Is there a real "oh!"? Can it be shown as one cutaway model with few, big, simple parts that move? Drop any whose mechanism you doubt would work as told.
{json.dumps([{"number": n, **p} for n, p in enumerate(premises)], ensure_ascii=False, indent=1)}"""


def revise_rules(s, verdict, day, premise, examples, problems=()):
    note = "\nYOUR LAST DRAFT, to be improved:\n" + json.dumps(s, ensure_ascii=False, indent=1)
    if verdict:
        note += f"\nA TOUGH EDITOR SAYS viewers would leave at \"{verdict['swipe_line']}\" because: {verdict['reason']}\nBest line, keep it: \"{verdict['best_line']}\"\nFixes: " + " | ".join(verdict["fixes"])
    if problems:
        note += "\nA FACT-CHECKER FOUND THESE PROBLEMS, fix every one without turning the story into a lecture:\n- " + "\n- ".join(problems)
    return draft_rules(premise, day, examples, note + "\nRewrite whole passages where needed instead of patching words. If a fix would make the story worse, solve the weakness another way.")


def best_of(claude, premises, day, schema, examples, weak, model, judge_model, log=print):
    """Drafts of the picked premises, judged blind, then the best one revised. Returns [(score, premise, script, verdict)], best first."""
    best = [premises[n] for n in claude(pick_rules(premises), PICK, model=judge_model)["best"] if 0 <= n < len(premises)]
    log("Best ideas: " + " | ".join(p["title"] for p in best))
    with cf.ThreadPoolExecutor(4) as e:
        drafts = list(e.map(lambda p: claude(draft_rules(p, day, examples), schema, model=model), best))
    v, rank = judge(claude, dict(enumerate(drafts)), judge_model, examples, weak)
    for i in rank:
        log(f"Draft {v[i]['score']}/10: {drafts[i]['title']}. Weakest line: {v[i]['swipe_line'][:90]}")
    out = [(v[i]["score"], best[i], drafts[i], v[i]) for i in rank]
    s, p, d, x = out[0]
    new = claude(revise_rules(d, x, day, p, examples), schema, model=model)
    v2, rank2 = judge(claude, {"old": d, "new": new}, judge_model, examples, weak)
    log(f"Rewrite {v2['new']['score']}/10 against {v2['old']['score']}/10 before")
    return [(v2[rank2[0]]["score"], p, sharpen(claude, new if rank2[0] == "new" else d, judge_model, log, search_note(p['object']) if p.get('object') else ""), v2[rank2[0]])] + out


OPENINGS = _obj(hooks={"type": "array", "minItems": 5, "maxItems": 5, "items": _obj(formula=S, hook=S, scene1=S)}, titles={"type": "array", "minItems": 8, "maxItems": 10, "items": _obj(title=S, hook_text=S)})
CHOICE = _obj(hook=N, title=N, why=S)


def sharpen(claude, s, model, log=print, note=""):
    """Five openings and up to ten titles, narrowed by the YouTube skill's scorers. A blind pick then decides, with today's versions in the running."""
    shapes = "\n".join(f"- {f['name']}: {f['shape']} {f['fails_when']}" for f in hookscore.FORMULAS)
    got = claude(f"""Write better openings and titles for this short vertical video.
{_story(s)}
TITLE NOW: {s['title']}
{note}
FORMULAS:
{shapes}
`hooks`: five really different openings, each on another formula that fits a video without a presenter (never "I"). `hook` is the first sentence: 9 to 14 words, "you" early, one open question, nothing the script cannot prove. `scene1` is the whole narration of the first scene, starting with that exact sentence and leading into the next line as well as the present one does, about the same length.
`titles`: eight to ten, under 60 characters, the object named in the first 40, no hype words. `hook_text`: two or three words on screen, none of them in the title.
{VIEWERS}
Never invent a number or a fact.""", OPENINGS, model=model)
    now = s["scenes"][0]["narration"]
    good = [h for h in got["hooks"] if h["scene1"].startswith(h["hook"])]
    hooks = [now] + [h["scene1"] for h in sorted(good, key=lambda h: -hookscore.score(h["hook"])[1])[:2]]
    names = [(s["title"], s["hook_text"])] + [(t["title"], t["hook_text"]) for t in sorted((t for t in got["titles"] if len(t["title"]) <= 60), key=lambda t: -titles.check(t["title"], t["hook_text"])["score"])[:3]]
    random.shuffle(hooks); random.shuffle(names)
    c = claude(f"""You are a bored stranger scrolling. Which opening would keep you, and which title with its words on screen would you tap? Judge by pull and clearness, and reject any that promises what the video does not give. Answer with the numbers.
OPENINGS: {json.dumps(dict(enumerate(hooks)), ensure_ascii=False, indent=1)}
TITLES: {json.dumps(dict(enumerate(names)), ensure_ascii=False, indent=1)}
THE REST OF THE VIDEO:
{_story({"scenes": s["scenes"][1:]})}""", CHOICE, model=model)
    if not (0 <= c["hook"] < len(hooks) and 0 <= c["title"] < len(names)):
        return s
    hook, (title, words) = hooks[c["hook"]], names[c["title"]]
    log(f"Opening {'kept' if hook == now else 'changed: ' + hook[:90]}. Title: {title}")
    return {**s, "title": title, "hook_text": words, "scenes": [{**s["scenes"][0], "narration": hook}] + s["scenes"][1:]}

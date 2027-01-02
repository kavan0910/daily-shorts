# Daily Shorts: working notes for Claude
Read `NEXT.md` (what to build next), then `README.md` (how it works). `./shorts make` does the whole job by itself; prefer it to building by hand.

## Kavan's standing decisions
- Every video: a cutaway engineering video of a machine or object everybody on Earth knows, built up part by part. No people, in English, fine for all ages. Reference for the level of animation: "Qurious Elephant" on Instagram.
- Old look (three.js) only. The Blender look is switched off to save tokens; do not start it again unasked.
- Nothing is posted without Kavan's yes in Review. Show the real score; the aim is 8 or more.
- Never pay for anything: no paid plans, trials or credits. No movie or anime clips.
- Hits by others may lend an idea, question, title or caption pattern. Never their words, shots or whole scripts.
- Two Shorts a day on One Strange Reason: noon (a short surprise about an everyday object, like the stop sign video) and 6 PM. Each asks for a like and subscribe once, partway through.
- Post descriptions hold only a description of the video and hashtags that fit it. Never source links, credits or an AI line; the platforms' own AI switch stays on. Sources stay in `script.json`.
- Every script on both channels runs the story loop Kavan chose (`LOOP` in `stories.py`): stakes, big question, true head fake, re-hook, at least three times.
- Nothing on screen may break physics. No swoosh or thud sounds.
- Score scale (Kavan agreed on 2026-12-28): 8.0 = as good as the reference video, whose frames are in `state/reference/` on the main Mac only. Without them the reviewer uses the older scale.
- The reviewer lists where every point was lost and the exact change that wins it back; fix the biggest losses first.
- Search words (Kavan, 2026-12-29): one main topic a video, in the words people type into YouTube, in the title and first two sentences of the description. `searched` in `stories.py` reads YouTube's own suggestions for ideas and titles.
- Goal: more YouTube views each time, monetization as early as possible. The first ten seconds decide: see `state/viewers.json`.
- No TikTok (Kavan, 2026-12-29): do not post, read or mention it. YouTube is posted through the logged-in browser, Instagram through Buffer, only from the main Mac. Never fake engagement.
- The dashboard is private (Tailscale only, never Funnel): white, minimal, with a dark theme.

## Katha Unheard (second channel, YouTube only)
- Kavan makes these on another Mac with `./shorts katha`; do not make one on the main Mac unasked. Two a day is the aim, each needs Kavan's yes.
- English voice (the same one as the first channel), 3D lacquered figures on a carved stage (`katha3d.js`), for viewers in India and anyone drawn to Hindu stories. Popular gods, little-known episodes.
- As finely made and lively as the machine videos: figures act, something big changes in every scene, a new view at least every 5 seconds.
- Respectful and true to a named scripture. No politics, no comparing religions, no invented verses.
- **Creators analysed on 2026-12-30:** what gets views and how music leads is under "Findings" in `KATHA_PROFILES.md`. Story ideas, with Kavan's eight reels, are in `KATHA_IDEAS.md`: Kavan picks, then check the scripture.
- **Paused by Kavan on 2027-01-01: start nothing for Katha until told to continue.** The stories after the next one, the voice Kavan wants and what is waiting are in `KATHA_QUEUE.md`.
- **Next Katha video (Kavan, 2026-12-29): the 12 Jyotirlingas. Script and post details are in `KATHA_NEXT.md`; carry on there from Friday 2027-01-01, 6 PM Toronto, not before.**
- **Before making any Katha video, read "The recipe" in `KATHA_STYLE.md` and check the finished video against all ten points.** Claude chooses the song. Then tell Kavan which points are weak.
- First video: Ganpati ji. Hindi is welcome for dialogue, and strong Indian music (never a film song baked into the file). See "Kavan's decisions" in `KATHA_PROFILES.md`.
- **Look approved by Kavan on 2026-12-29: painted characters that act, see `KATHA_STYLE.md` and `film.py`.** It replaces the 3D figures. The test's shots did not connect, so follow "One film, not six pictures" there. Kavan sees the Ganpati ji portrait before anything moves.
- Kavan rejected camera moves over old paintings, and the Hindi voice pack (2026-12-29). Do not go back to either.

## Working
- Smallest complete change, reuse what is here, leave one small test for new logic. Run the matching `tests/test_*.py` with `.venv/bin/python`.
- Do not name scratch scripts after Python modules. The GitHub repo is public by Kavan's choice: never change that, and never put keys, mail settings, email addresses or account details in it.

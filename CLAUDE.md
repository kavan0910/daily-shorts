# Daily Shorts: working notes for Claude
Read `NEXT.md` (what to build next), then `README.md` (how it works). `./shorts make` does the whole job by itself; prefer it to building by hand.

## Kavan's standing decisions
- Every video: a cutaway engineering video of a machine or object everybody on Earth knows, built up part by part. No people, in English, fine for all ages. Reference for the level of animation: "Qurious Elephant" on Instagram.
- Old look (three.js) only. The Blender look is switched off to save tokens; do not start it again unasked.
- Nothing is posted without Kavan's yes in Review. Show the real score; the aim is 8 or more.
- Never pay for anything: no paid plans, trials or credits. No movie or anime clips.
- Hits by others may lend an idea, question, title or caption pattern. Never their words, shots or whole scripts.
- Nothing on screen may break physics. No swoosh or thud sounds.
- Score scale (Kavan agreed on 2026-12-28): 8.0 = as good as the reference video, whose frames are in `state/reference/` on the main Mac only. Without them the reviewer uses the older, looser scale.
- The reviewer lists where every point was lost and the exact change that wins it back; fix the biggest losses first.
- Goal: more YouTube views each time, monetization as early as possible. The first ten seconds decide: see `state/viewers.json`.
- YouTube and TikTok are posted through the logged-in browser, Instagram through Buffer, only from the main Mac. Never fake engagement.
- The dashboard is private (Tailscale only, never Funnel): white, minimal, with a dark theme.

## Working
- Smallest complete change, reuse what is here, leave one small test for new logic. Run the matching `tests/test_*.py` with `.venv/bin/python`.
- Do not name scratch scripts after Python modules. Keep keys and mail settings out of the repo.

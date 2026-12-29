# Daily Shorts

Makes one original animated vertical video a day on this Mac and posts it to YouTube, TikTok and Instagram. TikTok can get its own, different video (`separate_tiktok` in `config.json`).

The videos are 3D build, goal or evolution stories (`builds.py`, `kit3d.js`, three.js on the Mac's own graphics chip).

| Command | What it does |
|---|---|
| `./shorts status` | Schedule, accounts and the last 7 videos |
| `./shorts connect` | Add the Buffer key and choose the accounts |
| `./shorts post` | Post a finished video that was never sent |
| `./shorts report` | The analyst's latest report on your numbers and trends |
| `./shorts dashboard` | Open the stats page for all three platforms |
| `./shorts learn <YouTube link>` | Have the coach study a video about growing a channel |
| `./shorts make` | Make the next missing video without posting |
| `./shorts sync` | Bring this Mac and GitHub in step now (also happens before and after every job) |
| `./shorts on` / `off` | Turn the daily schedule on or off |

- Change the theme, voice, hour or `auto_post` in `config.json`. After changing `post_hour`, run `./shorts on` again.
- Videos are in `episodes/<date>/video.mp4`, with the script, sources and captions beside them. The log is `logs/daily.log`.
- Videos are made up to two days ahead and scheduled for `post_time` (18:00), so a day is not missed if the Mac is off.
- `promo` in `config.json` adds a line to every caption, for example a link to your own site.
- Sound is voice, quiet music and a few soft notes. Whooshes and thuds are switched off on purpose (`SOFT` in `shorts.py`).
- A video that fails the fact-check, picture review or technical check is not posted.
- The Mac must be on and logged in. If it was asleep, the job runs when it wakes.

## YouTube limit
Buffer Free allows one YouTube Short per 24 hours (temporary, checked 2026-12-26). `youtube_due` keeps posts a day apart and moves a late one to the next free slot.

## Quality bar
`min_score` in `config.json` (8) is the lowest picture score that may be posted, and `max_rounds` (5) is how many reviews a drawing gets. A real fault blocks a video at any score.

## Scripts
`stories.py` writes them: 10 story ideas, full drafts of the best 3, a blind judge that compares them with hits on similar channels (`state/reference_scripts.json`), a rewrite, then the fact-check. A script needs `min_script` (7) out of 10 and a clean fact-check. The judge moves by about a point from run to run. Most ideas are our own version of a hit the trend scout found (`REMAKE` in `builds.py`): same question and kind of title, our own story and words. `stories.copied` rejects any run of 8 words shared with a saved hit script.

## Engineering videos (every video from Dec 29, 2026)
A machine everyone knows is invented on a workbench, part by part, cut open, with no people. Scripts carry `"format": "bench"`. `blender/bench.py` is the shared workshop (room, metals, gears, springs, cuts, labels, flow), `blender/lock.py` the finished example the daily maker learns from. The old look uses `K.bench()` in `kit3d.js`. Rules for the writer are in `stories.py`, for the pictures in `builds.py` and `blender/make.py`, for the score in `blender/review.py`.

## Opening and title
`stories.sharpen` runs on every script. It writes five openings from the 21 formulas of the YouTube agent skill (MIT, kept in `vendor/youtube_skill`) and up to ten titles, narrows them with the skill's `hookscore.py` and `title.py`, and a blind pick decides, with the present version in the running. The skill's own notes say its score cannot predict views, so it only narrows the list.

## Another Mac
The GitHub repo (public, by Kavan's choice) holds the program, its lessons, the scripts and drawings, and `NEXT.md` (what to build next). `sync.py` takes in and sends changes before and after every job.
1. On the other Mac (Apple chip, Homebrew): `gh auth login`, `gh repo clone kavan0910/daily-shorts`, `cd daily-shorts`, `./setup.sh`, then `claude` once to sign in.
2. `./shorts make` there makes the next video and sends its script and scenes to GitHub.
3. The main Mac takes it in at its next time slot (or `./shorts make`), draws the same video in about two minutes without Claude tokens, and shows it in Review.
Posting accounts, keys, logins and Kavan's yes stay on the main Mac, so nothing can be posted twice. Do not run `./shorts on` on the second Mac or make videos on both at the same moment.

### Katha Unheard on the other Mac
The second channel (youtube.com/@katha.unheard): stories of Hindu gods in English, played by lacquered 3D figures on a carved stage. `katha.py` writes the story and holds the drawing rules, `katha3d.js` is the stage and its figures; everything else is shared with the first channel.

A new look for it is being tested: painted characters that act. `KATHA_STYLE.md` is the standard, `film.py` the tools (free, on this Mac: a painter in `.venv-art` and LTX-2.5 through the Phosphene app, see the top of `film.py`), `cast/` the master portraits, `KATHA_PROFILES.md` the creators to study.
1. Set the other Mac up as above, then run `./shorts katha`. It makes the next free slot (8:30 AM or 9:30 PM Toronto) and sends it to GitHub. Run it twice for a full day.
2. To change how the videos look or sound, run `claude` in this folder and ask; `CLAUDE.md` tells it the rules.
3. The main Mac redraws the video at its next time slot without Claude tokens, shows it in Review and posts it after Kavan's yes.
`katha.on` in `config.json` stays false, so the main Mac never writes Katha stories by itself. Run `./shorts katha` on one Mac at a time.

## Learning from viewers
Every morning `webpost.stats` reads, for our newest Shorts, how many stayed, how much they watched and who was left at 0:30. When a new video passes 100 views, `growth.learn` compares them and writes the rules in `state/viewers.json`, which the script writer, the judge and the title picker must follow.

## New look (Blender), switched off
Off since Dec 28, 2026 at Kavan's wish. `"looks": ["old"]` in `config.json`; add `"new"` to bring it back.
`blender/kit.py` holds the shared scene helpers, and each video has its own scene file (`lighthouse.py`, `stone_table.py`), named in the episode's `shots.json`. `blender/render.py <episode folder>` renders and assembles, reusing frames already there, so delete a shot's frames after changing it. `blender/review.py <episode folder>` scores it and lists the changes that would raise the score most. `blender/people/make_people.py` builds the crew (free MPFB add-on, CC0 clothes; kept inside `blender/people`). `blender/get_assets.py` downloads the CC0 Poly Haven files. `blender/make.py <episode folder>` does all of it by itself for a new day. `pause_making` in `config.json` stops the daily making.

Rules for every shot: no floating objects (use `Person`, `derrick` or `hang`), towers and props rest on solid ground (`ground`), falls use 9.8 m/s2, ships roll slowly, and buildings go up as a time-lapse from the bottom (`appear`).

## Two versions and Kavan's yes
Each day has `episodes/<day>/old` (three.js), and `new` (Blender) when that look is on. It waits in the dashboard's Review tab, and a mail says so (`approve.py`, sent with SpendLens's mail settings, to `SIGNIN_EMAIL_TO` only). Nothing is posted without a yes while `approval` is on in `config.json`. Versions below `min_score` are still shown, with their score. If a mail fails, the next time slot tries again. `./shorts old <day>` makes only the old look.

## Trend scout
A separate agent (`scout.py`, LaunchAgent `com.kavan.trend-scout`). Every hour, at half past, it reads public YouTube Shorts search results and TikTok's public Explore page, logged out, with plain code and no Claude tokens. Once a day one small Sonnet call (low effort, about 7,000 tokens, `scout_model` in `config.json`) sorts the fastest-growing videos into topics. The analyst and script writer see the result as a hint.
- `./shorts trends` shows the latest report, `./shorts trends now` refreshes it, `./shorts trends on` / `off` controls the schedule.
- It never copies videos, and stops at any login or puzzle page.

It also runs these, each separate so one failure does not stop the rest:
- `tally.py`: views, likes and followers from public pages into `state/history.json`. Instagram shows views only when signed in, so they are read once a day in the posting browser.
- `watcher.py` and `tiktok_watch.py`: find and follow channels that get far more views than usual (`reports/channels.md`, `reports/tiktok.md`).
- `growth.py`: finds our own hits (3 times our usual). After a hit, four of every five videos follow it and the fifth tries something new.
- `coach.py`: studies one video a day about growing a channel (`reports/strategies.md`). Our own numbers outrank its advice.

## Dashboard
The page is one hand-edited file, `dashboard.html` (four screens: Home, Review, Videos, Growth; light and dark). `dashboard.py` runs all the time (LaunchAgent `com.kavan.shorts-dashboard`) at http://127.0.0.1:8791 and answers only this Mac. `dashboard_host` in `config.json` is the one private Tailscale address it also accepts. Share it with `tailscale serve`, never `tailscale funnel`, which is public.

## Posting
YouTube and TikTok go through a separate logged-in Chrome window (`webpost.py`, profile `~/.daily-shorts-chrome`), scheduled inside each site so the Mac can be off at 6 PM. Instagram goes through Buffer. `browser_services` in `config.json` decides.
- `./shorts login` opens the window to sign in again when a login runs out.
- An upload that stops before the final button is retried at the next slot. One with an unclear result is never repeated until the site has been checked.

# Notes for Claude

This repo holds small websites that GitHub Pages serves from `main` at https://yousifb832-rgb.github.io/calculator/, one folder per site.

## Memory

- The owner asked on 9 December 2026: save anything important worth remembering (ideas, preferences, decisions) in this file or in a file it links to, and commit it straight to `main` so every new session sees it automatically. The repo is public, so never save passwords, keys or private details here.
- Website ideas (effects, libraries and design styles the owner saved on 9 December 2026, plus five topic ideas Claude suggested) moved on 17 December 2026 from `WEBSITE-IDEAS.md` to the Obsidian vault's `Ideas/`, at the owner's request. Read them there before building a new website.
- `OPEN-ULTRON.md`: the owner's plan to have Claude install the Open Ultron voice assistant on their Windows 11 Pro PC, its status, and what Claude learned about it. Read it when the owner mentions Ultron or their PC.
- `OBSIDIAN.md`: the owner's Obsidian vault, synced through the private repo `yousifb832-rgb/obsidian-vault` so cloud sessions can use it too (set up 17 December 2026). Read it when the owner mentions Obsidian or their notes, and attach that repo with `add_repo` when a task needs the vault. Never copy its notes into this public repo.
- **The owner's ideas go in the vault** (their request, 17 December 2026): whenever the owner gives you an idea, attach the vault and save it in its `Ideas/` folder in the same turn, following the vault's `CLAUDE.md`. Before building something new or starting a plan for them, attach the vault and check `Ideas/` for related ideas.
- Cloud sessions can't use the owner's Windows PC: on 16 December 2026 `list_computer_folders` said using a Windows computer from a cloud session isn't available for this account, and that nothing on the PC changes that. Checked again on 17 December 2026: still the same, and screen control (computer use) isn't offered in cloud sessions either. Don't ask the owner to set up Remote Control again. Work on the PC needs a Claude Code session that runs there, and a public file in this repo is an easy way to hand it a plan.
- Checked again on 18 December 2026: still the same. The Desktop Commander plugin in a cloud session runs inside the cloud container, not on the PC. When the owner is in the Claude desktop app, a cloud session can offer a card that starts a session on the PC with a ready prompt in one click (`start_session` with target `local`). That card was used for the Obsidian upload on 18 December 2026; it was not yet known whether the owner clicked it.

## What the owner likes

- Cinematic websites: scroll-driven, interactive 3D, giant bold type with 3D objects over it, real facts and data, and sound. Built so far: `one-light-day/` (a light signal leaving Earth) and `life-support/` (eight medical machines).
- `immortal-dust/` (غبار خالد, December 2026) is the first game: an Arabic cultivation RPG in manhua style. The owner asked for it as a test of Claude's own taste.
- `ninth-breath/` (النَّفَس التاسع, December 2026) is the second game: a first-person 3D horror game about cultivation, a real Windows program made with Godot, in Arabic, English and Turkish (text and voices). The owner asked for something scary, downloadable, not on the web, with full freedom.
- `odd-prix/` (The Odd Prix, 27 December 2026) is the first film: a 56-second 3D race between a toilet, a rubber duck monster truck, a spider-legged grand piano, a jet shopping trolley, a flying saucer and a garden gnome on a robot vacuum (the gnome wins). The owner asked for funny, not sloppy, like a real cinema camera shot it, and left the rest to Claude.
- For Life Support the owner gave full permission on design choices and liked the result. They like Claude to pick the idea and the look.
- So far each finished site went live by updating `main`, and the owner wanted the github.io link. Each was also published as a claude.ai artifact.
- The owner writes in English or Arabic; reply in the language of their message.
- They tried WanGP and removed it, so don't suggest it again. Image-generation credits are limited, so prefer free assets or ones made in code.

## Building

- `one-light-day/` and `life-support/` are built with three.js and esbuild. Inside the site's folder run `npm install`, then `npm run build`. Commit the built `app.js`, because Pages serves each folder as it is.
- `immortal-dust/` has no libraries at run time: plain JavaScript, WebGL2 and Web Audio. Inside it, `npm install` and `npm run build` put `src/`, the fonts and the point clouds into one `index.html`, which is committed. Never edit that file by hand. `npm test` checks the rules engine; `npm run sim` has a bot play whole lives and prints minutes per realm (about 2.5 hours a life at 50% timing), so run it after changing any number in `src/data.js` or `src/engine.js`. In the browser console `dust.G.S` is the live save. Model credits are in its `CREDITS.md`.
- `ninth-breath/` is a Godot 4.8 project (GDScript, Forward+). The whole world is built in code (`world/`, `world/kit.gd`), so there are no scenes to open. `main.gd` directs the story, `play/` holds the player, monsters and ritual, `core/loc.gd` holds every line in three languages. A cloud session has to download Godot 4.8 and its export templates first.
  - `tools/pack.sh` builds the Windows zip in `build/` (about 140 MB, too big for a normal commit, so `build/` is ignored).
  - Checks without a screen: `godot --headless --path . -- --bot free 1` plays the whole game (`free`, `hold` and `true` are the three endings, then a seed, then an optional breath to start from); `-- --keys` tests the menus with real key and mouse events; `-- --bot probe` walks every step and door; `python3 tools/trap.py` finds a GDScript trap (`if a: x; if b: y` followed by `elif` gives the `elif` to the inner `if`).
  - Pictures: `-- --shot <folder> <ar|en|tr> <names>` (names are in `play/shots.gd`). Without a graphics card, run it under `xvfb-run` with lavapipe.
  - Ubuntu's Wine 9 can't start Godot 4.8 programs. Wine 11 from winehq.org runs them, pictures included.
  - Credits are in `CREDITS.txt`; the stone lion is CC BY, so its credit must stay. graphify can't read GDScript, so this folder has no saved graph.
- `odd-prix/` is a finished video (`odd-prix.mp4`, 1920x804, 24 fps), not a site. `src/` holds the Python that made it: Blender Cycles as a module (`bpy` 5.3.1) for the pictures, own physics in `sims.py`, compute-shader particles in `particles.py`, and `post.py` for spray, dust, grading and lens effects. `sound/` has the voice, music and effects as separate tracks.
  - To rebuild it: the scripts expect to live in `/home/user/wgp` with a Python environment there. The 3D models, textures, raw sounds and the rendered frames were not saved in the repo; `CREDITS.md` has the model links. Then `all.sh` renders and grades every shot and picks up where it stopped, and `cutfilm.py out.mp4` cuts the film with captions, credits and sound.
  - On the cloud machine (4 processor cores, no graphics card) a frame takes 6 to 20 seconds, so the full film is about four hours. Never run two renders at once. A background job stops after two hours, so start `all.sh` again.
  - `CREDITS.md` and the end credits must stay: ten of the models are CC BY.
- GitHub Pages updates about a minute after `main` changes.
- The cloud environment has API keys saved as network secrets for api.sketchfab.com (3D models), freesound.org (sounds) and router.huggingface.co (AI models).

## Reading links the owner sends (added 15 December 2026)

- The owner asked for **Agent Reach** (github.com/Panniantong/Agent-Reach, MIT). The environment's setup script installs it with uv at the start of each fresh session and links its skill. Use `agent-reach read <link>`; `agent-reach channels` lists the rest. Never install the PyPI package called `agent-reach`: it is a different project.
- Tested from this cloud machine: YouTube title, channel, description and stats work; YouTube subtitles got rate-limited (429) and YouTube refuses video downloads here (403). Public X posts and web pages read fine. X timelines, replies and search need a login, which can't be done from the cloud.
- Instagram reels work for free (tested 15 December 2026, in a later session): `agent-reach read <reel link>` gave the caption, the newest comments and the like and comment counts, and `uvx yt-dlp -o <empty folder>/reel.%(ext)s <reel link>` downloaded the video itself (1080×1920 mp4). Try this before paying vidIQ.
- Agent Reach reads text, not pictures. To look at a video frame by frame, get the video file (yt-dlp as above, or the owner uploads one), then pull frames with ffmpeg and open them with Read. Contact sheets save steps: `ffmpeg -i reel.mp4 -vf "fps=1,scale=300:-2,tile=4x3" -frames:v 3 sheet_%d.jpg` puts 12 seconds on each image.
- Speech-to-text: the Hugging Face router answered 402 (no credits left), so it can't transcribe audio until the owner adds credits there. Reels in the kinetic-type style show their voiceover as on-screen words, so the frames carried the script.
- Other people's GitHub repos: `gh`, `agent-reach github` and api.github.com are refused for repos outside this one, but `add_repo` (read) said public repos clone anonymously, so clone with depth 1 and read the files. img.shields.io gives star counts (`img.shields.io/github/stars/<owner>/<repo>.json`).
- vidIQ (connected) can watch a long YouTube video (25 credits), an Instagram, TikTok or Shorts clip (10 credits), or fetch a YouTube transcript (5 credits). It costs credits, so quote the price and wait for a yes first.
- 15 December 2026: the owner sent a reel by @adilet.fndr about **Open Ultron**, a free Jarvis-style voice assistant for Windows (github.com/codeWithNitish01/OpenUltron, a fork of Stanford's OpenJarvis). Claude watched it, checked the code and reported back. The owner wants it on their PC; see `OPEN-ULTRON.md`.

## graphify skill (added 17 December 2026)

- The owner asked for **graphify** (github.com/graphify-labs/graphify, Apache-2.0, 162k stars): `/graphify <folder>` maps code, docs, PDFs and images into a knowledge graph you can query instead of grepping. The environment's setup script installs it at the start of each fresh session (`uv tool install graphifyy`, then `graphify install`). The PyPI name really is `graphifyy` with two y's.
- Code is parsed locally with tree-sitter and costs no AI credits: `graphify update <folder>` builds `graphify-out/` (graph.html, GRAPH_REPORT.md, graph.json). Docs, PDFs and images need a model pass. Tested on this repo's two site folders: 280 nodes, 764 edges.
- **Both sites have a saved graph** in `<site>/graphify-out/`: `life-support/` and `one-light-day/`. The owner asked on 17 December 2026 to keep them so Claude looks at them instead of re-reading the code. For questions about a site, work from its folder and use `graphify explain`, `callers`, `callees`, `outline` or `query` first. After changing its code, run `graphify update .` in that folder (free) and commit the updated outputs. Each site's `.graphifyignore` keeps the built `app.js` out; One Light Day's also leaves out its planet textures, sounds and Voyager model, since each image would need its own AI pass. The graphs miss calls made through a variable (`world.render()`); `graphify callers` shows those as "graph-miss" lines, so read them.
- Pages publishes the graphs too: https://yousifb832-rgb.github.io/calculator/life-support/graphify-out/graph.html and https://yousifb832-rgb.github.io/calculator/one-light-day/graphify-out/graph.html. For a new site, give it a graph the same way.

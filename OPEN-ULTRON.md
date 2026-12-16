# Open Ultron on the owner's PC

Notes for Claude, started 15 December 2026. Keep this up to date as the install goes on.

## For the Claude Code session on the owner's PC

You are running on the owner's PC (Windows 11 Pro, NVIDIA RTX 5070) in the folder `F:\Ultron`. The owner asked Claude to install Open Ultron for them from start to finish. A cloud session planned it, but using a Windows computer from a cloud session isn't available for this account, so the install happens in your session. Follow this file.

- The owner isn't a programmer and trusts you to do everything. Talk to them in simple Arabic (they write in Iraqi Arabic), one step at a time, and say clearly when you need them.
- Put everything on F:, as described below. Their C: drive is small and they want it kept free.
- Ask the owner only for the things under "Only the owner can do these". Never ask them to paste a key into the chat.
- Don't connect Gmail.
- Keep your own changes to Open Ultron (game mode, any path fix) as a commit on a local branch such as `owner-setup`, so upstream updates can be merged later with `git pull`.
- When you finish, tell the owner how to use it (say "Ultron", the tray icon, game mode) and what you changed.
- This file lives in github.com/yousifb832-rgb/calculator. If you can't commit to it, tell the owner what changed instead.

## What it is

- Open Ultron (github.com/codeWithNitish01/OpenUltron, Apache 2.0) is a Jarvis-style voice assistant for Windows. It is a fork of Stanford's OpenJarvis (github.com/open-jarvis/OpenJarvis, about 22k stars, paper arXiv:2605.17172). The owner saw it in a reel by @adilet.fndr.
- Checked on 15 December 2026: 515 stars, first commit 28 November 2026, mostly one developer. Analytics are off in this build. There's an optional crypto-mining feature ("Pearl"), but it comes from upstream OpenJarvis and runs only if the user starts it with their own wallet. No wallet address is built in.

## The owner's decisions

- 15 December 2026: install it on the owner's PC, and Claude does the whole install. The owner said they trust Claude with it.
- 16 December 2026: they'll talk to it in **English**, so no language changes.
- 16 December 2026: they **do** want "what's on my screen", so install Ollama. (At first they wanted to skip the local model, because their internet is steady.) The local model is also the fallback when the free cloud is busy, so an OpenRouter key is optional.
- 16 December 2026: the RTX 5070 has 12 GB, so use `qwen3.5:9b` (6.6–7.6 GB, reads images) instead of the default `qwen3.5:2b` (2.7–3.1 GB), for both screen reading and the fallback.
- 16 December 2026: they **play games** on this PC and don't want Ultron to affect game performance. So add **game mode** (below), and outside games free the GPU after 5 idle minutes (`ULTRON_VISION_KEEP=5m`). They were told that full-screen videos pause it too, and that the tray icon can pause or quit it by hand.
- 16 December 2026: **everything goes on F:**, not C:.

## Status

- 15–16 December 2026: planned from a cloud session, which read the code.
- 16 December 2026: the owner added `F:\Ultron` to Remote Control, but using a Windows computer from a cloud session isn't available for this account (`windows_off`). So the install runs in a Claude Code session on the PC, in `F:\Ultron`, from this file.

## Everything on F:

- `F:\Ultron\OpenUltron`: the repo, with its `.venv`.
- `F:\Ultron\home`: set `OPENJARVIS_HOME` here. Config, `cloud-keys.env`, the Voice ID model and logs all follow it (`get_config_dir()` in `src/ultron/core/paths.py`). It must be outside the repo, or the app rejects it.
- `F:\Ultron\tools`: uv, Node.js 22+ (portable zip), and Git if it's missing.
- `F:\Ultron\python`: `UV_PYTHON_INSTALL_DIR`.
- `F:\Ultron\cache`: `UV_CACHE_DIR`, npm's cache (`npm config set cache`), and `HF_HOME` for the Whisper models.
- `F:\Ultron\npm-global`: `npm config set prefix` here, so OmniRoute (about 350 MB unpacked) lands on F:. The desktop app starts OmniRoute from a fixed path, `%APPDATA%\npm\omniroute.cmd` (`ensure_services` in `ultron_desktop.py`), so put a one-line `.cmd` there that calls the F: copy with the same arguments, or patch it to use `shutil.which`.
- `F:\Ultron\ollama` and `F:\Ultron\ollama-models`: install with `OllamaSetup.exe /DIR="F:\Ultron\ollama"` and set `OLLAMA_MODELS=F:\Ultron\ollama-models` before pulling the model. Restart Ollama after setting it.
- Set the folders above as user environment variables (`setx`), so the app sees them after it restarts.
- Browser control uses the installed Edge (Playwright with `channel="msedge"`), so there's no Chromium to download.
- Small leftovers on C: are fine: OmniRoute's `%USERPROFILE%\.omniroute`, Ollama's logs, the `.cmd` above. If a Python package needs Visual Studio Build Tools (several GB, they install to C:), ask the owner first.

## Only the owner can do these

- Click Yes on Windows admin prompts, and approve your permission prompts.
- Sign in at build.nvidia.com and make the free API key (it starts with `nvapi-`). They paste it themselves into OmniRoute's dashboard (http://127.0.0.1:20128) and into `cloud-keys.env` in a Notepad window you open, never into the chat.
- Read three sentences aloud so Voice ID learns their voice, then test the wake word.
- Start one of their games, to test game mode.

## Install plan

Based on the repo's `docs/getting-started/voice-assistant.md` and README, with the changes above.

1. Check the NVIDIA driver (`nvidia-smi`; the 5070 needs a recent driver), free space on F:, and whether Git and Node.js are already installed.
2. Set the user environment variables: `OPENJARVIS_HOME`, `UV_CACHE_DIR`, `UV_PYTHON_INSTALL_DIR`, `HF_HOME`, `OLLAMA_MODELS`.
3. Put uv, Node.js 22+ and (if missing) Git in `F:\Ultron\tools`, and on the user `PATH`.
4. Install Ollama to `F:\Ultron\ollama`, then `ollama pull qwen3.5:9b` (about 7 GB).
5. `git clone https://github.com/codeWithNitish01/OpenUltron.git F:\Ultron\OpenUltron`, then `uv sync --locked --extra desktop --extra voice --extra ultron-desktop --extra browser` (skip Rust's `--group desktop-native`), then `npm ci` in `frontend`.
6. OmniRoute: set npm's prefix and cache on F:, `npm install -g omniroute`, add the `%APPDATA%\npm\omniroute.cmd` shim, and put a fixed random `STORAGE_ENCRYPTION_KEY` in `%USERPROFILE%\.omniroute\.env` so saved keys survive restarts. Start it on 127.0.0.1 only. With the owner: add the NVIDIA key, and make a combo named exactly `ultron-free` with NVIDIA Nemotron models (fast ones first). Keep client API-key auth off.
7. `uv run ultron init --engine ollama --no-download --no-analytics --force`, then set `default_model = "ultron-free"` under `[intelligence]` in `%OPENJARVIS_HOME%\config.toml`.
8. `%OPENJARVIS_HOME%\cloud-keys.env`: the owner pastes `NVIDIA_API_KEY=` themselves. You add `OMNIROUTE_LOCAL_FALLBACK=qwen3.5:9b`, `ULTRON_VISION_MODEL=qwen3.5:9b` and `ULTRON_VISION_KEEP=5m`. The desktop app's `load_env()` reads every line of this file into its environment, and the server inherits it.
9. Add game mode (below) and commit it on the local branch.
10. `uv run ultron doctor`, then start with `Start Ultron.cmd`. Do Voice ID with the owner. Test: the wake word, a question, "what's on my screen", and game mode with a game (compare `nvidia-smi` memory before, during and after).
11. Turn on "Start with Windows" in the tray menu, and put a shortcut to `Start Ultron.cmd` on the desktop.

## Game mode (to add)

- In `src/ultron/ultron_desktop.py`, on by default, with a tray menu toggle (for example "Pause during full-screen games") saved in the settings.
- Every few seconds, check whether a full-screen app is in front: `SHQueryUserNotificationState` returns QUNS_BUSY (2), QUNS_RUNNING_D3D_FULL_SCREEN (3) or QUNS_PRESENTATION_MODE (4), or the foreground window covers its whole monitor (and isn't the desktop's Progman or WorkerW window).
- While one is: pause listening (the mic `_loop` already skips everything while `s["listening"]` is off or the HUD is listening, so add the game flag there), hide the floating orb, and unload the model from the GPU with `POST http://localhost:11434/api/generate` and `{"model": "<ULTRON_VISION_MODEL>", "keep_alive": 0}`. While still in game, check `/api/ps` every 30 seconds and unload again if something loaded it.
- When the full-screen app closes, show the orb and listen again.

## Facts from the code

- Without Ollama, "what's on my screen" won't work: `read_screen` in `src/ultron/server/assistant_tools.py` calls the local vision model (`ULTRON_VISION_MODEL`, default `qwen3.5:2b`) at localhost:11434, with a screenshot shrunk to 896 px.
- The app preloads that model when the server starts and, by default, keeps it on the GPU for good (`ULTRON_VISION_KEEP=-1`). With `qwen3.5:9b` that holds about 7 of the 5070's 12 GB, which would slow games. `ULTRON_VISION_KEEP=5m` frees it after 5 idle minutes; the first screen read after that waits for the model to load again.
- The floating orb is a small tkinter window (topmost, see-through) that shows the webp images in `src/ultron/widget_orb`, so it barely uses the GPU. The WebGL orb is only in the HUD page in the browser.
- The mic listener (`_loop` in `ultron_desktop.py`) reads the mic all the time but only runs Whisper `tiny.en` on loud bursts.
- Tray menu items: Open Ultron, Floating widget, Listening ("Ultron"), Private voice, Microphone, Start with Windows, Quit Ultron.
- It is English only as it comes. Speech-to-text uses Whisper `base.en` with `language="en"` fixed in two places in `ultron_desktop.py`; the wake word uses `tiny.en`. The voice is Edge's `en-US-ChristopherNeural` at pitch -12Hz and rate -6%, plus a metallic effect (`src/ultron/ultron_voice.py`).
- For Arabic (not planned: the owner chose English): a multilingual Whisper model (`ULTRON_DESKTOP_STT=small`) with the language set to Arabic or auto, and an Arabic voice when a reply is in Arabic script (`ultron_voice.py` already does this for Hindi). Edge has Iraqi voices: `ar-IQ-BasselNeural` (male) and `ar-IQ-RanaNeural` (female).
- Edge TTS can't speak from the cloud machine (its proxy doesn't allow WebSockets), so make voice samples on the PC.

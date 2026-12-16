# Open Ultron on the owner's PC

Notes for Claude, started 15 December 2026. Keep this up to date as the install goes on.

## What it is

- Open Ultron (github.com/codeWithNitish01/OpenUltron, Apache 2.0) is a Jarvis-style voice assistant for Windows. It is a fork of Stanford's OpenJarvis (github.com/open-jarvis/OpenJarvis, about 22k stars, paper arXiv:2605.17172). The owner saw it in a reel by @adilet.fndr.
- Checked on 15 December 2026: 515 stars, first commit 28 November 2026, mostly one developer. Analytics are off in this build. There's an optional crypto-mining feature ("Pearl"), but it comes from upstream OpenJarvis and runs only if the user starts it with their own wallet. No wallet address is built in.

## The owner's decisions

- 15 December 2026: install it on the owner's PC: **Windows 11 Pro**. Claude does the whole install through Remote Control. The owner said they trust Claude with it.
- 15 December 2026: at first they said to skip the local model (Ollama), because their internet is steady and they don't need the offline fallback.
- 16 December 2026: they'll talk to it in **English**, so no language changes. They **do** want "what's on my screen", so install Ollama after all. The local model is also the fallback when the free cloud is busy, so an OpenRouter key is optional.
- 16 December 2026: their graphics card is an **NVIDIA RTX 5070** (12 GB). So use `qwen3.5:9b` (6.6–7.6 GB, reads images) instead of the default `qwen3.5:2b` (2.7–3.1 GB): set `ULTRON_VISION_MODEL=qwen3.5:9b` and `OMNIROUTE_LOCAL_FALLBACK=qwen3.5:9b`, so one model serves both.
- 16 December 2026: they **play games** on this PC and don't want Ultron to affect game performance. Plan, as told to the owner:
  - **Game mode** (Claude adds it to `src/ultron/ultron_desktop.py`, on by default, with a tray toggle): when a full-screen app is in front, Ultron pauses listening, hides the orb, and unloads the model from the GPU (`POST /api/generate` with `{"model": ..., "keep_alive": 0}`; while in game, check `/api/ps` every 30 s and unload again if something loaded it). It comes back when the game closes. Detect with `SHQueryUserNotificationState` (QUNS_BUSY 2, QUNS_RUNNING_D3D_FULL_SCREEN 3, QUNS_PRESENTATION_MODE 4), or the foreground window covering its monitor (not the desktop's Progman/WorkerW), checked every few seconds. Full-screen videos pause it too; the owner was told. Test it on the PC with one of the owner's games.
  - Outside games, `ULTRON_VISION_KEEP=5m` frees the card after 5 idle minutes.
  - The tray icon can pause or quit it by hand.

## Status

- No computer was connected yet: the owner was on their phone. `list_computer_folders` was empty on 15 and 16 December.
- Next: at the PC, the owner opens the Claude desktop app, then Settings → Claude Code → Remote Control, and chooses a folder such as `C:\Users\<name>\Ultron` (not the home folder itself). Then Claude calls `list_computer_folders` and `request_computer_folder`. If the folder can't be used from a cloud session, the fallback is a Claude Code session that runs on the PC itself.

## Only the owner can do these

- Approve the connection, and click Yes on Windows admin prompts.
- Sign in at build.nvidia.com for the free API key (starts with `nvapi-`). They paste it themselves into OmniRoute's dashboard or a Notepad window Claude opens, never into the chat.
- Read three sentences aloud so Voice ID learns their voice, then test the wake word.
- Leave Gmail for later: it needs a Google app password, which gives full access to the mailbox.

## Install plan

Follow the repo's `docs/getting-started/voice-assistant.md`, with Ollama (for screen reading):

- Tools: uv (it can install Python 3.12 itself), Node.js 22+, Git, Ollama. Skip Rust.
- `ollama pull qwen3.5:9b` (about 7 GB). Check the NVIDIA driver with `nvidia-smi` first; the RTX 5070 needs a recent driver and Ollama build.
- `uv sync --locked --extra desktop --extra voice --extra ultron-desktop --extra browser`, then `npm ci` in `frontend`.
- OmniRoute: `npm install -g omniroute`, listening on 127.0.0.1 only (`OMNIROUTE_SERVER_HOST=127.0.0.1`), with a fixed `STORAGE_ENCRYPTION_KEY` in `~/.omniroute/.env` so saved keys survive restarts. Add the NVIDIA key, make a combo named `ultron-free`, keep client API-key auth off.
- `uv run ultron init --engine ollama --no-download --no-analytics --force`, then keys go in `%USERPROFILE%\.openjarvis\cloud-keys.env` (with `OMNIROUTE_LOCAL_FALLBACK=qwen3.5:2b`), and set `default_model = "ultron-free"` under `[intelligence]` in `~/.openjarvis/config.toml`.
- Check with `uv run ultron doctor`, then start it with `Start Ultron.cmd`.

## Facts from the code

- Without Ollama, "what's on my screen" won't work: `read_screen` in `src/ultron/server/assistant_tools.py` calls the local vision model (`ULTRON_VISION_MODEL`, default `qwen3.5:2b`) at localhost:11434, with a screenshot shrunk to 896 px.
- The app preloads that model when the server starts and keeps it on the GPU for good (`ULTRON_VISION_KEEP=-1` by default). With `qwen3.5:9b` that holds about 7 of the 5070's 12 GB, which can slow games. `ULTRON_VISION_KEEP=10m` (or `30m`) frees the card after that much idle time; the first screen read after that waits for the model to load again.
- The floating orb is a small tkinter window (topmost, see-through) that shows the webp images in `src/ultron/widget_orb`, so it barely uses the GPU. The WebGL orb is only in the HUD page in the browser.
- The mic listener (`_loop` in `ultron_desktop.py`) reads the mic all the time but only runs Whisper `tiny.en` on loud bursts. It skips everything while `s["listening"]` is off or the HUD is listening, which is where game mode can hook in.
- Tray menu items: Open Ultron, Floating widget, Listening ("Ultron"), Private voice, Microphone, Start with Windows, Quit Ultron.
- It is English only as it comes. Speech-to-text uses Whisper `base.en` with `language="en"` fixed in two places in `src/ultron/ultron_desktop.py`; the wake word uses `tiny.en`. The voice is Edge's `en-US-ChristopherNeural` at pitch -12Hz and rate -6%, plus a metallic effect (`src/ultron/ultron_voice.py`).
- For Arabic (not planned: the owner chose English): a multilingual Whisper model (`ULTRON_DESKTOP_STT=small`) with the language set to Arabic or auto, and an Arabic voice when a reply is in Arabic script (`ultron_voice.py` already does this for Hindi). Edge has Iraqi voices: `ar-IQ-BasselNeural` (male) and `ar-IQ-RanaNeural` (female). Whisper understands dialect less well than English.
- Edge TTS can't speak from the cloud machine (the proxy doesn't allow WebSockets), so make voice samples on the PC.

# Open Ultron on the owner's PC

Notes for Claude, started 15 December 2026. Keep this up to date as the install goes on.

## What it is

- Open Ultron (github.com/codeWithNitish01/OpenUltron, Apache 2.0) is a Jarvis-style voice assistant for Windows. It is a fork of Stanford's OpenJarvis (github.com/open-jarvis/OpenJarvis, about 22k stars, paper arXiv:2605.17172). The owner saw it in a reel by @adilet.fndr.
- Checked on 15 December 2026: 515 stars, first commit 28 November 2026, mostly one developer. Analytics are off in this build. There's an optional crypto-mining feature ("Pearl"), but it comes from upstream OpenJarvis and runs only if the user starts it with their own wallet. No wallet address is built in.

## The owner's decision (15 December 2026)

- Install it on the owner's PC: **Windows 11 Pro**.
- Skip the local model (Ollama). Their internet is steady, so they don't need the offline fallback.
- Claude does the whole install through Remote Control. The owner said they trust Claude with it.
- Still to ask: talk to it in English (works as is) or Iraqi Arabic (needs the changes below)? And do they want "what's on my screen" (needs Ollama after all)?

## Status

- No computer was connected yet: the owner was on their phone. `list_computer_folders` was empty.
- Next: at the PC, the owner opens the Claude desktop app, then Settings → Claude Code → Remote Control, and chooses a folder such as `C:\Users\<name>\Ultron` (not the home folder itself). Then Claude calls `list_computer_folders` and `request_computer_folder`. If the folder can't be used from a cloud session, the fallback is a Claude Code session that runs on the PC itself.

## Only the owner can do these

- Approve the connection, and click Yes on Windows admin prompts.
- Sign in at build.nvidia.com for the free API key (starts with `nvapi-`). They paste it themselves into OmniRoute's dashboard or a Notepad window Claude opens, never into the chat.
- Read three sentences aloud so Voice ID learns their voice, then test the wake word.
- Leave Gmail for later: it needs a Google app password, which gives full access to the mailbox.

## Install plan

Follow the repo's `docs/getting-started/voice-assistant.md`, without Ollama:

- Tools: uv (it can install Python 3.12 itself), Node.js 22+, Git. Skip Rust.
- `uv sync --locked --extra desktop --extra voice --extra ultron-desktop --extra browser`, then `npm ci` in `frontend`.
- OmniRoute: `npm install -g omniroute`, listening on 127.0.0.1 only (`OMNIROUTE_SERVER_HOST=127.0.0.1`), with a fixed `STORAGE_ENCRYPTION_KEY` in `~/.omniroute/.env` so saved keys survive restarts. Add the NVIDIA key, make a combo named `ultron-free`, keep client API-key auth off.
- Keys go in `%USERPROFILE%\.openjarvis\cloud-keys.env`; set `default_model = "ultron-free"` under `[intelligence]` in `~/.openjarvis/config.toml`. The guide's `ultron init --engine ollama` assumes Ollama, so check the init and engine settings for a cloud-only setup.
- Check with `uv run ultron doctor`, then start it with `Start Ultron.cmd`.

## Facts from the code

- Without Ollama, "what's on my screen" won't work: `read_screen` in `src/ultron/server/assistant_tools.py` calls the local vision model (`qwen3.5:2b`) at localhost:11434.
- It is English only as it comes. Speech-to-text uses Whisper `base.en` with `language="en"` fixed in two places in `src/ultron/ultron_desktop.py`; the wake word uses `tiny.en`. The voice is Edge's `en-US-ChristopherNeural` at pitch -12Hz and rate -6%, plus a metallic effect (`src/ultron/ultron_voice.py`).
- For Arabic: a multilingual Whisper model (`ULTRON_DESKTOP_STT=small`) with the language set to Arabic or auto, and an Arabic voice when a reply is in Arabic script (`ultron_voice.py` already does this for Hindi). Edge has Iraqi voices: `ar-IQ-BasselNeural` (male) and `ar-IQ-RanaNeural` (female). Whisper understands dialect less well than English.
- Edge TTS can't speak from the cloud machine (the proxy doesn't allow WebSockets), so make voice samples on the PC.

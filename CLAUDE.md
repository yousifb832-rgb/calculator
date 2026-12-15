# Notes for Claude

This repo holds small websites that GitHub Pages serves from `main` at https://yousifb832-rgb.github.io/calculator/, one folder per site.

## Memory

- The owner asked on 9 December 2026: save anything important worth remembering (ideas, preferences, decisions) in this file or in a file it links to, and commit it straight to `main` so every new session sees it automatically. The repo is public, so never save passwords, keys or private details here.
- `WEBSITE-IDEAS.md`: effects, libraries and design styles the owner saved for later, plus topic ideas Claude suggested. Read it before building a new website.

## What the owner likes

- Cinematic websites: scroll-driven, interactive 3D, giant bold type with 3D objects over it, real facts and data, and sound. Built so far: `one-light-day/` (a light signal leaving Earth) and `life-support/` (eight medical machines).
- For Life Support the owner gave full permission on design choices and liked the result. They like Claude to pick the idea and the look.
- So far each finished site went live by updating `main`, and the owner wanted the github.io link. Each was also published as a claude.ai artifact.
- The owner writes in English or Arabic; reply in the language of their message.
- They tried WanGP and removed it, so don't suggest it again. Image-generation credits are limited, so prefer free assets or ones made in code.

## Building

- `one-light-day/` and `life-support/` are built with three.js and esbuild. Inside the site's folder run `npm install`, then `npm run build`. Commit the built `app.js`, because Pages serves each folder as it is.
- GitHub Pages updates about a minute after `main` changes.
- The cloud environment has API keys saved as network secrets for api.sketchfab.com (3D models), freesound.org (sounds) and router.huggingface.co (AI models).

## Reading links the owner sends (added 15 December 2026)

- The owner asked for **Agent Reach** (github.com/Panniantong/Agent-Reach, MIT). The environment's setup script installs it with uv at the start of each fresh session and links its skill. Use `agent-reach read <link>`; `agent-reach channels` lists the rest. Never install the PyPI package called `agent-reach`: it is a different project.
- Tested from this cloud machine: YouTube title, channel, description and stats work; YouTube subtitles got rate-limited (429) and YouTube refuses video downloads here (403). Public X posts and web pages read fine. Instagram shows only its login page, and X timelines, replies and search need a login, which can't be done from the cloud.
- Agent Reach reads text, not pictures. To look at a video frame by frame, get the video file (the owner can upload one, or a site that allows downloads), then pull frames with ffmpeg and open them with Read.
- vidIQ (connected) can watch a long YouTube video (25 credits), an Instagram, TikTok or Shorts clip (10 credits), or fetch a YouTube transcript (5 credits). It costs credits, so quote the price and wait for a yes first.

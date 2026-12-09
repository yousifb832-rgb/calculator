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

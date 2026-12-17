# The owner's Obsidian vault, for Claude

Notes for Claude, started 17 December 2026. Keep this up to date as the setup goes on.

## What the owner wants

- 17 December 2026: link their Obsidian app to Claude so Claude can use the vault whenever it needs to, in cloud sessions too, not only in the desktop app on their PC. They gave full permission.
- The vault syncs through a **private** GitHub repo, `yousifb832-rgb/obsidian-vault`, with the Obsidian Git plugin on the PC. Claude commits straight to that repo's `main`, with no pull request (the owner's decision, 17 December 2026), so changes reach Obsidian.
- Never copy the vault's notes into this public repo or any other public place.

## Status

- 17 December 2026: the owner created the private repo. A cloud session added `.gitignore`, `.gitattributes` and a `CLAUDE.md` with the rules for working in the vault, and pushed them to its `main`.
- 17 December 2026: the owner wants to give Claude their ideas to keep in the vault, for both of them to come back to. A cloud session added the `Ideas/` folder with an index note, and the rules to the vault's `CLAUDE.md`.
- Next: a Claude Code session on the PC uploads the vault and the owner turns on the Obsidian Git plugin (below). Until then the repo holds no notes.

## How a cloud session uses the vault

- Attach it with `add_repo` (owner `yousifb832-rgb`, repo `obsidian-vault`, access `push`) and clone it as the result says, or the owner selects the repo when starting a session.
- Then follow the vault's own `CLAUDE.md`: pull right before changing anything, push right after, straight to `main`.

## For the Claude Code session on the owner's PC

You are running on the owner's Windows 11 PC. Your job: connect their existing Obsidian vault to the private GitHub repo without losing or changing a single note.

- The owner isn't a programmer and trusts you to do the work. Talk to them simply, one step at a time, in the language they write in, and say clearly when you need them.
- Only the owner can: click Yes on Windows admin prompts, sign in to GitHub in the window Git opens, and click inside Obsidian.
- Never print or paste a key or token you find.

1. **Find the vault.** Obsidian lists its vaults, with their folders, in `%APPDATA%\obsidian\obsidian.json`. If there is more than one, ask which. Work in that folder. If it already has a `.git` folder, stop and ask the owner: it is synced somewhere already.
2. **Git.** Run `git --version`. If Git is missing, install it with `winget install --id Git.Git -e`. Git for Windows comes with Git Credential Manager, which signs in to GitHub through a browser window, so there's no token to paste.
3. **Connect the folder to the repo**, keeping the files GitHub already has and changing no notes:
   ```
   git init -b main
   git remote add origin https://github.com/yousifb832-rgb/obsidian-vault.git
   git fetch origin
   git reset origin/main
   ```
   `git reset` without `--hard` only points the folder at GitHub's history; the notes stay as they are. `git status` now shows the files GitHub has and the vault doesn't (`README.md`, `CLAUDE.md`, `.gitignore`, `.gitattributes`, the `Ideas/` folder and anything cloud sessions saved since) as deleted: bring each back with `git checkout -- <file>`. If the vault already has its own file with one of those names, keep the vault's copy and tell the owner.
4. **Check what would be uploaded**, before anything leaves the PC:
   - Files over 100 MB: GitHub refuses them. Tell the owner, and add them to `.gitignore` or move them out.
   - Plugin settings that hold keys: search `.obsidian\plugins\*\data.json` for names like `apiKey`, `token`, `secret` or `password`. Add any such file to `.gitignore` and tell the owner which plugin it was.
   - If the whole vault is over about 1 GB, tell the owner before uploading.
   - `git add -A`, then read `git status`: no `workspace.json`, no key files, nothing that looks out of place.
5. **Upload.** `git commit -m "Vault: first upload from the PC"`, then `git push -u origin main`. If Git wants a name and email first, set them for this repo only (`git config user.name` and `git config user.email`): ask the owner, or use the noreply address shown at github.com/settings/emails. The first push opens the GitHub sign-in window for the owner.
6. **Obsidian Git plugin**, which the owner turns on in Obsidian: Settings → Community plugins → turn on community plugins if asked → Browse → search "Git" (by Vinzent03) → Install → Enable. In its settings: "Auto commit-and-sync interval" 5 minutes, "Auto pull interval" 5 minutes, and "Pull on startup" on. The names can differ a little between versions.
7. **Test both ways.** The owner makes a note called "Sync test" in Obsidian and runs "Git: Commit-and-sync" from Ctrl+P; check it reached GitHub with `git fetch` and `git log origin/main -1`. Then the owner asks a cloud Claude session to add a line to that note; within about 5 minutes it should appear in Obsidian.
8. When you finish, update the Status above and commit it to this repo's `main`. If you can't, tell the owner what changed instead.

## Also in the Claude desktop app (optional)

For desktop chats that read the vault folder directly, without waiting for a sync: Claude desktop app → Settings → Extensions (or Settings → Desktop app → Extensions → Manage) → install Filesystem → add the vault folder → quit Claude from the tray and reopen it.

## Good to know

- If a note is edited in Obsidian and in a cloud session within the same few minutes, Git reports a conflict. Obsidian Git shows it in Obsidian; a cloud session keeps both versions' text and tells the owner.
- The "MCP Tools" Obsidian plugin that many older guides use was archived in May 2026, so don't build on it.

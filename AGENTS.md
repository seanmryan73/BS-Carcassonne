# BS-Carcassonne — Agent Context

TillyTally — unofficial score tracker for the Carcassonne board game. Progressive Web App: installable on iOS/Android/desktop, works offline. Hosted on GitHub Pages. Plain HTML/CSS/JS, no build step, no npm, no framework.

> **Agent context. Do this first, whichever AI tool you are.** Before any other work, open every file
> listed under *Read at session start* with your file-read tool. They are **not** loaded automatically.
> If one cannot be read, tell the user instead of carrying on without it.
> The *Read before you…* table is read on demand: open the named note when your task matches the row,
> before you change anything in that area.

## Read at session start

- `c:\_repos\Obsidian\Notes\Claude\Reference\Core-Rules.md`
- `c:\_repos\Obsidian\Notes\Claude\Reference\Core-Rules-Web.md`
- `c:\_repos\Obsidian\Notes\Claude\Projects\BS-Carcassonne Claude Context.md`

## Read before you…

| Before you… | Read (path under `c:\_repos\Obsidian\Notes\Claude\`) |
|---|---|
| create a source file or script, or set a version | `Reference/Author-Version-Standards.md` |
| change any JS, CSS, the service worker or state handling | `Reference/VanillaJS-PWA-Patterns.md` |
| change the icon | `Reference/App-Icon-Standards.md` |
| touch CI or Pages deployment | `Reference/GitHub-Actions-Patterns.md` |

## Critical constraints

- **No build step** — files are served as-is from GitHub Pages. Do not add npm, webpack, TypeScript, Vite, or any bundler.
- **Vanilla JS only** — no React, Vue, Angular, or external JS libraries.
- **Service worker cache version must be bumped** — when any cached asset changes, increment the cache name in `sw.js` (currently `carc-v23`). Forgetting this causes stale assets for installed PWA users. On a substantive change also bump `APP_VERSION` (top of `app.js`, `YYYY.MMDD.N` since 2026.1229.0, checked by CI), the one source for the version shown at the bottom of the setup screen.
- **`dispatch(type, payload)` pattern** — all state changes go through `dispatch` → mutate `state` → `saveState()` → `render()`. Do not mutate state directly. Exception: the setup screen (`renderSetup`, player roster edits) intentionally bypasses `dispatch()` — direct mutation + `saveState()` + `render()` — and the name-input listener skips `render()` entirely to preserve focus while typing. Don't "fix" either into the dispatch pattern.
- **Phone-first (Sean, 2026-12-29: "this is primarily for a phone")** — it is used in portrait on a phone at the table. Design and check every change at phone sizes first (320, 375 and 390 px wide; 2, 6 and 8 players): no sideways scroll, touch targets 44px or more, `env(safe-area-inset-*)` padding on anything pinned to an edge, and text that fits a third of a 320px screen. Viewport has `user-scalable=no`. A desktop layout is never a reason to make the phone one worse.
- **Scorecard cards are sized from the grid** — `.score-grid` is a size container and the card text uses `cqh`/`cqw` divided by `--rows` (set in `renderScoreboard`), so 2 to 8 players fit the same half of any phone screen. Each `font-size` has a plain fallback line before it for browsers without container queries. Don't give cards fixed pixel heights.
- **Gap to the leader** (Sean, 2026-12-29) — every trailing card shows a small `−N` (`.card-gap`, from `pointsBehind`) under the total; the leader and anyone tied for the lead show none, but the empty line keeps its height so the scores line up. Highest score leads (Carcassonne has no low-score mode); "Other" can be negative, which works.
- **DarkRoom theme** — the colours in `:root` of `style.css` are the vault's DarkRoom palette (`Reference/Theme-Palettes-and-Templates.md`), the same values as seanmryan73.github.io. Use the variables, never a new hex. The sage `--primary` is for fills with `--on-accent` text and outlines only; accent-coloured text uses `--accent-text`.
- **The icon comes from `scripts/make-icons.mjs`** (plain Node, no packages), per the vault's `App-Icon-Standards.md` (AA pictogram, 4x4 supersampling). The ribbon is flush on the top and right edges, `max(1, round(size/16))` thick, like Sean's other app icons, not inset (Sean, 2026-12-29: an iPhone's rounded corners trim its ends a little). It is DarkRoom's aqua `#2dd4bf` (Sean) and the castle its 180° complement `#d42d42`; the pennant is aqua too, and the castle has a grinning face (eyes in the towers, a toothy smile in the wall, aqua eyebrows and lips; Sean, 2026-12-29). Never edit the PNGs or `icon.svg` by hand; after a change bump the `?v=` on the icon links and the cache, and copy `icon.svg` to seanmryan73.github.io `figures/tillytally/icon.svg`.
- **Player colours are text** — `PLAYER_COLORS` are drawn as text on `--surface` and `--bg`, so each new one needs 4.5:1 on `#404040` and must stay clearly apart from the rest. `OLD_PLAYER_COLORS` maps saved light-theme colours to the new ones in `loadState()`; never reorder either list.
- **Never `preventDefault()` on `touchend`** (e.g. a "double-tap zoom" guard) — on Android it cancels the click and silently drops fast taps. `touch-action: manipulation` in `style.css` already blocks double-tap zoom.

## Working rules

- Follow VanillaJS-PWA-Patterns.md unless the project note documents a deliberate exception.
- Prefer minimal, targeted edits.
- State is persisted to `localStorage` key `carc_game`; full DOM re-render on each dispatch.

## After this session

Run **`/wrapup`** (`c:\_repos\Obsidian\Notes\Claude\Skills\wrapup\SKILL.md`). It is the procedure; this section only adds to it. This repo's project note: `Projects/BS-Carcassonne Claude Context.md`.

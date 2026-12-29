# TillyTally — Unofficial Scoring for Carcassonne
![CI](https://github.com/seanmryan73/BS-Carcassonne/actions/workflows/ci.yml/badge.svg)

A score tracker for the Carcassonne board game, made for your phone at the table. It runs in the
browser, works offline, and can be added to the home screen on iPhone and Android.

**Live:** https://seanmryan73.github.io/BS-Carcassonne/

---

## Made for phones

TillyTally is built phone-first: it is used in portrait on a phone held at the table, and that is
the screen every change is designed and checked for. A desktop browser works, but it is not the
target.

- Portrait only, from a small phone (320 px wide) up; nothing scrolls sideways.
- Buttons are big enough for a thumb (44 px or more).
- Pinned and full-screen parts stay clear of the notch and the home bar.
- Zoom is turned off so a quick double tap never zooms the page.

## Features

- **2 to 8 players** from a saved roster: turn each player on or off, rename them, pick their color,
  and add or remove guests. The roster is kept between games.
- **Scorecard with gaps to the leader:** each player's card shows their total, and every player
  behind the leader also shows a small number under it for how far behind they are (for example
  **−10**). The leader, and anyone tied for the lead, shows none. It updates with every score.
- **Full Carcassonne scoring:** City, Road, Monastery (several at once), Farm, Pig Farm, and Other
  for anything else.
- **Expansions:** Cathedral (cities), Inn (roads) and Pig Farm scoring.
- **Score sheet:** a step-by-step sheet for each score, with "Same as Last" to repeat the last one.
- **Score log:** every score with when it was made; edit or delete any entry, or Undo the last one.
- **Dice roller and Bridge Randomizer** on the setup screen (the dice also from the scoreboard).
- **Keeps the screen on** during a game where the phone allows it.
- **Game over** screen with final rankings and a breakdown per player.
- **Nothing is lost on refresh:** the game and roster are saved in the browser (`localStorage`).
- **Offline and installable:** the service worker caches the app; add it to your home screen.

## Look

The app uses the **DarkRoom** theme from the BagPipes palettes (the same colors as the BagPipes
website): mid-grey surfaces, a sage accent and pale highlight colors. The eight player colors were
picked to stay apart from each other and to be readable as text on DarkRoom (at least 4.5:1).
Games saved with the older light-theme colors switch to the new ones when the app opens.

---

## Scoring Reference

| Feature | Points |
|---------|--------|
| City (complete) | 2 per tile + 2 per pennant |
| City (incomplete) | 1 per tile |
| City + Cathedral (complete) | 3 per tile + 3 per pennant |
| City + Cathedral (incomplete) | 0 |
| Road | 1 per tile |
| Road + Inn (complete) | 2 per tile |
| Road + Inn (incomplete) | 0 |
| Monastery (complete) | 9 |
| Monastery (incomplete) | 1 + surrounding tiles |
| Farm | 3 per completed city |
| Pig Farm | 4 per completed city |

---

## Tech Stack

| | |
|-|-|
| Language | Vanilla JavaScript (ES2020) |
| Styling | Plain CSS |
| PWA | Web App Manifest + Service Worker |
| Hosting | GitHub Pages |
| Build step | None |

No npm, no framework, no bundler. Edit files directly and push; GitHub Pages serves them as-is.

---

## Development

Clone and open `index.html` in a browser, or serve locally:

```powershell
# Python (any machine with Python 3)
python -m http.server 8080
# then open http://localhost:8080
```

Check every change at a phone size first: in the browser's device toolbar, try a small phone
(375 × 667) and a large one (390 × 844), with 2, 6 and 8 players. Then try it on a real phone.

### Version

The version is the `APP_VERSION` constant at the top of `app.js`, in the `YYYY.MMDD.N` form
(`2026.1229.0`, then `2026.1229.1` for a second release that day). The setup screen shows it at the
bottom, read from that same constant, so there is only one place to change. CI checks its shape.

### Service worker cache

When any cached file changes, bump the `CACHE` constant in `sw.js` so returning users get the new
files:

```js
// sw.js
const CACHE = 'carc-v23';  // ← increment this
```

### The icon

The icon is a red castle with two towers and an aqua pennant, grinning with a toothy smile, aqua eyebrows and aqua lips, on near-black with an aqua
ribbon along the top and right edges like every BagPipes app icon (vault `App-Icon-Standards.md`):
the aqua is DarkRoom's, and the castle is its opposite colour. `scripts/make-icons.mjs` draws it and writes every icon file, so never edit them
by hand:

```powershell
node scripts/make-icons.mjs
```

| File | Size | Used for |
|------|------|----------|
| `icons/apple-touch-icon.png` | 180 | iPhone and iPad home screen |
| `icons/icon-192.png`, `icons/icon-512.png` | 192, 512 | Android, Windows and other installs |
| `icons/icon-maskable-512.png` | 512 | Android, which crops it to its own shape |
| `icons/favicon-48.png`, `icon.svg` | 48, any | browser tab |

When the icon changes, also bump the `?v=` on the icon links in `index.html` and the service worker
cache, and copy `icon.svg` to the BagPipes site (`figures/tillytally/icon.svg`). An iPhone keeps the
old home-screen icon until the shortcut is removed and added again.

---

## Deploy

Push to `main` and GitHub Pages picks it up automatically (no CI required).

**Author:** Sean Ryan · **Company:** BagPipes · **Questions or problems:** [GitHub Issues](https://github.com/seanmryan73/BS-Carcassonne/issues)

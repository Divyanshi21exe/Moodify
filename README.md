# Moodify — Swipe. Discover. Listen.

Moodify is a front-end-only music discovery web application built with **React 18**, **Vite**, and a **minimal editorial** CSS design system. Users listen to 30-second song previews and swipe right (keep) or left (pass) through 15 records. At the end of the session, Moodify prints a cream-paper **Taste Receipt** with a personalized listener stamp and **8 to 10 explainable recommendations** with a human-readable `"Because..."` reason for each track.

> Built as a clean, well-commented **BCA Final-Year Project** with zero backend, database, or external AI service dependencies.

---

## Style & Themes

Moodify uses a calm, spacious editorial layout built with solid theme colours, `1px` structural lines, and zero gradients except the vinyl record grooves (`repeating-radial-gradient`):

- **Two Colour Themes** (toggled via the top-right switch):
  - **Burgundy (Default)**: Deep wine canvas (`#12060a`), warm ivory ink (`#f7e6e3`), muted rose (`#c6a3a0`), subtle rules (`#5e2330`), and dark surface (`#2b0f16`).
  - **Midnight**: Deep navy canvas (`#080b14`), cool starlight ink (`#e6ecff`), slate muted (`#9aa6c7`), navy rules (`#2c3a63`), and surface (`#131a2e`).
- **Per-Genre Accents**: Each song's genre dynamically tints the genre label, progress fill, `KEEP` button, and selected reason chips (`Pop` `#ff6f8a`, `Indie` `#a9c7a0`, `Bollywood` `#ffb347`, `Rock` `#ff7a45`, `Jazz` `#4fd9c9`, `Hip-Hop` `#e8c547`, `Electronic` `#b6e24a`, `Lo-fi / Chill` `#b7a6e0`, `R&B` `#e08fb0`, `Acoustic / Classical` `#efe4cf`).
- **Editorial Typography**: `Playfair Display` (titles & wordmark, with italic accents), `Inter` (UI & artist labels), and `IBM Plex Mono` (track counters, receipts, and metadata).
- **Spinning Vinyl Motif**: A `340px` vinyl disc sits behind the `420px` square artwork, sliding out to the right and spinning while audio plays, then sliding back and stopping when paused (with a faint spinning vinyl emblem on the Welcome screen and favicon).
- **Receipt-Style Taste Summary**: A slightly tilted (`-1.5deg`) cream-paper (`#efe4cf`) **Taste Receipt** with dark ink (`#1c130d`), dashed `10px` bottom edge, top 3 genre bars, top vibes, and a rotated red persona stamp (`YOU ARE: ...`).

---

## Features

- **Tactile Sleeve Drag & Keyboard Controls**: Custom Pointer Events drag/tilt physics (`useSwipe`) on the square cover artwork with mono `KEEP` / `PASS` cues, spring-back on short drags, fly-off animations, and full keyboard support (`←` Pass, `→` Keep, `Space` Play/Pause, `Z`/`Backspace` Undo).
- **Single Shared Audio Preview Engine**: Custom `useAudioPreview` hook wrapping one `HTMLAudioElement` — ensures only one 30-second preview plays at a time, stops on swipe or screen change, handles browser autoplay policies gracefully (`Tap to play`), and auto-pauses on tab hide / window blur.
- **Adaptive 15-Song Discovery Queue**: First 6 songs maximize genre diversity; songs 7–15 blend ~60% personalized similarity with ~40% genre exploration, selecting only tracks whose artwork and audio preview have resolved.
- **Multi-Step Undo**: Revert swipes across multiple steps; the previous artwork animates back in from the side it left and the adaptive queue recomputes.
- **Zero-Shift Reason Chips**: Optional 3-second row of six outlined chips (`Vocals`, `Beat`, `Mood`, `Lyrics`, `Artist`, `Melody`) in a reserved slot under the controls so the layout never shifts, plus a scrollable `KEPT` thumbnail strip.
- **Receipt Export (`html-to-image`)**: `"Save my card"` exports the Taste Receipt element as a crisp PNG (with `skipFonts` and Canvas text-only fallbacks).
- **Live iTunes Search API Integration**: Curated ~60-song catalogue (international + Indian/Bollywood) resolved lazily in batches with `sessionStorage` caching and `prefers-reduced-motion` accessibility support.

---

## Tech Stack

- **React 18** + **Vite** (JavaScript, no TypeScript)
- **Plain CSS** with CSS Variables (no Tailwind, no UI libraries)
- **HTML Audio API** (`HTMLAudioElement`)
- **Pointer Events API** + CSS `transform`
- **html-to-image** for PNG Taste Receipt export
- **Vitest** for unit testing recommendation & queue logic
- **iTunes Search API** (no API key required)

---

## Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Build for production
npm run build

# 4. Run unit tests
npm test
```

## Deploying to Netlify / Vercel

Moodify is a pure static Vite + React SPA (`package.json` uses standard dependencies with no machine-specific overrides) and builds out-of-the-box on **Netlify**, **Vercel**, **GitHub Pages**, or any static host:

- **Framework Preset:** Vite
- **Install Command:** `npm install` (or `npm ci`)
- **Build Command:** `npm run build`
- **Publish / Output Directory:** `dist`
- **Environment Variables:** None required (uses the public iTunes Search API client-side).

> **Troubleshooting locked-down Windows hosts:** If your local Windows machine enforces Windows Defender Application Control (WDAC) blocking unsigned native `.node` binaries (such as `@rollup/rollup-win32-x64-msvc`), run `npm install rollup@npm:@rollup/wasm-node --no-save` locally without changing `package.json`.

---

## Screenshots

| Welcome Screen | Swipe & Spinning Vinyl |
| :---: | :---: |
| ![Moodify Welcome Screen](docs/screenshots/welcome.png) | ![Moodify Swipe Screen](docs/screenshots/swipe.png) |

| Reason Chips & Kept Strip | Taste Receipt & Recommendations |
| :---: | :---: |
| ![Moodify Reason Chips](docs/screenshots/reason-sheet.png) | ![Moodify Results Screen](docs/screenshots/results.png) |

---

## Folder Structure

```text
moodify/
├── index.html
├── package.json
├── vite.config.js
├── docs/
│   └── screenshots/
│       ├── welcome.png
│       ├── swipe.png
│       ├── reason-sheet.png
│       └── results.png
└── src/
    ├── main.jsx                  # App bootstrap & stylesheet imports
    ├── App.jsx                   # Session useReducer state, theme toggle & flow
    ├── data/
    │   └── catalogue.js          # ~60 curated songs across 10 genres
    ├── services/
    │   └── itunes.js             # Batched iTunes Search API + sessionStorage cache
    ├── hooks/
    │   ├── useAudioPreview.js    # Single shared HTMLAudioElement hook
    │   ├── useSwipe.js           # Pointer Events swipe gesture & spring physics
    │   └── useKeyboardShortcuts.js
    ├── logic/
    │   ├── recommend.js          # Two-stage hybrid recommendation engine
    │   ├── queue.js              # Adaptive 15-song queue (diversity + 60/40 blend)
    │   ├── tasteProfile.js       # Top genres, tags, artists & 1-sentence summary
    │   ├── displayHelpers.js     # Per-genre accents & editorial persona map
    │   └── recommend.test.js     # Vitest unit tests
    ├── components/
    │   ├── Welcome.jsx           # Editorial 3-line headline & spinning vinyl
    │   ├── SwipeScreen.jsx       # Two-column swipe experience
    │   ├── CardStack.jsx         # Artwork drag target & sliding vinyl disc
    │   ├── ActionBar.jsx         # Undo, Pass, Keep & Play/Pause controls
    │   ├── ReasonSheet.jsx       # Non-shifting 3-second reason chips
    │   ├── Results.jsx           # Two-column results & PNG receipt export
    │   ├── TasteProfile.jsx      # Cream-paper Taste Receipt & persona stamp
    │   ├── RecommendationCard.jsx# 1px-ruled track row with spinning overlay
    │   ├── Loader.jsx            # Loading the crate state
    │   └── ErrorState.jsx        # Retryable error message
    └── styles/
        ├── variables.css         # Burgundy & Midnight tokens, typography
        ├── animations.css        # Vinyl spin, fade-ins & reduced-motion rules
        └── screens.css           # Responsive editorial layout (375px–1440px)
```

---

## How the Recommendation Algorithm Works

Moodify uses a transparent, explainable **two-stage hybrid scoring pipeline** (`src/logic/recommend.js`) with zero external AI calls:

```text
  Liked Songs + Reason Chips            Unrated Candidate Songs
            │                                      │
            ▼                                      ▼
  ┌─────────────────────────┐          ┌─────────────────────────┐
  │ Stage 1: Signal Weights │          │ Stage 2: Vector Cosine  │
  │  • Genre match:   +3    │          │  • Binary Genre + Tag   │
  │  • Artist match:  +4    │          │    feature vectors      │
  │  • Tag match:     +2    │          │  • Cosine similarity vs │
  │  • Reason bonus: +1.5   │          │    average liked vector │
  │  • Repeated dislike     │          └────────────┬────────────┘
  │    penalty (2+ only)    │                       │
  └────────────┬────────────┘                       │
               │   60% Normalized Stage 1           │ 40% Cosine
               └──────────────────┬─────────────────┘
                                  ▼
                    Blend, Cap Max 3 / Artist,
                  & Generate "Because..." Reason
```

- **Edge cases**:
  - **0 likes**: Displays `"You were tough to please!"` and returns a diverse cross-genre popular mix.
  - **All liked**: Caps recommendations to at most 2 per genre for balanced variety.
  - **Single dislike**: Never eliminates a whole genre or artist; penalties apply only when an artist or tag pair is disliked 2+ times.

---

## iTunes API Usage & Attribution

- Endpoint used: `https://itunes.apple.com/search?term=<title+artist>&media=music&entity=song&limit=1`
- Artwork URLs are upgraded from `100x100` to `600x600` for sharp display.
- Results are fetched in small paced batches and cached in `sessionStorage` to respect rate limits.
- *Previews and artwork courtesy of Apple iTunes. For educational use.*

---

## Known Limitations

- **Catalogue size**: Limited to ~60 curated songs resolved via public iTunes search; regional availability of certain previews may vary.
- **Session-only memory**: Taste receipts are not saved across browser sessions (no backend/database by design).
- **30-second previews**: Full tracks cannot be streamed through the free iTunes Search API.

## Future Scope

- Backend persistence & user accounts (save taste receipts and playlists over time).
- Expanded catalogue via Spotify / Apple Music OAuth integrations.
- Semantic audio/lyric embeddings for deeper mood matching.
- Natural-language mood prompts (e.g., *"late-night indie drive"*).

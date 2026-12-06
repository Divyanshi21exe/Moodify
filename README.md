# Moodify — Swipe. Discover. Listen.

Moodify is a front-end-only music discovery web application built with **React 18**, **Vite**, and **Glassmorphism CSS**. Users listen to 30-second song previews and swipe right (like) or left (dislike) through 15 songs. After the swipe session, Moodify builds an interactive **Taste Profile** and generates **8 to 10 explainable recommendations** with a human-readable `"Because..."` reason for each track.

> Built as a clean, well-commented **BCA Final-Year Project** with zero backend, database, or external AI service dependencies.

---

## Features

- **Glassmorphism UI**: Animated deep-gradient backdrop with blurred floating orbs, frosted glass cards (`backdrop-filter`), `@supports` fallback for older browsers, dynamic album-art blurred ambience while playing, and `prefers-reduced-motion` support.
- **Tactile Swipe Gestures & Keyboard Controls**: Custom Pointer Events drag/tilt physics (`useSwipe`) with `LIKE` / `NOPE` glass stamps, spring-back on short drags, fly-off animations, and full keyboard support (`←` Dislike, `→` Like, `Space` Play/Pause, `Z`/`Backspace` Undo).
- **Single Shared Audio Preview Engine**: Custom `useAudioPreview` hook wrapping one `HTMLAudioElement` — ensures only one 30-second preview plays at a time, stops on swipe or screen change, handles browser autoplay policies gracefully (`Tap to play`), and auto-pauses on tab hide / window blur.
- **Adaptive 15-Song Discovery Queue**: First 6 songs maximize genre diversity; songs 7–15 blend ~60% personalized similarity with ~40% genre exploration.
- **Multi-Step Undo**: Revert swipes across multiple steps; the previous card animates back in from the direction it left and the queue recomputes.
- **Non-Blocking "Why did you like it?" Chips**: Optional 3.5-second glass chip sheet (`Vocals`, `Beat`, `Mood`, `Lyrics`, `Artist`, `Melody`) that boosts recommendation weights and refines explanation text.
- **Live iTunes Search API Integration**: Curated ~60-song catalogue (international + Indian/Bollywood) resolved lazily in batches of 5 with `600x600` artwork and `sessionStorage` caching.

---

## Tech Stack

- **React 18** + **Vite** (JavaScript, no TypeScript)
- **Plain CSS** with CSS Variables (no Tailwind, no UI libraries)
- **HTML Audio API** (`HTMLAudioElement`)
- **Pointer Events API** + CSS `transform`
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

| Welcome Screen | Swipe Card Stack |
| :---: | :---: |
| ![Moodify Welcome Screen](docs/screenshots/welcome.png) | ![Moodify Swipe Screen](docs/screenshots/swipe.png) |

| "Why did you like it?" Sheet | Results & Taste Profile |
| :---: | :---: |
| ![Moodify Reason Sheet](docs/screenshots/reason-sheet.png) | ![Moodify Results Screen](docs/screenshots/results.png) |

---

## Folder Structure

```text
moodify/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx                  # App bootstrap & stylesheet imports
    ├── App.jsx                   # Session useReducer state & screen orchestration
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
    │   └── recommend.test.js     # Vitest unit tests
    ├── components/
    │   ├── BrandLogo.jsx
    │   ├── GlassPanel.jsx
    │   ├── Equalizer.jsx
    │   ├── Loader.jsx
    │   ├── ErrorState.jsx
    │   ├── Welcome.jsx
    │   ├── ProgressBar.jsx
    │   ├── SongCard.jsx
    │   ├── CardStack.jsx
    │   ├── ActionBar.jsx
    │   ├── ReasonSheet.jsx
    │   ├── SwipeScreen.jsx
    │   ├── TasteProfile.jsx
    │   ├── RecommendationCard.jsx
    │   └── Results.jsx
    └── styles/
        ├── variables.css         # Tokens, typography, accessibility helpers
        ├── glass.css             # Backdrop, orbs, frosted surfaces & fallbacks
        ├── animations.css        # Keyframes & prefers-reduced-motion rules
        └── screens.css           # Responsive mobile-first layouts (360px+)
```

---

## How the Recommendation Algorithm Works

Moodify uses a transparent, explainable **two-stage hybrid scoring pipeline** (`src/logic/recommend.js`) with zero external AI calls:

```text
  Liked Songs + "Why" Chips             Unrated Candidate Songs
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
- Results are fetched in batches of 5 with short delays and cached in `sessionStorage` to respect rate limits.
- *Previews and artwork courtesy of Apple iTunes. For educational use.*

---

## Known Limitations

- **Catalogue size**: Limited to ~60 curated songs resolved via public iTunes search; regional availability of certain previews may vary.
- **Session-only memory**: Taste profiles are not saved after closing the browser tab (no backend/database by design).
- **30-second previews**: Full tracks cannot be streamed through the free iTunes Search API.

## Future Scope

- Backend persistence & user accounts (save taste profiles and playlists over time).
- Expanded catalogue via Spotify / Apple Music OAuth integrations.
- Semantic audio/lyric embeddings for deeper mood matching.
- Natural-language mood prompts (e.g., *"rainy late-night indie drive"*).

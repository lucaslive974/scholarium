# Scholarium

> **Offline-first, cross-platform EPUB & PDF book reader built for dense reading, philosophy, and active study.**

[![Version](https://img.shields.io/badge/version-0.5.0--pre-blue)](#status--roadmap)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Rust](https://img.shields.io/badge/Rust-Core-000000?logo=rust&logoColor=white)](https://www.rust-lang.org/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

Scholarium combines a **Backend-Heavy Rust Core** (`scholarium-core`) with a **60fps React 19 + TypeScript MVVC** frontend running on **Tauri v2**, targeting **Desktop (Linux, Windows, macOS)** and **Mobile (Android, iOS)**.

> **Pre-Release Notice (`v0.5.0`):** Scholarium is currently in active pre-release development. Core reading, highlighting, local persistence, backups, and cloudless Google Drive sync are working; AI lookup, inline translation, and Text-to-Speech are still on the [Roadmap](#roadmap--todo).

---

## Screenshots

| Library (Dark Theme) | Library (Light Theme) |
| :---: | :---: |
| ![Library Dark](docs/assets/desktop-library-dark.png) | ![Library Light](docs/assets/desktop-library-light.png) |

| EPUB Reader (Immersive Dark) | PDF Reader (Immersive Light) |
| :---: | :---: |
| ![EPUB Reader](docs/assets/desktop-reader-epub.png) | ![PDF Reader](docs/assets/desktop-reader-pdf.png) |

| Centralized Annotations | Startup Splash |
| :---: | :---: |
| ![Annotations](docs/assets/desktop-annotations.png) | ![Splash](docs/assets/desktop-splash.png) |

_Android mobile screenshots coming soon._

---

## Key Features

- **Continuous 60fps EPUB & PDF Reading**
  - Sliding-window pagination with bidirectional prefetching, $O(1)$ page lookups, and sub-page scroll position restoration (`pageOffsetRatio`).
  - Native Rust EPUB pagination and `pdfjs-dist` on-demand `<canvas>` + transparent `TextLayer` rendering with 2D zoom gestures.
  - Auto-hiding immersive chrome, typography & theme controls (Light / Dark / Sepia), and subtle viewport chapter indicator.
- **Polymorphic Highlights & Rich Markdown Notes**
  - Multi-color highlights anchored via **CFI** (EPUB) or normalized Cartesian **BoundingBox** coordinates (PDF).
  - Assisted Markdown editor toolbar, paragraph margin note indicators, quick-edit popovers, and a dedicated studio modal.
  - Centralized Library views for browsing books, collections, tags, and all annotations across your catalog.
- **Cross-Platform Navigation & Reliable Persistence**
  - Reactive navigation history (`back`, `next`, and LIFO overlay handlers) with desktop shortcuts (`Alt + ←/→`, mouse side buttons) and native Android `OnBackPressedDispatcher` integration (with predictive back on root).
  - Automatic reading progress flush on desktop window close (`CloseRequested`) and mobile backgrounding (`visibilitychange` / `pagehide`).
- **Offline-First Storage, Backups & Cloudless Sync (BYOC)**
  - Local SQLite persistence (`rusqlite` bundled) with streaming SHA-256 `bookHash` identity for cross-device deduplication.
  - Serverless **Google Drive** sync using *Last-Write-Wins (LWW)* conflict resolution with tombstones.
  - Local, cloud, and hybrid backup/restore workflows.
- **Optional Discord Rich Presence**
  - Feature-flagged local IPC presence broadcasting book title, author, chapter, and current page.

---

## Status & Roadmap

### Roadmap / TODO (Not Yet Implemented)

- [ ] **Live BYOC LLM Lookup** ([#5](https://github.com/lucaslive974/scholarium/issues/5)) — Connect the existing `PromptBuilder` foundation to a live Bring-Your-Own-Key LLM client with settings configuration and streaming response view.
- [ ] **Simple Inline Translation** ([#4](https://github.com/lucaslive974/scholarium/issues/4)) — Quick translation action directly from text selection in `ReaderView` with target language settings.
- [ ] **Text-to-Speech (TTS) Reading Mode** ([#3](https://github.com/lucaslive974/scholarium/issues/3)) — Wire the existing `TtsSessionManager` core to native OS/platform TTS engines, playback controls, and sentence highlighting.
- [ ] **Native Table of Contents (ToC)** ([#28](https://github.com/lucaslive974/scholarium/issues/28)) — EPUB (`nav.xhtml` / `toc.ncx`) and PDF (`/Outlines`) extraction with quality heuristics to filter out auto-generated garbage outlines.
- [ ] **Rich Sanitized Semantic HTML for EPUB** ([#27](https://github.com/lucaslive974/scholarium/issues/27)) — Preserve inline emphasis, subheadings, blockquotes, lists, code blocks, tables, and figures while keeping full theme/typography control.

### Known Issues (Pre-Release)

- Desktop drag-and-drop book import reliability in `LibraryView` ([#14](https://github.com/lucaslive974/scholarium/issues/14)).
- Mobile text selection popover opening before handle adjustment finishes ([#8](https://github.com/lucaslive974/scholarium/issues/8)).
- Text selection occasionally capturing non-text layout elements when dragging across boundaries ([#7](https://github.com/lucaslive974/scholarium/issues/7)).

---

## Architecture

Scholarium follows a **Symmetric Hexagonal Architecture (Ports & Adapters)** across Rust and TypeScript:

```text
src-tauri/
├── crates/scholarium-core/   # Pure Rust domain, ports, services & SQLite/EPUB/PDF/Cloud adapters
├── plugins/android/          # Native Android Tauri plugin (system bars, OnBackPressedDispatcher)
└── src/                      # Modular Tauri v2 shell, IPC commands & feature flags
src/
├── core/                     # TypeScript domain entities, IPC/viewer ports & pure utils (LruCache, Stack, NavigationHistory)
├── adapters/                 # Tauri IPC clients, LRU cache decorator & EPUB/PDF viewer adapters
├── ui/                       # MVVC presentation layer (providers, Zustand stores, hooks, Design System @ui)
├── utils/                    # Pure DOM, selection, Markdown, coordinate & tokenizer helpers
└── test/                     # Vitest test suite mirroring src/
```

For deeper technical documentation, see [`docs/`](docs/):
- [`docs/01-PRD-OVERVIEW.md`](docs/01-PRD-OVERVIEW.md) — Product vision, tech stack, and functional requirements
- [`docs/02-ARCHITECTURE-UML.md`](docs/02-ARCHITECTURE-UML.md) — Directory layout, path aliases, and reader pagination architecture
- [`docs/03-CORE-CONTRACTS.md`](docs/03-CORE-CONTRACTS.md) — TypeScript domain entities and service/viewer ports
- [`docs/04-AGENT-WORKFLOW-AND-TDD.md`](docs/04-AGENT-WORKFLOW-AND-TDD.md) — TDD workflow, quality gates, and test matrix

---

## Getting Started

### Prerequisites

- **Node.js** 20+ and **npm**
- **Rust** (stable toolchain via `rustup`)
- **Tauri v2 system dependencies** (see [Tauri v2 Prerequisites](https://v2.tauri.app/start/prerequisites/) for Linux `webkit2gtk`, Windows WebView2, or macOS Xcode)
- **Android (optional, for mobile builds):** Android SDK, NDK, and Rust Android targets (`aarch64-linux-android`, `armv7-linux-androideabi`, `x86_64-linux-android`)

### Install Dependencies

```bash
npm install
```

### Development

```bash
# Desktop (Tauri v2 + Vite HMR)
npm run tauri dev

# Android device / emulator
npm run dev:android
```

### Quality Gate & Tests

Scholarium enforces formatting, linting (Biome + custom Tailwind token linter + `cargo clippy -D warnings`), strict typechecking, and **>= 80% test coverage** across both TypeScript (Vitest v8) and Rust (`cargo llvm-cov`):

```bash
# Run full blocking quality gate (format + lint + typecheck + test)
npm run verify

# Or run individually
npm run verify:frontend
npm run verify:backend
```

### Building Releases

```bash
# Desktop release bundle (Linux .deb / .AppImage / .rpm, etc.)
npm run tauri build

# Android release APK / AAB
npx tauri android build
```

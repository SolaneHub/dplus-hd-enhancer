# Changelog

All notable changes to **dplus-hd-enhancer** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> **Note:** The project is currently in active development. Earlier internal iterations prior to `1.2.0` were developed locally before this repository was published.

## [Unreleased]

### Added
- Published the project on GitHub under the name **`dplus-hd-enhancer`**.
- Added English project documentation: `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, and MIT `LICENSE`.
- Added GitHub community templates for bug reports, feature requests, and pull requests (`.github/`).
- Added `.gitignore` tailored for Chrome extension development and packaging artifacts.

### Changed
- Rewrote `README.md` in English with architecture overview, installation steps, permissions breakdown, roadmap, and Widevine/DRM disclaimer.

## [1.2.0] - 2026-08-25

Initial public baseline of the Manifest V3 Chrome extension.

### Added
- **Quality Lock (`MAIN` world hook)**
  - Intercepts HLS (`#EXT-X-STREAM-INF`) and DASH (`<MPD>` / `<AdaptationSet>`) manifests via both `fetch` and `XMLHttpRequest`.
  - Strips lower-resolution SD tracks to keep Disney+ playback locked to native **720p HD** (`1280×720`) or higher when available.
  - Reports favorable `navigator.connection` and `navigator.mediaCapabilities.decodingInfo` hints to discourage unnecessary adaptive-bitrate downgrades.
- **Dual-Frequency Clarity Filter**
  - Injects non-destructive multi-scale SVG unsharp mask filters (`feGaussianBlur` + `feComposite`) to enhance edges and fine detail without altering brightness, contrast, or color accuracy.
  - Includes three built-in presets (**Delicate**, **Studio HD**, **Ultra**) and a continuous custom intensity slider (`10%` – `150%`).
- **On-Screen Telemetry HUD**
  - Real-time overlay displaying stream resolution, display resolution, buffer health (seconds), quality badge (`SD` / `720p HD` / `1080p FHD`), and active filter state.
  - Communicates playback stats from `content/page-hook.js` to `content/content.js` via `window.postMessage`.
- **Extension Popup & Settings Sync**
  - Controls for quality lock, clarity filter presets/slider, HUD visibility, and language selection.
  - Persists and synchronizes user preferences via `chrome.storage.sync`.
- **Internationalization (13 Languages)**
  - Automatic browser language detection with manual override across Italian, English, Chinese, Hindi, Spanish, French, Arabic, Bengali, Portuguese, Russian, Urdu, Indonesian, and German (`content/i18n.js` and `_locales/`).

### Security & Privacy
- Scoped permissions strictly to `storage`, `activeTab`, and `*://*.disneyplus.com/*`.
- No analytics, external requests, or DRM-bypass functionality.

[Unreleased]: https://github.com/SolaneHub/dplus-hd-enhancer/compare/23ded5d...HEAD
[1.2.0]: https://github.com/SolaneHub/dplus-hd-enhancer/tree/23ded5d

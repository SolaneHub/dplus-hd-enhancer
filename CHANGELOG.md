# Changelog

All notable changes to **dplus-hd-enhancer** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-12-19

### Added
- Published the project on GitHub under the name **`dplus-hd-enhancer`**.
- Full English documentation (`README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, MIT `LICENSE`).
- GitHub templates for bug reports, feature requests, and pull requests (`.github/`).
- `.gitignore` tailored for Chrome extension development and packaging.
- 13-language localization with automatic browser language detection and manual override (`content/i18n.js` and `_locales/`).
- Continuous custom intensity slider (`10%` – `150%`) alongside the three clarity filter presets (**Delicate**, **Studio HD**, **Ultra**).

### Changed
- Improved live HUD layout and real-time badge indicators (`SD` / `720p HD` / `1080p FHD`).
- Updated popup UI with instant settings synchronization and language switching.

## [1.1.0] - 2026-08-25

### Added
- **DASH Manifest Filtering**: Extended playlist filtering in `content/page-hook.js` to support `<MPD>` / `<AdaptationSet>` XML manifests in addition to HLS.
- **Dual-Frequency SVG Clarity Filter**: Multi-scale unsharp mask (`feGaussianBlur` + `feComposite`) to enhance edges and fine detail without altering brightness, contrast, or color accuracy.
- **On-Screen Telemetry HUD**: Overlay showing stream resolution, display resolution, buffer health (seconds), and active filter status.
- **Settings Sync**: Persisted user preferences across sessions using `chrome.storage.sync`.
- **Playback Hints**: Added `navigator.connection` and `navigator.mediaCapabilities.decodingInfo` hints to reduce unnecessary adaptive-bitrate downgrades.

### Changed
- Separated `MAIN` world hook (`content/page-hook.js`) from the isolated content script (`content/content.js`) using `window.postMessage` for stats and config updates.

## [1.0.0] - 2026-08-18

### Added
- Initial **Manifest V3** Chrome extension release.
- **HLS Master Playlist Filtering**: Intercepted `fetch` and `XMLHttpRequest` calls on `*://*.disneyplus.com/*` to strip lower-resolution SD tracks (`#EXT-X-STREAM-INF`) and keep playback locked to native **720p HD**.
- Basic popup interface to toggle quality locking on and off.
- Minimal permission model (`storage`, `activeTab`, `*://*.disneyplus.com/*`) with no external requests or analytics.

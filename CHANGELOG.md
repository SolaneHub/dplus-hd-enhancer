# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial GitHub repository setup under the name `dplus-hd-enhancer`.
- Comprehensive English documentation (`README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, `LICENSE`).
- GitHub issue and pull request templates.
- `.gitignore` configured for Chrome extension development.

## [1.2.0] - 2026-08-25

### Added
- Native 720p HD manifest filtering for both HLS (`#EXT-X-STREAM-INF`) and DASH (`<MPD>` / `<AdaptationSet>`).
- `fetch` and `XMLHttpRequest` interception in `MAIN` world (`content/page-hook.js`).
- `navigator.connection` and `navigator.mediaCapabilities.decodingInfo` hints to reduce unnecessary adaptive quality drops.
- Dual-frequency SVG clarity filter with presets (`low`, `medium`, `high`) and custom slider (`10%` – `150%`).
- Live on-screen telemetry HUD displaying stream resolution, display resolution, buffer health, quality badge, and filter status.
- Popup UI with real-time playback status, toggles, and synced settings via `chrome.storage.sync`.
- Full 13-language localization with automatic browser language detection (`content/i18n.js` and `_locales/`).

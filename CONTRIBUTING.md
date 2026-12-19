# Contributing to dplus-hd-enhancer

Thank you for your interest in contributing! This project is in active development, and help with bug fixes, stream-filtering edge cases, translations, documentation, and testing is very welcome.

## Development Setup

1. Fork the repository and clone your fork locally:
   ```bash
   git clone https://github.com/<your-username>/dplus-hd-enhancer.git
   cd dplus-hd-enhancer
   ```
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the repository root folder.
5. After editing files:
   - Reload the extension card in `chrome://extensions/`.
   - Refresh your Disney+ tab so updated content scripts and `page-hook.js` are re-injected.

## Making Changes

- Create a focused branch from `main` (e.g., `fix/dash-filter-empty-set` or `feat/hud-shortcut`).
- Keep changes minimal and consistent with existing vanilla HTML/CSS/JS conventions.
- Do **not** add external network calls, analytics, or DRM-bypass code.
- If you add or change user-facing strings, update the corresponding entries in `content/i18n.js` (and `_locales/` if the manifest metadata changes).
- Note that `manifest.json` must remain valid Manifest V3.

## Submitting a Pull Request

1. Verify your changes work on `https://www.disneyplus.com/` with both the popup and HUD overlay.
2. Check the browser DevTools Console on Disney+ and the extension popup inspector for errors.
3. Open a pull request describing:
   - What changed and why
   - How you tested it (Chrome version, OS, sample resolution/behavior)
   - Screenshots if the UI changed

## Reporting Issues

Use the GitHub issue templates for bug reports and feature requests. When reporting a playback issue, please include your OS, Chrome version, extension version, and whether the HUD shows `SD`, `720p HD`, or `1080p FHD`.

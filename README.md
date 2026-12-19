# dplus-hd-enhancer

> **Status: Active Development (`v1.2.0`)** — Functional Chrome extension (Manifest V3) currently evolving with planned improvements, testing, and packaging.

**dplus-hd-enhancer** is a lightweight Google Chrome extension designed to keep **Disney+ playback locked at native 720p HD** on Windows, prevent automatic downscaling to 480p SD, apply a non-destructive dual-frequency clarity filter, and display a real-time playback telemetry HUD.

---

## Why This Exists

On Google Chrome for Windows, Widevine L3 DRM limitations often cause Disney+ to fall back to **480p SD (`854×480`)** even on fast connections and HD displays.

**dplus-hd-enhancer** works around this on the client side without touching DRM:

1. **Manifest Filtering (HLS & DASH)**: Intercepts master playlists (`fetch` and `XMLHttpRequest`) in the page context and strips lower-resolution SD tracks so the player selects native **720p HD (`1280×720`)** at the highest available bitrate (or higher when the stream permits).
2. **Media & Network Hints**: Reports favorable `navigator.connection` and `navigator.mediaCapabilities.decodingInfo` values to reduce unnecessary adaptive-bitrate downgrades.
3. **Dual-Frequency SVG Clarity Filter**: Applies a multi-scale unsharp mask (`feGaussianBlur` + `feComposite`) to enhance fine detail and edges without shifting contrast, brightness, or color accuracy.
4. **Live Telemetry HUD**: Shows stream resolution, display resolution, buffer health (in seconds), quality badge, and active filter state right over the player.
5. **13-Language i18n**: Supports automatic browser language detection plus manual switching via the popup.

> **Disclaimer**: This extension does **not** bypass DRM or Widevine restrictions. It only prevents unnecessary adaptive quality drops within the resolutions already authorized for your browser and account. This project is not affiliated with, endorsed by, or sponsored by Disney+ or The Walt Disney Company.

---

## Features

- **Force 720p HD Native** toggle (HLS `#EXT-X-STREAM-INF` & DASH `<MPD>` / `<AdaptationSet>` filtering)
- **Detail Enhancer** with three presets (**Delicate**, **Studio HD**, **Ultra**) and a continuous custom intensity slider (`10%` – `150%`)
- **On-screen HUD overlay** with live resolution badge (`SD` / `720p HD` / `1080p FHD`), stream vs. display size, buffer seconds, and filter status
- **Persistent settings** synced via `chrome.storage.sync`
- **Manifest V3** architecture with minimal permissions (`storage`, `activeTab`, `*://*.disneyplus.com/*`)
- **Internationalization (13 languages)**: Auto, Italiano, English, 中文, हिन्दी, Español, Français, العربية, বাংলা, Português, Русский, اردو, Indonesia, Deutsch

---

## Installation (Load Unpacked)

Until a Chrome Web Store release is available, you can install the extension locally in developer mode:

1. Clone or download this repository:
   ```bash
   git clone https://github.com/SolaneHub/dplus-hd-enhancer.git
   ```
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** (top-left button).
5. Select the cloned `dplus-hd-enhancer` folder.
6. Pin the extension icon from the Chrome toolbar puzzle menu.

---

## Project Structure

```text
dplus-hd-enhancer/
├── manifest.json            # Chrome Extension Manifest V3 configuration
├── content/
│   ├── page-hook.js         # MAIN-world hook: HLS/DASH filter, API hints, video telemetry
│   ├── content.js           # Isolated-world script: SVG filters, HUD overlay, config sync
│   ├── enhancer.css         # Styles for video enhancement classes and HUD overlay
│   └── i18n.js              # Runtime UI & HUD translations (13 languages)
├── popup/
│   ├── popup.html           # Extension popup markup
│   ├── popup.css            # Popup styling
│   └── popup.js             # Popup state controller & live stats binding
├── icons/                   # Extension icons (16, 48, 128 px)
├── _locales/                # Chrome extension store/manifest locale messages
├── CHANGELOG.md             # Release history
├── CONTRIBUTING.md          # Contribution guide
├── SECURITY.md              # Security & privacy policy
└── LICENSE                  # MIT License
```

---

## How It Works

```text
┌──────────────────────────┐       postMessage        ┌──────────────────────────┐
│  content/page-hook.js    │ ───────────────────────► │  content/content.js      │
│  (MAIN world)            │  DPLUS_ENHANCER_STATS    │  (Isolated world)        │
│                          │ ◄─────────────────────── │                          │
│  • fetch / XHR hooks     │  DPLUS_ENHANCER_CONFIG   │  • SVG clarity filters   │
│  • HLS & DASH filtering  │                          │  • On-screen HUD overlay │
│  • Network/Media hints   │                          │  • chrome.storage.sync   │
│  • Video stats polling   │                          │                          │
└──────────────────────────┘                          └────────────▲─────────────┘
                                                                   │ runtime messages
                                                      ┌────────────▼─────────────┐
                                                      │  popup/popup.js          │
                                                      │  • Controls & presets    │
                                                      │  • Language selector     │
                                                      │  • Live playback status  │
                                                      └──────────────────────────┘
```

---

## Roadmap

- [x] Manifest V3 base extension
- [x] HLS & DASH manifest filtering for 720p HD lock
- [x] Dual-frequency SVG sharpening with presets & custom slider
- [x] Real-time telemetry HUD overlay
- [x] 13-language localization with auto-detection
- [ ] Unify extension display name across `manifest.json`, `_locales/`, and popup UI
- [ ] Keyboard shortcut to toggle the HUD overlay quickly
- [ ] Automated linting / manifest validation workflow (GitHub Actions)
- [ ] Unit tests for HLS & DASH manifest filtering edge cases
- [ ] Handle dynamic SPA navigation and newly mounted `<video>` elements cleanly
- [ ] Prepare assets & documentation for Chrome Web Store submission

---

## Permissions & Privacy

- **`storage`**: Saves your preferences (quality lock, filter preset, intensity, HUD visibility, language) using `chrome.storage.sync`.
- **`activeTab`**: Allows the popup to read playback stats and apply settings to the active Disney+ tab.
- **`*://*.disneyplus.com/*`**: Limits all scripts and manifest filtering strictly to Disney+ pages.

No analytics, tracking, or external network requests are performed by this extension. See [SECURITY.md](SECURITY.md) for more details.

---

## Contributing

Contributions, bug reports, and feature requests are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request or issue.

---

## License

Released under the [MIT License](LICENSE) © 2026 **SolaneHub**.

Attribution is required: any copy, fork, or substantial portion of this software must retain the original copyright notice and permission notice from [LICENSE](LICENSE), crediting **SolaneHub** and linking back to this repository (`https://github.com/SolaneHub/dplus-hd-enhancer`).

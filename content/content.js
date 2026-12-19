/**
 * Disney+ 720p HD - Content Script with Identical Icon & Clean 720p HUD
 */

(function () {
  'use strict';

  function isExtensionValid() {
    try {
      return Boolean(chrome.runtime && chrome.runtime.id);
    } catch (e) {
      return false;
    }
  }

  function safeStorageSet(data) {
    if (!isExtensionValid()) return;
    try {
      chrome.storage.sync.set(data, () => {
        if (chrome.runtime?.lastError) {}
      });
    } catch (e) {}
  }

  // Config State
  let config = {
    language: 'auto',
    forceMaxQuality: true,
    enableEnhancer: true,
    sharpenLevel: 'medium',
    sharpenAmount: 0.75,
    showHud: true
  };

  let currentStats = null;
  let hudElement = null;

  // Helper for translated strings
  function tr(key) {
    if (typeof getI18nString === 'function') {
      return getI18nString(key, config.language || 'auto');
    }
    return key;
  }

  // 1. Load configuration from chrome.storage
  if (isExtensionValid() && chrome.storage?.sync) {
    try {
      chrome.storage.sync.get(config, (saved) => {
        if (chrome.runtime?.lastError) return;
        config = { ...config, ...saved };
        applySettings();
      });
    } catch (e) {}
  }

  // Listen for config changes from storage
  if (isExtensionValid() && chrome.storage?.onChanged) {
    try {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'sync') {
          for (const key in changes) {
            config[key] = changes[key].newValue;
          }
          applySettings();
          renderHudTexts();
        }
      });
    } catch (e) {}
  }

  // 2. Inject Multi-Scale SVG Filter Definitions
  function injectSvgFilters() {
    let svg = document.getElementById('dplus-svg-filters');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.id = 'dplus-svg-filters';
      svg.style.position = 'absolute';
      svg.style.width = '0';
      svg.style.height = '0';
      svg.style.pointerEvents = 'none';
      document.documentElement.appendChild(svg);
    }

    svg.innerHTML = `
      <defs>
        <!-- Low Sharpen: Subtle single-pass unsharp mask -->
        <filter id="dplus-filter-sharpen-low" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.6" result="blurred" />
          <feComposite in="SourceGraphic" in2="blurred" operator="arithmetic" k1="0" k2="1.4" k3="-0.4" k4="0" />
        </filter>

        <!-- Medium Sharpen: Studio Multi-Scale Detail Enhancement -->
        <filter id="dplus-filter-sharpen-med" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.45" result="fineBlur" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.0" result="edgeBlur" />
          <feComposite in="SourceGraphic" in2="fineBlur" operator="arithmetic" k1="0" k2="1.55" k3="-0.55" k4="0" result="fineEnhanced" />
          <feComposite in="fineEnhanced" in2="edgeBlur" operator="arithmetic" k1="0" k2="1.35" k3="-0.35" k4="0" />
        </filter>

        <!-- High Sharpen: Ultra Multi-Scale -->
        <filter id="dplus-filter-sharpen-high" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.45" result="fineBlur" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.1" result="edgeBlur" />
          <feComposite in="SourceGraphic" in2="fineBlur" operator="arithmetic" k1="0" k2="1.85" k3="-0.85" k4="0" result="fineEnhanced" />
          <feComposite in="fineEnhanced" in2="edgeBlur" operator="arithmetic" k1="0" k2="1.55" k3="-0.55" k4="0" />
        </filter>

        <!-- Dynamic Custom Sharpen -->
        <filter id="dplus-filter-sharpen-custom" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.45" result="fineBlur" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.05" result="edgeBlur" />
          <feComposite id="dplus-custom-comp1" in="SourceGraphic" in2="fineBlur" operator="arithmetic" k1="0" k2="1.6" k3="-0.6" k4="0" result="fineEnhanced" />
          <feComposite id="dplus-custom-comp2" in="fineEnhanced" in2="edgeBlur" operator="arithmetic" k1="0" k2="1.4" k3="-0.4" k4="0" />
        </filter>
      </defs>
    `;
  }

  function updateCustomFilterAmount(amount) {
    const comp1 = document.getElementById('dplus-custom-comp1');
    const comp2 = document.getElementById('dplus-custom-comp2');
    const val = typeof amount === 'number' ? amount : 0.75;

    const fineGain = val * 0.9;
    const edgeGain = val * 0.55;

    if (comp1) {
      comp1.setAttribute('k2', (1 + fineGain).toFixed(2));
      comp1.setAttribute('k3', (-fineGain).toFixed(2));
    }
    if (comp2) {
      comp2.setAttribute('k2', (1 + edgeGain).toFixed(2));
      comp2.setAttribute('k3', (-edgeGain).toFixed(2));
    }
  }

  // 3. Inject and Manage Clean 720p HUD Overlay with Identical Icon
  function createHud() {
    if (!document.body) return;

    const oldHud = document.getElementById('dplus-enhancer-hud');
    if (oldHud) oldHud.remove();

    hudElement = document.createElement('div');
    hudElement.id = 'dplus-enhancer-hud';
    if (!config.showHud) {
      hudElement.classList.add('dplus-hidden');
    }

    hudElement.innerHTML = `
      <div class="dplus-hud-header">
        <div class="dplus-brand">
          <div class="dplus-logo-badge">
            <svg class="dplus-logo-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" fill="url(#dplus-sparkle-grad)" />
              <path d="M6.5 4.5L7.3 7L9.8 7.8L7.3 8.6L6.5 11.1L5.7 8.6L3.2 7.8L5.7 7L6.5 4.5Z" fill="url(#dplus-sparkle-grad)" opacity="0.85" />
              <defs>
                <linearGradient id="dplus-sparkle-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#00f2fe" />
                  <stop offset="1" stop-color="#4facfe" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span class="dplus-hud-title">Disney+ 720p HD</span>
        </div>
        <span id="dplus-res-badge" class="dplus-hud-badge dplus-badge-hd">720p HD</span>
      </div>

      <div class="dplus-hud-row">
        <span id="dplus-lbl-stream" class="dplus-hud-label">${tr('hudStreamRes')}</span>
        <span id="dplus-stat-stream-res" class="dplus-hud-val">--</span>
      </div>
      <div class="dplus-hud-row">
        <span id="dplus-lbl-disp" class="dplus-hud-label">${tr('hudDispRes')}</span>
        <span id="dplus-stat-disp-res" class="dplus-hud-val">--</span>
      </div>
      <div class="dplus-hud-row">
        <span id="dplus-lbl-buf" class="dplus-hud-label">${tr('hudBuffer')}</span>
        <span id="dplus-stat-buffer" class="dplus-hud-val">--</span>
      </div>
      <div class="dplus-hud-row">
        <span id="dplus-lbl-filt" class="dplus-hud-label">${tr('hudFilter')}</span>
        <span id="dplus-stat-filter" class="dplus-hud-val">${config.enableEnhancer ? tr('hudActive') : tr('hudDisabled')}</span>
      </div>
    `;

    document.body.appendChild(hudElement);
    renderHudTexts();
  }

  // Live i18n label update for HUD
  function renderHudTexts() {
    if (!hudElement) createHud();
    if (!hudElement) return;

    const lblStream = document.getElementById('dplus-lbl-stream');
    const lblDisp = document.getElementById('dplus-lbl-disp');
    const lblBuf = document.getElementById('dplus-lbl-buf');
    const lblFilt = document.getElementById('dplus-lbl-filt');
    const filterEl = document.getElementById('dplus-stat-filter');

    if (lblStream) lblStream.textContent = tr('hudStreamRes');
    if (lblDisp) lblDisp.textContent = tr('hudDispRes');
    if (lblBuf) lblBuf.textContent = tr('hudBuffer');
    if (lblFilt) lblFilt.textContent = tr('hudFilter');

    if (filterEl) {
      filterEl.textContent = config.enableEnhancer ? `${tr('hudActive')} (${config.sharpenLevel})` : tr('hudDisabled');
    }

    if (currentStats) {
      updateHud(currentStats);
    }
  }

  // Update HUD with live stats
  function updateHud(stats) {
    if (!hudElement) createHud();
    if (!hudElement) return;

    const streamResEl = document.getElementById('dplus-stat-stream-res');
    const dispResEl = document.getElementById('dplus-stat-disp-res');
    const bufferEl = document.getElementById('dplus-stat-buffer');
    const filterEl = document.getElementById('dplus-stat-filter');
    const badgeEl = document.getElementById('dplus-res-badge');

    if (streamResEl) {
      if (stats.videoWidth && stats.videoHeight) {
        streamResEl.textContent = `${stats.videoWidth}x${stats.videoHeight}`;

        if (stats.videoHeight >= 1080) {
          badgeEl.textContent = '1080p FHD';
          badgeEl.className = 'dplus-hud-badge dplus-badge-hd';
        } else if (stats.videoHeight >= 720) {
          badgeEl.textContent = '720p HD';
          badgeEl.className = 'dplus-hud-badge dplus-badge-hd';
        } else {
          badgeEl.textContent = `${stats.videoHeight}p SD`;
          badgeEl.className = 'dplus-hud-badge dplus-badge-sd';
        }
      } else {
        streamResEl.textContent = tr('detecting');
      }
    }

    if (dispResEl && stats.displayWidth) {
      dispResEl.textContent = `${stats.displayWidth}x${stats.displayHeight}`;
    }

    if (bufferEl) {
      bufferEl.textContent = `${stats.bufferedSeconds}s`;
    }

    if (filterEl) {
      filterEl.textContent = config.enableEnhancer ? `${tr('hudActive')} (${config.sharpenLevel})` : tr('hudDisabled');
    }
  }

  // 4. Apply Visual Filters to HTML5 Video Elements
  function applyFiltersToVideos() {
    const videos = document.querySelectorAll('video');
    videos.forEach((video) => {
      video.classList.remove(
        'dplus-enhanced-low',
        'dplus-enhanced-medium',
        'dplus-enhanced-high',
        'dplus-enhanced-custom'
      );

      if (!config.enableEnhancer) {
        video.style.filter = '';
        return;
      }

      if (config.sharpenLevel === 'custom') {
        updateCustomFilterAmount(config.sharpenAmount);
        video.classList.add('dplus-enhanced-custom');
      } else if (config.sharpenLevel === 'low') {
        video.classList.add('dplus-enhanced-low');
      } else if (config.sharpenLevel === 'high') {
        video.classList.add('dplus-enhanced-high');
      } else {
        video.classList.add('dplus-enhanced-medium');
      }
    });
  }

  // 5. Apply All Settings
  function applySettings() {
    injectSvgFilters();
    applyFiltersToVideos();
    renderHudTexts();

    if (hudElement) {
      if (config.showHud) {
        hudElement.classList.remove('dplus-hidden');
      } else {
        hudElement.classList.add('dplus-hidden');
      }
    }

    window.postMessage(
      {
        type: 'DPLUS_ENHANCER_CONFIG',
        forceMaxQuality: config.forceMaxQuality
      },
      '*'
    );
  }

  // 6. Listen to stats from page-hook.js
  window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'DPLUS_ENHANCER_STATS') {
      currentStats = event.data.stats;
      updateHud(currentStats);
      applyFiltersToVideos();
    }
  });

  // Listen to runtime messages from Popup
  if (isExtensionValid() && chrome.runtime?.onMessage) {
    try {
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'GET_CURRENT_STATS') {
          sendResponse({ stats: currentStats, config: config });
        } else if (request.action === 'UPDATE_CONFIG') {
          config = { ...config, ...request.config };
          applySettings();
          renderHudTexts();
          sendResponse({ success: true });
        }
      });
    } catch (e) {}
  }

  // Initialize
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      injectSvgFilters();
      createHud();
      applySettings();
    });
  } else {
    injectSvgFilters();
    createHud();
    applySettings();
  }
})();

/**
 * Disney+ 720p HD - Popup Controller with Real-time i18n
 */

document.addEventListener('DOMContentLoaded', () => {
  // UI Elements
  const langSelect = document.getElementById('lang-select');
  const toggleForceQuality = document.getElementById('toggle-force-quality');
  const toggleEnhancer = document.getElementById('toggle-enhancer');
  const toggleHud = document.getElementById('toggle-hud');
  const levelButtons = document.querySelectorAll('.preset-pill');
  const sharpenOptions = document.getElementById('sharpen-options');
  const sliderSharpen = document.getElementById('slider-sharpen');
  const sharpenValLabel = document.getElementById('sharpen-val-label');
  
  // Status Elements
  const liveQualityBadge = document.getElementById('live-quality-badge');
  const statResolution = document.getElementById('stat-resolution');
  const statBuffer = document.getElementById('stat-buffer');

  let currentConfig = {
    language: 'auto',
    forceMaxQuality: true,
    enableEnhancer: true,
    sharpenLevel: 'medium',
    sharpenAmount: 0.75,
    showHud: true
  };

  const presetAmounts = {
    low: 0.40,
    medium: 0.75,
    high: 1.15
  };

  function updateSliderFill(val) {
    if (!sliderSharpen) return;
    const min = parseFloat(sliderSharpen.min) || 0.1;
    const max = parseFloat(sliderSharpen.max) || 1.5;
    const percentage = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    sliderSharpen.style.background = `linear-gradient(to right, #00d2ff 0%, #3a7bd5 ${percentage}%, #1e293b ${percentage}%, #1e293b 100%)`;
  }

  // 1. Apply i18n translations to all elements with data-i18n
  function applyI18n(lang = 'auto') {
    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (typeof getI18nString === 'function') {
        const text = getI18nString(key, lang);
        if (text) {
          el.textContent = text;
        }
      }
    });

    if (langSelect) {
      langSelect.value = lang || 'auto';
    }
  }

  // 2. Load saved preferences
  chrome.storage.sync.get(currentConfig, (items) => {
    currentConfig = { ...currentConfig, ...items };
    applyI18n(currentConfig.language || 'auto');
    updateUIFromConfig();
  });

  function updateUIFromConfig() {
    toggleForceQuality.checked = currentConfig.forceMaxQuality;
    toggleEnhancer.checked = currentConfig.enableEnhancer;
    toggleHud.checked = currentConfig.showHud;

    sharpenOptions.style.opacity = currentConfig.enableEnhancer ? '1' : '0.4';
    sharpenOptions.style.pointerEvents = currentConfig.enableEnhancer ? 'auto' : 'none';

    const amt = currentConfig.sharpenAmount || 0.75;
    sliderSharpen.value = amt;
    sharpenValLabel.textContent = `${Math.round(amt * 100)}%`;
    updateSliderFill(amt);

    levelButtons.forEach((btn) => {
      if (btn.dataset.level === currentConfig.sharpenLevel) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function saveAndNotifyConfig() {
    chrome.storage.sync.set(currentConfig);

    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
        if (tab.id && tab.url && tab.url.includes('disneyplus.com')) {
          chrome.tabs.sendMessage(tab.id, {
            action: 'UPDATE_CONFIG',
            config: currentConfig
          }).catch(() => {});
        }
      });
    });
  }

  // Language Change Listener
  langSelect?.addEventListener('change', (e) => {
    currentConfig.language = e.target.value;
    applyI18n(currentConfig.language);
    saveAndNotifyConfig();
  });

  // Force Quality Toggle
  toggleForceQuality.addEventListener('change', () => {
    currentConfig.forceMaxQuality = toggleForceQuality.checked;
    saveAndNotifyConfig();
  });

  // Enhancer Toggle
  toggleEnhancer.addEventListener('change', () => {
    currentConfig.enableEnhancer = toggleEnhancer.checked;
    updateUIFromConfig();
    saveAndNotifyConfig();
  });

  // HUD Toggle
  toggleHud.addEventListener('change', () => {
    currentConfig.showHud = toggleHud.checked;
    saveAndNotifyConfig();
  });

  // Sharpen Level Presets
  levelButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const lvl = btn.dataset.level;
      currentConfig.sharpenLevel = lvl;
      currentConfig.sharpenAmount = presetAmounts[lvl] || 0.75;
      updateUIFromConfig();
      saveAndNotifyConfig();
    });
  });

  // Sharpen Slider
  sliderSharpen.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    currentConfig.sharpenAmount = val;
    currentConfig.sharpenLevel = 'custom';
    sharpenValLabel.textContent = `${Math.round(val * 100)}%`;
    updateSliderFill(val);

    levelButtons.forEach((btn) => btn.classList.remove('active'));
    saveAndNotifyConfig();
  });

  // 3. Poll Active Tab for Video Playback Stats
  function queryActiveTabStats() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const lang = currentConfig.language || 'auto';
      const notOnText = (typeof getI18nString === 'function') ? getI18nString('notOnDisney', lang) : 'Non su Disney+';
      const noVideoText = (typeof getI18nString === 'function') ? getI18nString('noVideo', lang) : 'Nessun video';
      const detectingText = (typeof getI18nString === 'function') ? getI18nString('detecting', lang) : 'Rilevamento...';

      if (!tabs[0] || !tabs[0].url || !tabs[0].url.includes('disneyplus.com')) {
        liveQualityBadge.textContent = notOnText;
        liveQualityBadge.className = 'badge-pill badge-pending';
        statResolution.textContent = noVideoText;
        statBuffer.textContent = '--';
        return;
      }

      chrome.tabs.sendMessage(tabs[0].id, { action: 'GET_CURRENT_STATS' }, (response) => {
        if (chrome.runtime.lastError || !response || !response.stats) {
          liveQualityBadge.textContent = detectingText;
          liveQualityBadge.className = 'badge-pill badge-pending';
          statResolution.textContent = detectingText;
          return;
        }

        const stats = response.stats;
        if (stats.videoWidth && stats.videoHeight) {
          statResolution.textContent = `${stats.videoWidth} × ${stats.videoHeight}`;
          
          if (stats.videoHeight >= 1080) {
            liveQualityBadge.textContent = '1080p FHD';
            liveQualityBadge.className = 'badge-pill badge-hd';
          } else if (stats.videoHeight >= 720) {
            liveQualityBadge.textContent = '720p HD';
            liveQualityBadge.className = 'badge-pill badge-hd';
          } else {
            liveQualityBadge.textContent = `${stats.videoHeight}p SD`;
            liveQualityBadge.className = 'badge-pill badge-sd';
          }
        }

        if (stats.bufferedSeconds !== undefined) {
          statBuffer.textContent = `${stats.bufferedSeconds}s`;
        }
      });
    });
  }

  queryActiveTabStats();
  setInterval(queryActiveTabStats, 1500);
});

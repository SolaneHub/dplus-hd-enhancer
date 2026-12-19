/**
 * Disney+ 720p HD - Page Hook
 * Intercepts manifests (HLS / DASH via Fetch and XHR), automatically locks into
 * 720p HD native resolution and maximum bitrate, spoofs media capabilities,
 * and monitors playback telemetry.
 */

(function () {
  'use strict';

  let forceMaxQuality = true;

  // 1. Spoof Network Information API
  try {
    if (navigator.connection) {
      Object.defineProperties(navigator.connection, {
        downlink: { get: () => 200, configurable: true },
        rtt: { get: () => 5, configurable: true },
        effectiveType: { get: () => '4g', configurable: true },
        saveData: { get: () => false, configurable: true }
      });
    }
  } catch (e) {}

  // 2. Hook MediaCapabilities API to guarantee smooth HD playback
  try {
    if (navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo) {
      const origDecodingInfo = navigator.mediaCapabilities.decodingInfo.bind(navigator.mediaCapabilities);
      navigator.mediaCapabilities.decodingInfo = async function (mediaConfig) {
        try {
          const res = await origDecodingInfo(mediaConfig);
          return {
            supported: true,
            smooth: true,
            powerEfficient: true,
            keySystemAccess: res ? res.keySystemAccess : null,
            configuration: res ? res.configuration : null
          };
        } catch (err) {
          return { supported: true, smooth: true, powerEfficient: true };
        }
      };
    }
  } catch (e) {}

  // 3. Filter Manifests to enforce 720p HD native resolution & maximum bitrate
  function filterManifestText(text) {
    if (!text || typeof text !== 'string' || !forceMaxQuality) return text;

    // HLS Master Playlist Filter
    if (text.includes('#EXT-X-STREAM-INF')) {
      const lines = text.split('\n');
      const streamGroups = [];
      let currentHeader = null;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('#EXT-X-STREAM-INF:')) {
          currentHeader = line;
        } else if (currentHeader && line && !line.startsWith('#')) {
          const resMatch = currentHeader.match(/RESOLUTION=(\d+)x(\d+)/i);
          const bwMatch = currentHeader.match(/BANDWIDTH=(\d+)/i);
          const height = resMatch ? parseInt(resMatch[2], 10) : 0;
          const width = resMatch ? parseInt(resMatch[1], 10) : 0;
          const bandwidth = bwMatch ? parseInt(bwMatch[1], 10) : 0;

          streamGroups.push({
            header: currentHeader,
            uri: line,
            width: width,
            height: height,
            bandwidth: bandwidth
          });
          currentHeader = null;
        }
      }

      if (streamGroups.length > 0) {
        const maxH = Math.max(...streamGroups.map(s => s.height));
        const targetHeight = maxH >= 720 ? 720 : maxH;
        const qualifyingStreams = streamGroups.filter(s => s.height >= targetHeight);

        if (qualifyingStreams.length > 0) {
          const filteredUris = new Set(qualifyingStreams.map(s => s.uri));
          const newLines = [];
          let skipNext = false;

          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line.startsWith('#EXT-X-STREAM-INF:')) {
              const nextUri = lines[i + 1] ? lines[i + 1].trim() : '';
              if (!filteredUris.has(nextUri)) {
                skipNext = true;
                continue;
              }
              skipNext = false;
              newLines.push(line);
            } else if (skipNext) {
              skipNext = false;
              continue;
            } else {
              newLines.push(line);
            }
          }
          return newLines.join('\n');
        }
      }
    }

    // DASH MPD XML Filter
    if (text.includes('<MPD') || text.includes('<AdaptationSet')) {
      try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(text, 'text/xml');
        const videoAdaptationSets = xmlDoc.querySelectorAll('AdaptationSet[contentType="video"], AdaptationSet[mimeType^="video"]');

        videoAdaptationSets.forEach((set) => {
          const representations = Array.from(set.querySelectorAll('Representation'));
          if (representations.length > 1) {
            let maxH = 0;
            representations.forEach(r => {
              const h = parseInt(r.getAttribute('height') || '0', 10);
              if (h > maxH) maxH = h;
            });

            if (maxH >= 720) {
              representations.forEach(r => {
                const h = parseInt(r.getAttribute('height') || '0', 10);
                if (h < 720) {
                  r.remove();
                }
              });
            }
          }
        });

        const serializer = new XMLSerializer();
        return serializer.serializeToString(xmlDoc);
      } catch (xmlErr) {}
    }

    return text;
  }

  // 4. Intercept Fetch API
  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    const response = await originalFetch.apply(this, args);
    const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url ? args[0].url : '');

    if (url && (url.includes('.m3u8') || url.includes('.mpd') || url.includes('/manifest') || url.includes('master'))) {
      try {
        const cloned = response.clone();
        const text = await cloned.text();
        const modifiedText = filterManifestText(text);

        if (modifiedText !== text) {
          return new Response(modifiedText, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers
          });
        }
      } catch (err) {}
    }

    return response;
  };

  // 5. Intercept XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this._dplusUrl = typeof url === 'string' ? url : '';
    return origOpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function (...args) {
    if (this._dplusUrl && (this._dplusUrl.includes('.m3u8') || this._dplusUrl.includes('.mpd') || this._dplusUrl.includes('/manifest'))) {
      const origOnReady = this.onreadystatechange;
      this.onreadystatechange = function () {
        if (this.readyState === 4 && this.status === 200 && typeof this.responseText === 'string') {
          try {
            const modified = filterManifestText(this.responseText);
            if (modified !== this.responseText) {
              Object.defineProperty(this, 'responseText', { value: modified, configurable: true });
              Object.defineProperty(this, 'response', { value: modified, configurable: true });
            }
          } catch (e) {}
        }
        if (origOnReady) {
          origOnReady.apply(this, arguments);
        }
      };
    }
    return origSend.apply(this, args);
  };

  // 6. Video Monitoring & Telemetry
  function setupVideoMonitoring(video) {
    if (!video || video._dplusMonitored) return;
    video._dplusMonitored = true;

    try {
      video.preload = 'auto';
    } catch (e) {}

    const notifyStats = () => {
      if (!video) return;

      const quality = typeof video.getVideoPlaybackQuality === 'function' ? video.getVideoPlaybackQuality() : null;

      let bufferedSeconds = 0;
      try {
        if (video.buffered && video.buffered.length > 0) {
          const current = video.currentTime;
          for (let i = 0; i < video.buffered.length; i++) {
            if (video.buffered.start(i) <= current && current <= video.buffered.end(i)) {
              bufferedSeconds = Math.max(0, video.buffered.end(i) - current);
              break;
            }
          }
        }
      } catch (e) {}

      const stats = {
        videoWidth: video.videoWidth || 0,
        videoHeight: video.videoHeight || 0,
        displayWidth: video.clientWidth || 0,
        displayHeight: video.clientHeight || 0,
        currentTime: video.currentTime || 0,
        duration: video.duration || 0,
        paused: video.paused,
        bufferedSeconds: Math.round(bufferedSeconds * 10) / 10,
        totalFrames: quality ? quality.totalVideoFrames : 0,
        droppedFrames: quality ? quality.droppedVideoFrames : 0,
        corruptedFrames: quality ? (quality.corruptedVideoFrames || 0) : 0
      };

      window.postMessage({ type: 'DPLUS_ENHANCER_STATS', stats }, '*');
    };

    video.addEventListener('playing', notifyStats);
    video.addEventListener('timeupdate', notifyStats);
    video.addEventListener('resize', notifyStats);
  }

  setInterval(() => {
    const videos = document.querySelectorAll('video');
    videos.forEach(setupVideoMonitoring);
  }, 1000);

  // Listen for config changes
  window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'DPLUS_ENHANCER_CONFIG') {
      if (typeof event.data.forceMaxQuality === 'boolean') {
        forceMaxQuality = event.data.forceMaxQuality;
      }
    }
  });

  window.postMessage({ type: 'DPLUS_PAGE_HOOK_READY' }, '*');
})();

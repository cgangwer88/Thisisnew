// ClassPulse Content Script
// Injected on Google Slides pages — shows student overlay in presentation mode

const WS_URL = 'ws://localhost:3000';

let overlay = null;
let ws = null;
let sessionCode = null;
let currentSlide = null;
let currentFlag = null;
let reconnectTimer = null;
let isPresenting = false;

// Detect Google Slides presentation mode
function checkPresentationMode() {
  // Presentation mode indicators:
  // 1. URL contains /present
  // 2. Fullscreen punch-out element exists
  // 3. The class 'punch-viewer-container' is present
  const urlPresent = window.location.pathname.includes('/present') ||
    window.location.hash.includes('slide=');
  const hasPunchViewer = !!document.querySelector('.punch-viewer-container');
  const hasPresenterView = !!document.querySelector('[aria-roledescription="slide"]');

  return urlPresent || hasPunchViewer || hasPresenterView;
}

// Try to detect the current slide number
function detectSlideNumber() {
  // Method 1: URL-based (presentation mode URL often has slide info)
  const hashMatch = window.location.hash.match(/slide=id\.p(\d+)/);
  if (hashMatch) return parseInt(hashMatch[1], 10);

  // Method 2: aria-label on slide counter
  const counter = document.querySelector('[aria-label*="slide"]') ||
    document.querySelector('.punch-viewer-slide-number');
  if (counter) {
    const numMatch = counter.textContent.match(/(\d+)/);
    if (numMatch) return parseInt(numMatch[1], 10);
  }

  // Method 3: filmstrip current selection
  const filmstrip = document.querySelector('.punch-filmstrip-thumbnail[aria-selected="true"]');
  if (filmstrip) {
    const label = filmstrip.getAttribute('aria-label');
    if (label) {
      const numMatch = label.match(/(\d+)/);
      if (numMatch) return parseInt(numMatch[1], 10);
    }
  }

  return currentSlide; // fallback to last known
}

function createOverlay() {
  if (overlay) return;

  // Use Shadow DOM for style isolation
  const host = document.createElement('div');
  host.id = 'classpulse-host';
  host.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;';
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'closed' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      * { box-sizing: border-box; margin: 0; padding: 0; }

      .overlay {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        transition: opacity 0.3s;
      }

      .overlay.minimized .buttons { display: none; }
      .overlay.minimized .toggle-label { display: block; }

      .buttons {
        display: flex;
        gap: 8px;
        background: rgba(30, 30, 50, 0.85);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        padding: 8px 12px;
        border-radius: 16px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.3);
      }

      .flag-btn {
        width: 52px;
        height: 52px;
        border-radius: 14px;
        border: 3px solid transparent;
        cursor: pointer;
        font-size: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.15s, border-color 0.15s, box-shadow 0.15s;
        background: rgba(255,255,255,0.1);
        position: relative;
      }

      .flag-btn:hover {
        transform: scale(1.12);
        background: rgba(255,255,255,0.18);
      }

      .flag-btn:active { transform: scale(0.95); }

      .flag-btn.active {
        border-color: white;
        box-shadow: 0 0 16px rgba(255,255,255,0.3);
        transform: scale(1.08);
      }

      .flag-btn.active.building { background: rgba(231, 76, 60, 0.5); }
      .flag-btn.active.gotIt { background: rgba(46, 204, 113, 0.5); }
      .flag-btn.active.goFurther { background: rgba(52, 152, 219, 0.5); }

      .flag-btn .tooltip {
        position: absolute;
        bottom: 110%;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0,0,0,0.9);
        color: white;
        padding: 4px 10px;
        border-radius: 6px;
        font-size: 11px;
        white-space: nowrap;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.15s;
      }

      .flag-btn:hover .tooltip { opacity: 1; }

      .toggle-btn {
        background: rgba(30, 30, 50, 0.7);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: none;
        color: white;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.15s;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      }

      .toggle-btn:hover { transform: scale(1.1); }

      .toggle-label {
        display: none;
        color: white;
        font-size: 10px;
        text-shadow: 0 1px 4px rgba(0,0,0,0.5);
        opacity: 0.7;
      }

      .connection-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #e74c3c;
        position: absolute;
        top: -2px;
        right: -2px;
      }

      .connection-dot.connected { background: #2ecc71; }
    </style>

    <div class="overlay" id="overlay">
      <div class="buttons" id="buttons">
        <button class="flag-btn building" data-flag="building" title="Still building this">
          <span class="tooltip">Still building this</span>
          &#x1F9F1;
        </button>
        <button class="flag-btn gotIt" data-flag="gotIt" title="I've got it">
          <span class="tooltip">I've got it!</span>
          &#x1F44D;
        </button>
        <button class="flag-btn goFurther" data-flag="goFurther" title="I want to go further">
          <span class="tooltip">Take me further!</span>
          &#x1F680;
        </button>
      </div>
      <button class="toggle-btn" id="toggleBtn">&#x25B2;</button>
      <span class="toggle-label">ClassPulse</span>
    </div>
  `;

  overlay = { host, shadow };

  // Wire up buttons
  const buttons = shadow.querySelectorAll('.flag-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const flagType = btn.dataset.flag;
      // Toggle off if already active
      if (currentFlag === flagType) {
        currentFlag = null;
        buttons.forEach(b => b.classList.remove('active'));
      } else {
        currentFlag = flagType;
        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      }
      sendFlag(currentFlag || 'none');
    });
  });

  // Toggle minimize
  const toggleBtn = shadow.getElementById('toggleBtn');
  const overlayEl = shadow.getElementById('overlay');
  toggleBtn.addEventListener('click', () => {
    overlayEl.classList.toggle('minimized');
    toggleBtn.textContent = overlayEl.classList.contains('minimized') ? '\u25B2' : '\u25BC';
  });
}

function removeOverlay() {
  if (overlay) {
    overlay.host.remove();
    overlay = null;
  }
}

function connectWebSocket() {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    return;
  }

  ws = new WebSocket(WS_URL);

  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'identify', code: sessionCode, role: 'student' }));
    updateConnectionStatus(true);
  };

  ws.onmessage = (event) => {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }

    if (msg.type === 'session-ended') {
      chrome.storage.local.remove(['role', 'sessionCode']);
      removeOverlay();
      disconnectWebSocket();
    }
  };

  ws.onclose = () => {
    updateConnectionStatus(false);
    // Reconnect after delay if still in session
    if (sessionCode && isPresenting) {
      reconnectTimer = setTimeout(connectWebSocket, 3000);
    }
  };

  ws.onerror = () => {
    updateConnectionStatus(false);
  };
}

function disconnectWebSocket() {
  clearTimeout(reconnectTimer);
  if (ws) {
    ws.close();
    ws = null;
  }
}

function sendFlag(flagType) {
  currentSlide = detectSlideNumber();
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'flag',
      flagType,
      slide: currentSlide,
    }));
  }
}

function updateConnectionStatus(connected) {
  if (!overlay) return;
  const dot = overlay.shadow.querySelector('.connection-dot');
  if (dot) {
    dot.classList.toggle('connected', connected);
  }
}

// Main loop: check for presentation mode and session state
function tick() {
  const nowPresenting = checkPresentationMode();

  if (nowPresenting && !isPresenting) {
    // Entered presentation mode
    isPresenting = true;
    chrome.storage.local.get(['role', 'sessionCode'], (result) => {
      if (result.role === 'student' && result.sessionCode) {
        sessionCode = result.sessionCode;
        createOverlay();
        connectWebSocket();
      }
    });
  } else if (!nowPresenting && isPresenting) {
    // Left presentation mode
    isPresenting = false;
    removeOverlay();
    disconnectWebSocket();
  }
}

// Also check on storage changes (student joins mid-presentation)
chrome.storage.onChanged.addListener((changes) => {
  if (changes.sessionCode || changes.role) {
    chrome.storage.local.get(['role', 'sessionCode'], (result) => {
      if (result.role === 'student' && result.sessionCode && isPresenting) {
        sessionCode = result.sessionCode;
        if (!overlay) createOverlay();
        connectWebSocket();
      } else if (!result.sessionCode) {
        removeOverlay();
        disconnectWebSocket();
        sessionCode = null;
      }
    });
  }
});

// Poll for presentation mode changes
setInterval(tick, 2000);

// Initial check
tick();

// Also try on page load / navigation
document.addEventListener('DOMContentLoaded', tick);
window.addEventListener('hashchange', tick);

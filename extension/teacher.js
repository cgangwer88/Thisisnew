const WS_URL = 'ws://localhost:3000';

let ws = null;
let sessionCode = null;
let totalStudents = 0;
let reconnectTimer = null;

const codeDisplay = document.getElementById('codeDisplay');
const studentCountEl = document.getElementById('studentCount');
const waitingView = document.getElementById('waitingView');
const dashboardView = document.getElementById('dashboardView');

// Get session from storage
chrome.storage.local.get(['role', 'sessionCode'], (result) => {
  if (result.role === 'teacher' && result.sessionCode) {
    sessionCode = result.sessionCode;
    codeDisplay.textContent = sessionCode;
    connectWebSocket();
  } else {
    waitingView.innerHTML = `
      <div class="icon">&#x26A0;&#xFE0F;</div>
      <h2>No active session</h2>
      <p>Create a session from the ClassPulse extension popup first.</p>
    `;
  }
});

function connectWebSocket() {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    return;
  }

  ws = new WebSocket(WS_URL);

  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'identify', code: sessionCode, role: 'teacher' }));
  };

  ws.onmessage = (event) => {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }
    handleMessage(msg);
  };

  ws.onclose = () => {
    reconnectTimer = setTimeout(connectWebSocket, 3000);
  };

  ws.onerror = () => {};
}

function handleMessage(msg) {
  switch (msg.type) {
    case 'state':
      totalStudents = msg.totalStudents;
      updateDisplay(msg.aggregate, msg.totalStudents);
      break;

    case 'student-joined':
      totalStudents = msg.studentCount;
      studentCountEl.textContent = msg.studentCount;
      if (msg.studentCount > 0) {
        waitingView.style.display = 'none';
        dashboardView.style.display = 'block';
      }
      break;

    case 'student-left':
      totalStudents = msg.studentCount;
      studentCountEl.textContent = msg.studentCount;
      if (msg.studentCount === 0) {
        waitingView.style.display = 'block';
        dashboardView.style.display = 'none';
      }
      break;

    case 'flags-updated':
      totalStudents = msg.totalStudents;
      updateDisplay(msg.aggregate, msg.totalStudents);
      break;

    case 'summary':
      renderSummary(msg.data);
      break;
  }
}

function updateDisplay(aggregate, total) {
  studentCountEl.textContent = total;

  if (total === 0) {
    waitingView.style.display = 'block';
    dashboardView.style.display = 'none';
    return;
  }

  waitingView.style.display = 'none';
  dashboardView.style.display = 'block';

  const building = aggregate.building || 0;
  const gotIt = aggregate.gotIt || 0;
  const goFurther = aggregate.goFurther || 0;
  const flagged = building + gotIt + goFurther;

  // Update counts
  document.getElementById('buildingCount').textContent = building;
  document.getElementById('gotItCount').textContent = gotIt;
  document.getElementById('goFurtherCount').textContent = goFurther;

  // Update bars (percentage of total students)
  const pctBuilding = total > 0 ? (building / total * 100) : 0;
  const pctGotIt = total > 0 ? (gotIt / total * 100) : 0;
  const pctGoFurther = total > 0 ? (goFurther / total * 100) : 0;

  document.getElementById('buildingBar').style.width = pctBuilding + '%';
  document.getElementById('gotItBar').style.width = pctGotIt + '%';
  document.getElementById('goFurtherBar').style.width = pctGoFurther + '%';

  // Highlight the dominant card
  document.querySelectorAll('.pulse-card').forEach(c => c.classList.remove('highlight'));
  if (flagged > 0) {
    const max = Math.max(building, gotIt, goFurther);
    if (building === max) document.querySelector('.pulse-card.building').classList.add('highlight');
    else if (gotIt === max) document.querySelector('.pulse-card.gotIt').classList.add('highlight');
    else document.querySelector('.pulse-card.goFurther').classList.add('highlight');
  }

  // Update aggregate bar
  const bar = document.getElementById('aggregateBar');
  if (flagged === 0) {
    bar.innerHTML = '<div class="bar-segment none" style="width:100%">No flags yet</div>';
  } else {
    const unflagged = total - flagged;
    let html = '';
    if (building > 0) {
      html += `<div class="bar-segment building" style="width:${building/total*100}%">${building}</div>`;
    }
    if (gotIt > 0) {
      html += `<div class="bar-segment gotIt" style="width:${gotIt/total*100}%">${gotIt}</div>`;
    }
    if (goFurther > 0) {
      html += `<div class="bar-segment goFurther" style="width:${goFurther/total*100}%">${goFurther}</div>`;
    }
    if (unflagged > 0) {
      html += `<div class="bar-segment none" style="width:${unflagged/total*100}%">${unflagged}</div>`;
    }
    bar.innerHTML = html;
  }
}

// Summary
document.getElementById('btnSummary').addEventListener('click', () => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'get-summary' }));
  }
});

function renderSummary(data) {
  const el = document.getElementById('summaryContent');

  const duration = data.duration ? formatDuration(data.duration) : 'N/A';

  let html = `
    <div class="summary-stat">
      <span class="label">Total students</span>
      <span class="value">${data.totalStudents || 0}</span>
    </div>
    <div class="summary-stat">
      <span class="label">Total flags recorded</span>
      <span class="value">${data.totalFlags || 0}</span>
    </div>
    <div class="summary-stat">
      <span class="label">Session duration</span>
      <span class="value">${duration}</span>
    </div>
    <div class="summary-stat">
      <span class="label">Overall: Still building</span>
      <span class="value" style="color:#e74c3c">${data.overall?.building || 0} flags</span>
    </div>
    <div class="summary-stat">
      <span class="label">Overall: Got it</span>
      <span class="value" style="color:#2ecc71">${data.overall?.gotIt || 0} flags</span>
    </div>
    <div class="summary-stat">
      <span class="label">Overall: Go further</span>
      <span class="value" style="color:#3498db">${data.overall?.goFurther || 0} flags</span>
    </div>
  `;

  // Struggle slides
  html += '<div class="summary-section"><h3>Slides where students struggled</h3>';
  if (data.struggleSlides && data.struggleSlides.length > 0) {
    html += '<div class="slide-chips">';
    for (const s of data.struggleSlides) {
      html += `<span class="slide-chip struggle">Slide ${s}</span>`;
    }
    html += '</div>';
  } else {
    html += '<p class="summary-none">None detected</p>';
  }
  html += '</div>';

  // Confident slides
  html += '<div class="summary-section"><h3>Slides where students felt confident</h3>';
  if (data.confidentSlides && data.confidentSlides.length > 0) {
    html += '<div class="slide-chips">';
    for (const s of data.confidentSlides) {
      html += `<span class="slide-chip confident">Slide ${s}</span>`;
    }
    html += '</div>';
  } else {
    html += '<p class="summary-none">None detected</p>';
  }
  html += '</div>';

  // Extension slides
  html += '<div class="summary-section"><h3>Slides where students wanted more</h3>';
  if (data.extensionSlides && data.extensionSlides.length > 0) {
    html += '<div class="slide-chips">';
    for (const s of data.extensionSlides) {
      html += `<span class="slide-chip extension">Slide ${s}</span>`;
    }
    html += '</div>';
  } else {
    html += '<p class="summary-none">None detected</p>';
  }
  html += '</div>';

  el.innerHTML = html;
  document.getElementById('summaryOverlay').classList.add('visible');
}

function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (minutes === 0) return `${secs}s`;
  return `${minutes}m ${secs}s`;
}

document.getElementById('btnCloseSummary').addEventListener('click', () => {
  document.getElementById('summaryOverlay').classList.remove('visible');
});

// End session
document.getElementById('btnEnd').addEventListener('click', () => {
  if (!confirm('End this session? All student connections will be closed.')) return;

  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'end-session' }));
  }
  chrome.storage.local.remove(['role', 'sessionCode']);
  clearTimeout(reconnectTimer);
  if (ws) ws.close();

  document.body.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;color:#aaa;">
      <div style="font-size:48px;margin-bottom:16px;">&#x1F44B;</div>
      <h2>Session ended</h2>
      <p style="margin-top:8px;color:#666;">You can close this tab.</p>
    </div>
  `;
});

// Listen for storage changes (session ended from popup)
chrome.storage.onChanged.addListener((changes) => {
  if (changes.sessionCode && !changes.sessionCode.newValue) {
    clearTimeout(reconnectTimer);
    if (ws) ws.close();
  }
});

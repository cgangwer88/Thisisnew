// Background service worker for ClassPulse
// Handles messages between popup, content scripts, and teacher dashboard

const SERVER_URL = 'http://localhost:3000';

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'createSession') {
    fetch(`${SERVER_URL}/api/create-session`, { method: 'POST' })
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          chrome.storage.local.set({ role: 'teacher', sessionCode: data.code });
        }
        sendResponse(data);
      })
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // async response
  }

  if (msg.action === 'joinSession') {
    fetch(`${SERVER_URL}/api/join-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: msg.code }),
    })
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          chrome.storage.local.set({ role: 'student', sessionCode: msg.code });
        }
        sendResponse(data);
      })
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (msg.action === 'leaveSession') {
    chrome.storage.local.remove(['role', 'sessionCode']);
    sendResponse({ success: true });
    return false;
  }

  if (msg.action === 'getSession') {
    chrome.storage.local.get(['role', 'sessionCode'], (result) => {
      sendResponse(result);
    });
    return true;
  }

  if (msg.action === 'openDashboard') {
    chrome.tabs.create({ url: chrome.runtime.getURL('teacher.html') });
    sendResponse({ success: true });
    return false;
  }
});

const roleSelect = document.getElementById('roleSelect');
const joinView = document.getElementById('joinView');
const teacherView = document.getElementById('teacherView');
const studentView = document.getElementById('studentView');
const joinError = document.getElementById('joinError');

function showView(view) {
  [roleSelect, joinView, teacherView, studentView].forEach(v => v.classList.add('hidden'));
  view.classList.remove('hidden');
}

// Check for existing session on popup open
chrome.runtime.sendMessage({ action: 'getSession' }, (result) => {
  if (result && result.role === 'teacher' && result.sessionCode) {
    document.getElementById('displayCode').textContent = result.sessionCode;
    showView(teacherView);
  } else if (result && result.role === 'student' && result.sessionCode) {
    document.getElementById('studentCode').textContent = result.sessionCode;
    showView(studentView);
  } else {
    showView(roleSelect);
  }
});

// Teacher: create session
document.getElementById('btnTeacher').addEventListener('click', () => {
  document.getElementById('btnTeacher').classList.add('loading');
  chrome.runtime.sendMessage({ action: 'createSession' }, (result) => {
    document.getElementById('btnTeacher').classList.remove('loading');
    if (result && result.success) {
      document.getElementById('displayCode').textContent = result.code;
      showView(teacherView);
    } else {
      alert('Could not create session. Is the server running?');
    }
  });
});

// Student: show join form
document.getElementById('btnStudent').addEventListener('click', () => {
  showView(joinView);
  document.getElementById('codeInput').focus();
});

// Student: join session
document.getElementById('btnJoin').addEventListener('click', () => {
  const code = document.getElementById('codeInput').value.trim();
  if (code.length !== 4) {
    joinError.textContent = 'Enter a 4-digit code';
    joinError.style.display = 'block';
    return;
  }
  joinError.style.display = 'none';
  document.getElementById('btnJoin').classList.add('loading');

  chrome.runtime.sendMessage({ action: 'joinSession', code }, (result) => {
    document.getElementById('btnJoin').classList.remove('loading');
    if (result && result.success) {
      document.getElementById('studentCode').textContent = code;
      showView(studentView);
    } else {
      joinError.textContent = result?.error || 'Could not join. Is the server running?';
      joinError.style.display = 'block';
    }
  });
});

// Back button
document.getElementById('btnBackFromJoin').addEventListener('click', () => {
  showView(roleSelect);
});

// Teacher: open dashboard
document.getElementById('btnDashboard').addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'openDashboard' });
});

// Teacher: end session
document.getElementById('btnEndSession').addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'leaveSession' }, () => {
    showView(roleSelect);
  });
});

// Student: leave session
document.getElementById('btnLeaveSession').addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'leaveSession' }, () => {
    showView(roleSelect);
  });
});

// Auto-focus and filter code input to digits only
document.getElementById('codeInput').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
});

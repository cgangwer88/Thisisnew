const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// In-memory session store
const sessions = new Map();

function generateCode() {
  let code;
  do {
    code = Math.floor(1000 + Math.random() * 9000).toString();
  } while (sessions.has(code));
  return code;
}

function computeAggregate(session) {
  const aggregate = { building: 0, gotIt: 0, goFurther: 0 };
  for (const student of session.students.values()) {
    if (student.currentFlag) {
      aggregate[student.currentFlag]++;
    }
  }
  return aggregate;
}

function broadcastToTeacher(session, message) {
  if (session.teacherWs && session.teacherWs.readyState === WebSocket.OPEN) {
    session.teacherWs.send(JSON.stringify(message));
  }
}

function computeSummary(session) {
  const history = session.flagHistory;
  if (history.length === 0) {
    return { totalFlags: 0, slides: {}, overall: { building: 0, gotIt: 0, goFurther: 0 } };
  }

  const overall = { building: 0, gotIt: 0, goFurther: 0 };
  const slides = {};

  for (const entry of history) {
    overall[entry.flagType]++;
    if (entry.slide != null) {
      if (!slides[entry.slide]) {
        slides[entry.slide] = { building: 0, gotIt: 0, goFurther: 0 };
      }
      slides[entry.slide][entry.flagType]++;
    }
  }

  // Find struggle points and confidence points
  const struggleSlides = [];
  const confidentSlides = [];
  const extensionSlides = [];

  for (const [slide, counts] of Object.entries(slides)) {
    const total = counts.building + counts.gotIt + counts.goFurther;
    if (total === 0) continue;
    if (counts.building / total > 0.4) struggleSlides.push(Number(slide));
    if (counts.gotIt / total > 0.5) confidentSlides.push(Number(slide));
    if (counts.goFurther / total > 0.3) extensionSlides.push(Number(slide));
  }

  return {
    totalFlags: history.length,
    totalStudents: session.students.size,
    duration: session.flagHistory.length > 0
      ? Date.now() - session.createdAt
      : 0,
    overall,
    slides,
    struggleSlides: struggleSlides.sort((a, b) => a - b),
    confidentSlides: confidentSlides.sort((a, b) => a - b),
    extensionSlides: extensionSlides.sort((a, b) => a - b),
  };
}

// REST endpoints for popup actions
app.post('/api/create-session', (req, res) => {
  const code = generateCode();
  sessions.set(code, {
    code,
    teacherWs: null,
    students: new Map(),
    flagHistory: [],
    createdAt: Date.now(),
  });
  res.json({ success: true, code });
});

app.post('/api/join-session', (req, res) => {
  const { code } = req.body;
  const session = sessions.get(code);
  if (!session) {
    return res.json({ success: false, error: 'Session not found. Check your code and try again.' });
  }
  res.json({ success: true, studentCount: session.students.size });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', activeSessions: sessions.size });
});

// WebSocket handling
wss.on('connection', (ws) => {
  let wsSessionCode = null;
  let wsRole = null;
  let wsStudentId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    switch (msg.type) {
      case 'identify': {
        const session = sessions.get(msg.code);
        if (!session) {
          ws.send(JSON.stringify({ type: 'error', message: 'Session not found' }));
          return;
        }

        wsSessionCode = msg.code;
        wsRole = msg.role;

        if (msg.role === 'teacher') {
          session.teacherWs = ws;
          // Send current state
          ws.send(JSON.stringify({
            type: 'state',
            aggregate: computeAggregate(session),
            totalStudents: session.students.size,
            code: msg.code,
          }));
        } else if (msg.role === 'student') {
          wsStudentId = `student-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          session.students.set(wsStudentId, { currentFlag: null, joinedAt: Date.now(), ws });
          broadcastToTeacher(session, {
            type: 'student-joined',
            studentCount: session.students.size,
          });
          ws.send(JSON.stringify({ type: 'identified', role: 'student' }));
        }
        break;
      }

      case 'flag': {
        if (wsRole !== 'student' || !wsSessionCode) return;
        const session = sessions.get(wsSessionCode);
        if (!session) return;
        const student = session.students.get(wsStudentId);
        if (!student) return;

        student.currentFlag = msg.flagType;

        session.flagHistory.push({
          flagType: msg.flagType,
          timestamp: Date.now(),
          slide: msg.slide || null,
        });

        const aggregate = computeAggregate(session);
        broadcastToTeacher(session, {
          type: 'flags-updated',
          aggregate,
          totalStudents: session.students.size,
          slide: msg.slide || null,
        });
        break;
      }

      case 'get-summary': {
        if (wsRole !== 'teacher' || !wsSessionCode) return;
        const session = sessions.get(wsSessionCode);
        if (!session) return;
        ws.send(JSON.stringify({
          type: 'summary',
          data: computeSummary(session),
        }));
        break;
      }

      case 'end-session': {
        if (wsRole !== 'teacher' || !wsSessionCode) return;
        const session = sessions.get(wsSessionCode);
        if (!session) return;

        // Notify all students
        for (const student of session.students.values()) {
          if (student.ws && student.ws.readyState === WebSocket.OPEN) {
            student.ws.send(JSON.stringify({ type: 'session-ended' }));
          }
        }
        sessions.delete(wsSessionCode);
        break;
      }
    }
  });

  ws.on('close', () => {
    if (!wsSessionCode) return;
    const session = sessions.get(wsSessionCode);
    if (!session) return;

    if (wsRole === 'student' && wsStudentId) {
      session.students.delete(wsStudentId);
      const aggregate = computeAggregate(session);
      broadcastToTeacher(session, {
        type: 'flags-updated',
        aggregate,
        totalStudents: session.students.size,
      });
      broadcastToTeacher(session, {
        type: 'student-left',
        studentCount: session.students.size,
      });
    } else if (wsRole === 'teacher') {
      session.teacherWs = null;
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`ClassPulse server running on http://localhost:${PORT}`);
});

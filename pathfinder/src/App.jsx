import React, { useReducer, createContext, useContext, useEffect } from 'react'
import TeacherEntry from './components/TeacherEntry.jsx'
import MappingResults from './components/MappingResults.jsx'
import StudentPathway from './components/StudentPathway.jsx'
import CheckpointDetail from './components/CheckpointDetail.jsx'

export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

const PROGRESS_KEY = 'pathfinder_student_progress'

function getInitialState() {
  let savedProgress = {}
  try {
    const stored = localStorage.getItem(PROGRESS_KEY)
    if (stored) savedProgress = JSON.parse(stored)
  } catch (_) {}
  return {
    view: 'teacherEntry',
    gradeLevel: '4',
    subject: 'Social Studies',
    compellingQuestion: '',
    inquiryArc: null,
    studentProgress: savedProgress,
    activeCheckpoint: null,
    isLoading: false,
    error: null,
  }
}

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_GRADE_SUBJECT':
      return { ...state, gradeLevel: action.gradeLevel, subject: action.subject }
    case 'SET_QUESTION':
      return { ...state, compellingQuestion: action.value }
    case 'SET_LOADING':
      return { ...state, isLoading: action.value, error: null }
    case 'SET_INQUIRY_ARC':
      return { ...state, inquiryArc: action.arc, isLoading: false, error: null, view: 'results' }
    case 'SET_ERROR':
      return { ...state, error: action.message, isLoading: false }
    case 'NAVIGATE':
      return { ...state, view: action.view }
    case 'SET_ACTIVE_CHECKPOINT':
      return { ...state, activeCheckpoint: action.checkpoint, view: 'checkpointDetail' }
    case 'UPDATE_PROGRESS': {
      const existing = state.studentProgress[action.checkpointId] || { attempts: [], mastered: false }
      const newAttempts = action.response
        ? [...existing.attempts, action.response]
        : existing.attempts
      const mastered = action.mastered === true ? true : existing.mastered
      return {
        ...state,
        studentProgress: {
          ...state.studentProgress,
          [action.checkpointId]: { attempts: newAttempts, mastered },
        },
      }
    }
    case 'RESET':
      return { ...getInitialState(), studentProgress: {} }
    default:
      return state
  }
}

export default function App() {
  const [state, dispatch] = useReducer(appReducer, undefined, getInitialState)

  // Persist student progress to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(state.studentProgress))
    } catch (_) {}
  }, [state.studentProgress])

  const views = {
    teacherEntry: <TeacherEntry />,
    results: <MappingResults />,
    studentPathway: <StudentPathway />,
    checkpointDetail: <CheckpointDetail />,
  }

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <div className="min-h-screen bg-pf-bg text-pf-text font-body">
        {views[state.view] || views.teacherEntry}
      </div>
    </AppContext.Provider>
  )
}

import React from 'react'
import { Compass, Map } from 'lucide-react'
import { useApp } from '../App.jsx'
import { useInquiryMapping } from '../hooks/useInquiryMapping.js'
import { GRADE_OPTIONS, SUBJECT_OPTIONS } from '../data/standardsReference.js'
import { SAMPLE_QUESTIONS } from '../data/sampleQuestions.js'
import LoadingState from './LoadingState.jsx'
import ErrorState from './ErrorState.jsx'

function validateQuestion(q) {
  if (!q.trim()) return 'Enter a compelling question to get started.'
  if (!q.trim().endsWith('?')) return 'Compelling questions should end with a question mark.'
  if (q.trim().split(/\s+/).length < 6) return 'Make the question more specific — aim for at least 6 words.'
  return null
}

export default function TeacherEntry() {
  const { state, dispatch } = useApp()
  const { generateMapping } = useInquiryMapping()
  const { gradeLevel, subject, compellingQuestion, isLoading, error } = state

  const validationError = validateQuestion(compellingQuestion)
  const canGenerate = !validationError

  const samples = SAMPLE_QUESTIONS[subject]?.[gradeLevel] || []

  if (isLoading) return <LoadingState />
  if (error) return <ErrorState message={error} />

  function handleGenerate() {
    if (!canGenerate) return
    generateMapping(gradeLevel, subject, compellingQuestion)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleGenerate()
  }

  return (
    <div className="min-h-screen bg-pf-bg flex flex-col items-center justify-center p-6">
      {/* Header */}
      <header className="text-center mb-10">
        <div className="flex items-center justify-center gap-3 mb-3">
          <Compass className="text-pf-accent" size={30} aria-hidden="true" />
          <h1 className="font-display text-4xl text-pf-text tracking-tight">Pathfinder</h1>
        </div>
        <p className="font-body text-pf-text-muted text-sm max-w-md mx-auto leading-relaxed">
          Question-driven. Standards-aligned. Built for how students learn.
        </p>
      </header>

      {/* Main card */}
      <div className="bg-pf-surface border border-pf-border rounded-2xl p-7 w-full max-w-2xl shadow-xl">
        {/* Grade + Subject row */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <label className="font-mono text-xs text-pf-accent uppercase tracking-widest block mb-2">
              Grade Level
            </label>
            <select
              value={gradeLevel}
              onChange={e => dispatch({ type: 'SET_GRADE_SUBJECT', gradeLevel: e.target.value, subject })}
              className="w-full bg-pf-surface-2 border border-pf-border rounded-lg px-3 py-2.5
                         font-body text-pf-text text-sm focus:outline-none focus:border-pf-accent
                         transition-colors"
            >
              {GRADE_OPTIONS.map(g => (
                <option key={g} value={g}>Grade {g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-mono text-xs text-pf-accent uppercase tracking-widest block mb-2">
              Subject
            </label>
            <select
              value={subject}
              onChange={e => dispatch({ type: 'SET_GRADE_SUBJECT', gradeLevel, subject: e.target.value })}
              className="w-full bg-pf-surface-2 border border-pf-border rounded-lg px-3 py-2.5
                         font-body text-pf-text text-sm focus:outline-none focus:border-pf-accent
                         transition-colors"
            >
              {SUBJECT_OPTIONS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Compelling question */}
        <div className="mb-5">
          <label className="font-mono text-xs text-pf-accent uppercase tracking-widest block mb-2">
            Compelling Question
          </label>
          <textarea
            value={compellingQuestion}
            onChange={e => dispatch({ type: 'SET_QUESTION', value: e.target.value })}
            onKeyDown={handleKeyDown}
            placeholder="Enter your compelling question — the question your students will investigate…"
            rows={3}
            className="w-full bg-pf-surface-2 border border-pf-border rounded-lg px-4 py-3
                       font-body text-pf-text text-sm leading-relaxed resize-none
                       focus:outline-none focus:border-pf-accent transition-colors
                       placeholder:text-pf-text-muted/50"
          />
          <div className="flex justify-between items-start mt-1.5">
            {compellingQuestion && validationError ? (
              <p className="font-body text-xs text-pf-warning">{validationError}</p>
            ) : (
              <span />
            )}
            <p className="font-mono text-xs text-pf-text-muted ml-auto">
              ⌘↵ to generate
            </p>
          </div>
        </div>

        {/* Sample questions */}
        {samples.length > 0 && (
          <div className="mb-6">
            <p className="font-mono text-xs text-pf-text-muted uppercase tracking-widest mb-2">
              Or try one of these:
            </p>
            <div className="flex flex-wrap gap-2">
              {samples.map((q, i) => (
                <button
                  key={i}
                  onClick={() => dispatch({ type: 'SET_QUESTION', value: q })}
                  className="font-body text-xs text-pf-text-muted border border-pf-border rounded-full
                             px-3 py-1.5 hover:border-pf-accent hover:text-pf-accent transition-colors
                             text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Generate button */}
        <button
          onClick={handleGenerate}
          disabled={!canGenerate}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          <Map size={17} aria-hidden="true" />
          Map the Inquiry Arc
        </button>
      </div>

      <p className="font-mono text-xs text-pf-text-muted mt-6 text-center">
        Requires <code className="text-pf-accent">VITE_ANTHROPIC_API_KEY</code> in your .env file
      </p>
    </div>
  )
}

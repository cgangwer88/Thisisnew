import React, { useState } from 'react'
import { ArrowLeft, CheckCircle, BookOpen } from 'lucide-react'
import { useApp } from '../App.jsx'
import { useStudentProgress } from '../hooks/useStudentProgress.js'
import MasteryRing from './MasteryRing.jsx'

export default function CheckpointDetail() {
  const { state, dispatch } = useApp()
  const { recordAttempt } = useStudentProgress()
  const { activeCheckpoint, studentProgress } = state

  const [response, setResponse] = useState('')
  const [showExample, setShowExample] = useState(false)
  const [selfAssessed, setSelfAssessed] = useState(null) // null | true | false

  if (!activeCheckpoint) return null

  const progress = studentProgress[activeCheckpoint.id]
  const mastered = progress?.mastered === true
  const attempts = progress?.attempts || []
  const masteryValue = mastered ? 1 : Math.min(0.75, attempts.length * 0.25)

  function handleSubmit() {
    if (!response.trim() || selfAssessed === null) return
    recordAttempt(activeCheckpoint.id, response.trim(), selfAssessed === true)
    dispatch({ type: 'NAVIGATE', view: 'studentPathway' })
  }

  return (
    <div className="min-h-screen bg-pf-bg">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Back nav */}
        <button
          onClick={() => dispatch({ type: 'NAVIGATE', view: 'studentPathway' })}
          className="flex items-center gap-2 text-pf-text-muted hover:text-pf-accent transition-colors mb-6"
        >
          <ArrowLeft size={16} />
          <span className="font-body text-sm">Back to Pathway</span>
        </button>

        {/* Header card */}
        <div className="card mb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <p className="font-mono text-xs text-pf-accent uppercase tracking-widest mb-1">
                Skill Checkpoint
              </p>
              <h1 className="font-display text-xl text-pf-text mb-1">
                {activeCheckpoint.skill}
              </h1>
              <p className="font-body text-xs text-pf-text-muted">
                {activeCheckpoint.parentQuestion}
              </p>
              {mastered && (
                <div className="flex items-center gap-2 text-pf-success text-sm mt-2">
                  <CheckCircle size={15} />
                  <span className="font-body">Mastered</span>
                </div>
              )}
            </div>
            <MasteryRing
              progress={masteryValue}
              mastered={mastered}
              size={60}
              strokeWidth={5}
              label={mastered ? null : `${attempts.length}`}
            />
          </div>
        </div>

        {/* Task prompt */}
        <div className="card mb-4">
          <p className="font-mono text-xs text-pf-text-muted uppercase tracking-widest mb-2">
            Your Task
          </p>
          <p className="font-body text-pf-text leading-relaxed">
            {activeCheckpoint.prompt}
          </p>
        </div>

        {/* Example response toggle */}
        {activeCheckpoint.exampleResponse && (
          <div className="mb-4">
            <button
              onClick={() => setShowExample(v => !v)}
              className="flex items-center gap-2 text-pf-accent hover:text-pf-accent-dim text-sm font-body transition-colors"
            >
              <BookOpen size={14} />
              {showExample ? 'Hide example response' : 'See example response'}
            </button>
            {showExample && (
              <div className="mt-2 card border-pf-accent/20 bg-pf-surface-2">
                <p className="font-body text-sm text-pf-text-muted leading-relaxed italic">
                  {activeCheckpoint.exampleResponse}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Rubric */}
        {activeCheckpoint.rubric && (
          <div className="card mb-4 border-pf-border/60">
            <p className="font-mono text-xs text-pf-text-muted uppercase tracking-widest mb-1">
              Mastery Criteria
            </p>
            <p className="font-body text-sm text-pf-text-muted leading-relaxed">
              {activeCheckpoint.rubric}
            </p>
          </div>
        )}

        {/* Response area (only if not mastered) */}
        {!mastered && (
          <>
            <div className="card mb-4">
              <label className="font-mono text-xs text-pf-text-muted uppercase tracking-widest mb-2 block">
                Your Response
              </label>
              <textarea
                value={response}
                onChange={e => setResponse(e.target.value)}
                placeholder="Write your response here…"
                rows={6}
                className="w-full bg-transparent font-body text-pf-text text-sm leading-relaxed
                           border-none outline-none resize-none placeholder:text-pf-text-muted/50"
              />
            </div>

            {/* Self-assessment (appears after response is written) */}
            {response.trim() && (
              <div className="card mb-6">
                <p className="font-mono text-xs text-pf-text-muted uppercase tracking-widest mb-3">
                  Self-Assessment
                </p>
                <p className="font-body text-sm text-pf-text-muted mb-4">
                  Review the mastery criteria above. How confident are you in your response?
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setSelfAssessed(false)}
                    className={`py-3 px-4 rounded-lg border text-sm font-body transition-colors
                      ${selfAssessed === false
                        ? 'border-pf-warning bg-pf-warning/10 text-pf-warning'
                        : 'border-pf-border text-pf-text-muted hover:border-pf-warning hover:text-pf-warning'
                      }`}
                  >
                    Still building
                  </button>
                  <button
                    onClick={() => setSelfAssessed(true)}
                    className={`py-3 px-4 rounded-lg border text-sm font-body transition-colors
                      ${selfAssessed === true
                        ? 'border-pf-success bg-pf-success/10 text-pf-success'
                        : 'border-pf-border text-pf-text-muted hover:border-pf-success hover:text-pf-success'
                      }`}
                  >
                    I've got it
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={!response.trim() || selfAssessed === null}
              className="btn-primary w-full disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Submit Response
            </button>
          </>
        )}

        {/* Already mastered */}
        {mastered && (
          <div className="card text-center border-pf-success/30 bg-pf-success/5">
            <CheckCircle className="text-pf-success mx-auto mb-3" size={36} />
            <p className="font-display text-xl text-pf-success mb-1">Checkpoint Mastered</p>
            <p className="font-body text-sm text-pf-text-muted mb-5">
              You've demonstrated mastery of this skill.
            </p>
            <button
              onClick={() => dispatch({ type: 'NAVIGATE', view: 'studentPathway' })}
              className="btn-secondary"
            >
              Continue the Journey
            </button>
          </div>
        )}

        {/* Previous attempts */}
        {attempts.length > 0 && !mastered && (
          <div className="mt-8">
            <p className="font-mono text-xs text-pf-text-muted uppercase tracking-widest mb-3">
              Previous Attempts ({attempts.length})
            </p>
            <div className="space-y-2">
              {attempts.map((attempt, i) => (
                <div key={i} className="card bg-pf-surface-2 border-pf-border/40">
                  <p className="font-mono text-xs text-pf-text-muted mb-1">Attempt {i + 1}</p>
                  <p className="font-body text-sm text-pf-text leading-relaxed">{attempt}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

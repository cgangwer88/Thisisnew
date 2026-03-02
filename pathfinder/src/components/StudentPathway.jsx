import React, { useState } from 'react'
import { ArrowLeft, Trophy, BookOpen } from 'lucide-react'
import { useApp } from '../App.jsx'
import CheckpointCard from './CheckpointCard.jsx'
import MasteryRing from './MasteryRing.jsx'
import { calculatePathwayMastery, extractAllCheckpoints } from '../utils/masteryCalculator.js'

const JOURNAL_KEY = 'pathfinder_inquiry_journal'

export default function StudentPathway() {
  const { state, dispatch } = useApp()
  const { inquiryArc, studentProgress } = state

  const [journalOpen, setJournalOpen] = useState(false)
  const [journal, setJournal] = useState(() => {
    try { return localStorage.getItem(JOURNAL_KEY) || '' } catch (_) { return '' }
  })

  if (!inquiryArc) return null

  const allCheckpoints = extractAllCheckpoints(inquiryArc)
  const pathwayMastery = calculatePathwayMastery(studentProgress, allCheckpoints)
  const totalMastered = allCheckpoints.filter(cp => studentProgress[cp.id]?.mastered).length
  const isComplete = pathwayMastery >= 0.85

  function saveJournal(val) {
    setJournal(val)
    try { localStorage.setItem(JOURNAL_KEY, val) } catch (_) {}
  }

  let stopNumber = 0

  return (
    <div className="min-h-screen bg-pf-bg">
      {/* Header */}
      <header className="bg-pf-surface border-b border-pf-border px-5 py-3 flex items-center justify-between">
        <button
          onClick={() => dispatch({ type: 'NAVIGATE', view: 'results' })}
          className="flex items-center gap-2 text-pf-text-muted hover:text-pf-accent transition-colors"
        >
          <ArrowLeft size={15} />
          <span className="font-body text-sm">Teacher View</span>
        </button>

        <div className="text-center min-w-0 px-4">
          <p className="font-display text-base text-pf-text truncate">Your Inquiry Trail</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setJournalOpen(v => !v)}
            className="flex items-center gap-2 text-pf-text-muted hover:text-pf-accent transition-colors"
          >
            <BookOpen size={16} />
            <span className="font-body text-sm hidden sm:inline">Journal</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <p className="font-mono text-xs text-pf-text-muted">Progress</p>
              <p className="font-display text-sm text-pf-accent">
                {totalMastered}/{allCheckpoints.length}
              </p>
            </div>
            <MasteryRing
              progress={pathwayMastery}
              mastered={isComplete}
              size={44}
              strokeWidth={4}
              label={`${Math.round(pathwayMastery * 100)}%`}
            />
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Compelling question banner */}
        <div className="rounded-xl border border-pf-accent/30 bg-pf-accent/5 p-5 mb-8 text-center">
          <p className="font-mono text-xs text-pf-accent uppercase tracking-widest mb-2">
            Your Inquiry Question
          </p>
          <p className="font-display text-xl text-pf-text leading-snug">
            {inquiryArc.compellingQuestion}
          </p>
        </div>

        {/* Journal panel */}
        {journalOpen && (
          <div className="card mb-6 border-pf-accent/20">
            <div className="flex items-center justify-between mb-3">
              <p className="font-mono text-xs text-pf-accent uppercase tracking-widest">
                My Inquiry Journal
              </p>
              <button
                onClick={() => setJournalOpen(false)}
                className="font-mono text-xs text-pf-text-muted hover:text-pf-accent transition-colors"
              >
                Close
              </button>
            </div>
            <textarea
              value={journal}
              onChange={e => saveJournal(e.target.value)}
              placeholder="Jot down your thinking, questions, and discoveries as you explore…"
              rows={6}
              className="w-full bg-transparent font-body text-pf-text text-sm leading-relaxed
                         border-none outline-none resize-none placeholder:text-pf-text-muted/50"
            />
          </div>
        )}

        {/* Supporting questions as trail sections */}
        <div className="space-y-8">
          {inquiryArc.supportingQuestions?.map((sq, sqIdx) => (
            <div key={sq.id || sqIdx}>
              {/* Section header */}
              <div className="flex items-center gap-3 mb-3">
                <div className="flex-1 h-px bg-pf-border" />
                <div className="rounded-lg border border-pf-accent/20 bg-pf-surface-2 px-4 py-2 max-w-sm">
                  <p className="font-display text-sm text-pf-accent text-center leading-snug">
                    {sq.question}
                  </p>
                </div>
                <div className="flex-1 h-px bg-pf-border" />
              </div>

              {/* Checkpoints */}
              <div className="space-y-2">
                {sq.skillCheckpoints?.map(cp => {
                  stopNumber++
                  const currentStop = stopNumber
                  const checkpoint = {
                    ...cp,
                    parentQuestionId: sq.id,
                    parentQuestion: sq.question,
                  }
                  return (
                    <CheckpointCard
                      key={cp.id}
                      checkpoint={checkpoint}
                      stopNumber={currentStop}
                      onClick={() => dispatch({ type: 'SET_ACTIVE_CHECKPOINT', checkpoint })}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Performance task destination */}
        {inquiryArc.performanceTask && (
          <div className="mt-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-pf-success/30" />
              <Trophy className="text-pf-success" size={20} />
              <div className="flex-1 h-px bg-pf-success/30" />
            </div>

            <div className={`rounded-xl border p-5 ${
              isComplete
                ? 'border-pf-success/40 bg-pf-success/5'
                : 'border-pf-border bg-pf-surface'
            }`}>
              <p className="font-mono text-xs text-pf-success uppercase tracking-widest mb-2">
                Final Destination — Performance Task
              </p>
              <p className="font-display text-lg text-pf-text mb-2">
                {inquiryArc.performanceTask.title}
              </p>
              <p className="font-body text-sm text-pf-text-muted leading-relaxed mb-4">
                {inquiryArc.performanceTask.description}
              </p>

              {inquiryArc.performanceTask.successCriteria?.length > 0 && (
                <ul className="space-y-1.5">
                  {inquiryArc.performanceTask.successCriteria.map((c, i) => (
                    <li key={i} className="flex items-start gap-2 font-body text-xs text-pf-text-muted">
                      <span className="text-pf-success mt-0.5 flex-shrink-0">▸</span>
                      {c}
                    </li>
                  ))}
                </ul>
              )}

              {isComplete && (
                <div className="mt-5 p-4 rounded-lg border border-pf-success/40 bg-pf-success/10 text-center">
                  <Trophy className="text-pf-success mx-auto mb-2" size={28} />
                  <p className="font-display text-lg text-pf-success">Trail Complete!</p>
                  <p className="font-body text-xs text-pf-text-muted mt-1">
                    You've demonstrated mastery across the inquiry arc. Time for the performance task.
                  </p>
                </div>
              )}

              {!isComplete && totalMastered > 0 && (
                <p className="font-body text-xs text-pf-text-muted mt-4 text-center italic">
                  Master {allCheckpoints.length - totalMastered} more checkpoint{allCheckpoints.length - totalMastered !== 1 ? 's' : ''} to unlock this destination.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

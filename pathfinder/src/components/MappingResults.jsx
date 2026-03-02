import React from 'react'
import { ArrowLeft, Users, Map } from 'lucide-react'
import { useApp } from '../App.jsx'
import StandardsMap from './StandardsMap.jsx'
import InquiryArcVisual from './InquiryArcVisual.jsx'

export default function MappingResults() {
  const { state, dispatch } = useApp()
  const { inquiryArc, gradeLevel, subject } = state

  if (!inquiryArc) return null

  const totalCheckpoints = inquiryArc.supportingQuestions?.reduce(
    (sum, sq) => sum + (sq.skillCheckpoints?.length || 0), 0
  ) || 0

  return (
    <div className="min-h-screen bg-pf-bg flex flex-col">
      {/* Top bar */}
      <header className="bg-pf-surface border-b border-pf-border px-5 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={() => dispatch({ type: 'RESET' })}
            className="flex items-center gap-2 text-pf-text-muted hover:text-pf-accent transition-colors flex-shrink-0"
          >
            <ArrowLeft size={15} />
            <span className="font-body text-sm">New Map</span>
          </button>
          <div className="h-4 w-px bg-pf-border" />
          <div className="min-w-0">
            <span className="font-mono text-xs text-pf-text-muted">Grade {gradeLevel} · {subject}</span>
          </div>
        </div>

        <button
          onClick={() => dispatch({ type: 'NAVIGATE', view: 'studentPathway' })}
          className="btn-primary flex items-center gap-2 py-2 text-sm flex-shrink-0"
        >
          <Users size={15} />
          Student View
        </button>
      </header>

      {/* 3-panel layout */}
      <div className="flex-1 grid grid-cols-[270px_1fr_260px] overflow-hidden">

        {/* Left: Standards Map */}
        <aside className="bg-pf-surface border-r border-pf-border p-4 overflow-y-auto">
          <StandardsMap standardsMapping={inquiryArc.standardsMapping} />
        </aside>

        {/* Center: Inquiry Arc */}
        <main className="p-6 overflow-y-auto">
          <InquiryArcVisual inquiryArc={inquiryArc} />
        </main>

        {/* Right: Teacher Tools */}
        <aside className="bg-pf-surface border-l border-pf-border p-4 overflow-y-auto">
          <div className="mb-1 pb-2 border-b border-pf-border">
            <span className="font-mono text-xs text-pf-accent uppercase tracking-widest">
              Teacher Tools
            </span>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-2 gap-2 mt-4 mb-5">
            {[
              { value: inquiryArc.supportingQuestions?.length || 0, label: 'Questions' },
              { value: totalCheckpoints, label: 'Checkpoints' },
              { value: inquiryArc.standardsMapping?.length || 0, label: 'Standards' },
              { value: '85%', label: 'Mastery bar', isGreen: true },
            ].map(({ value, label, isGreen }) => (
              <div key={label} className="bg-pf-surface-2 border border-pf-border rounded-lg p-3 text-center">
                <p className={`font-display text-xl ${isGreen ? 'text-pf-success' : 'text-pf-accent'}`}>
                  {value}
                </p>
                <p className="font-mono text-xs text-pf-text-muted">{label}</p>
              </div>
            ))}
          </div>

          {/* Pedagogical notes */}
          {inquiryArc.inquiryNotes && (
            <div className="mb-5">
              <p className="font-mono text-xs text-pf-text-muted uppercase tracking-widest mb-2">
                Pedagogical Notes
              </p>
              <p className="font-body text-xs text-pf-text-muted leading-relaxed">
                {inquiryArc.inquiryNotes}
              </p>
            </div>
          )}

          {/* Transfer goal */}
          {inquiryArc.transferGoal && (
            <div className="mb-5 p-3 bg-pf-surface-2 rounded-lg border border-pf-border/60">
              <p className="font-mono text-xs text-pf-text-muted uppercase tracking-widest mb-1">
                Transfer Goal
              </p>
              <p className="font-body text-xs text-pf-text-muted italic leading-relaxed">
                {inquiryArc.transferGoal}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-2">
            <button
              onClick={() => dispatch({ type: 'NAVIGATE', view: 'studentPathway' })}
              className="btn-secondary w-full text-sm py-2.5 flex items-center justify-center gap-2"
            >
              <Users size={14} />
              Launch Student View
            </button>
            <button
              onClick={() => window.print()}
              className="btn-secondary w-full text-sm py-2.5 flex items-center justify-center gap-2"
            >
              <Map size={14} />
              Print Trail Map
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}

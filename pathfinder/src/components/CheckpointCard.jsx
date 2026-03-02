import React from 'react'
import { useApp } from '../App.jsx'
import { calculateCheckpointMastery } from '../utils/masteryCalculator.js'
import MasteryRing from './MasteryRing.jsx'

export default function CheckpointCard({ checkpoint, stopNumber, onClick }) {
  const { state } = useApp()
  const progress = state.studentProgress[checkpoint.id]
  const masteryValue = calculateCheckpointMastery(progress)
  const mastered = progress?.mastered === true

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all duration-200 text-left
        group hover:border-pf-accent hover:bg-pf-surface-2
        ${mastered
          ? 'bg-pf-surface border-pf-success/40'
          : 'bg-pf-surface border-pf-border'
        }`}
    >
      {/* Stop number */}
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
          font-mono text-xs font-bold transition-colors
          ${mastered
            ? 'bg-pf-success text-pf-bg'
            : 'bg-pf-surface-2 text-pf-accent border border-pf-accent/40'
          }`}
      >
        {stopNumber}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="font-display text-sm text-pf-accent truncate group-hover:text-pf-accent">
          {checkpoint.skill}
        </p>
        <p className="font-body text-xs text-pf-text-muted leading-snug mt-0.5 line-clamp-2">
          {checkpoint.prompt}
        </p>
      </div>

      {/* Mastery ring */}
      <div className="flex-shrink-0">
        <MasteryRing
          progress={masteryValue}
          mastered={mastered}
          size={40}
          strokeWidth={3}
        />
      </div>
    </button>
  )
}

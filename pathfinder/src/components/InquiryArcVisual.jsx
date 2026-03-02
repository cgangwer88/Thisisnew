import React, { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

const TYPE_COLORS = {
  descriptive: '#9A9488',
  constructive: '#C8973A',
  compelling: '#4A9B6F',
}

function QuestionNode({ question, index, isLast, isExpanded, onToggle }) {
  const color = TYPE_COLORS[question.type] || '#C8973A'

  return (
    <div className="relative">
      {/* Vertical connector line to next node */}
      {!isLast && (
        <div
          className="absolute left-5 w-0.5 z-0"
          style={{
            top: '40px',
            height: 'calc(100% - 8px)',
            background: `linear-gradient(to bottom, ${color}60, ${color}20)`,
          }}
        />
      )}

      <button
        onClick={onToggle}
        className="relative z-10 w-full flex items-start gap-3 group mb-1"
      >
        {/* Number circle */}
        <div
          className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center
                     font-display font-bold text-sm border-2 bg-pf-bg transition-colors"
          style={{ borderColor: color, color }}
        >
          {index + 1}
        </div>

        <div className="flex-1 min-w-0 pt-1 text-left">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span
              className="font-mono text-xs px-2 py-0.5 rounded uppercase tracking-wider"
              style={{ color, backgroundColor: `${color}18` }}
            >
              {question.type || 'supporting'}
            </span>
            {question.skillCheckpoints?.length > 0 && (
              <span className="font-mono text-xs text-pf-text-muted">
                {question.skillCheckpoints.length} checkpoint{question.skillCheckpoints.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          <p className="font-display text-sm text-pf-text group-hover:text-pf-accent transition-colors leading-snug">
            {question.question}
          </p>
        </div>

        <div className="flex-shrink-0 pt-2 text-pf-text-muted group-hover:text-pf-accent">
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      {/* Expanded checkpoints */}
      {isExpanded && question.skillCheckpoints?.length > 0 && (
        <div className="ml-[52px] mt-1 mb-4 space-y-2 pl-4 border-l border-pf-border">
          {question.skillCheckpoints.map((cp, i) => (
            <div key={i} className="bg-pf-surface-2 rounded-lg p-3 border border-pf-border/60">
              <p className="font-display text-xs text-pf-accent mb-1">{cp.skill}</p>
              <p className="font-body text-xs text-pf-text-muted leading-snug">{cp.prompt}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function InquiryArcVisual({ inquiryArc }) {
  const [expandedIdx, setExpandedIdx] = useState(null)

  if (!inquiryArc) return null

  const { compellingQuestion, supportingQuestions, performanceTask, learningIntention, transferGoal } = inquiryArc

  return (
    <div className="space-y-0">
      <div className="mb-1 pb-2 border-b border-pf-border">
        <span className="font-mono text-xs text-pf-accent uppercase tracking-widest">
          Inquiry Arc
        </span>
      </div>

      {/* Compelling question anchor */}
      <div className="rounded-xl border border-pf-accent/40 bg-pf-accent/5 p-4 mb-5">
        <p className="font-mono text-xs text-pf-accent uppercase tracking-widest mb-2">
          Compelling Question
        </p>
        <p className="font-display text-lg text-pf-text leading-snug">{compellingQuestion}</p>
        {learningIntention && (
          <p className="font-body text-xs text-pf-text-muted mt-2 leading-relaxed">
            {learningIntention}
          </p>
        )}
      </div>

      {/* Trail connector down */}
      <div className="flex justify-center my-2">
        <div className="w-0.5 h-5 bg-gradient-to-b from-pf-accent/40 to-pf-accent/10" />
      </div>

      {/* Supporting questions as trail nodes */}
      <div className="space-y-3">
        {supportingQuestions?.map((sq, idx) => (
          <QuestionNode
            key={sq.id || idx}
            question={sq}
            index={idx}
            isLast={idx === supportingQuestions.length - 1}
            isExpanded={expandedIdx === idx}
            onToggle={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
          />
        ))}
      </div>

      {/* Trail connector to performance task */}
      <div className="flex justify-center my-3">
        <div className="w-0.5 h-5 bg-gradient-to-b from-pf-accent/10 to-pf-success/40" />
      </div>

      {/* Performance task */}
      {performanceTask && (
        <div className="rounded-xl border border-pf-success/30 bg-pf-success/5 p-4">
          <p className="font-mono text-xs text-pf-success uppercase tracking-widest mb-2">
            Performance Task
          </p>
          <p className="font-display text-base text-pf-text mb-2">{performanceTask.title}</p>
          <p className="font-body text-xs text-pf-text-muted leading-relaxed mb-3">
            {performanceTask.description}
          </p>
          {performanceTask.successCriteria?.length > 0 && (
            <ul className="space-y-1.5">
              {performanceTask.successCriteria.map((c, i) => (
                <li key={i} className="flex items-start gap-2 font-body text-xs text-pf-text-muted">
                  <span className="text-pf-success mt-0.5 flex-shrink-0">▸</span>
                  {c}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Transfer goal */}
      {transferGoal && (
        <div className="mt-4 p-3 border border-dashed border-pf-border rounded-lg">
          <p className="font-mono text-xs text-pf-text-muted uppercase tracking-widest mb-1">
            Transfer Goal
          </p>
          <p className="font-body text-xs text-pf-text-muted italic leading-relaxed">
            {transferGoal}
          </p>
        </div>
      )}
    </div>
  )
}

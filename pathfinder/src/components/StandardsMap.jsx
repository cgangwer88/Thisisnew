import React from 'react'
import { Layers } from 'lucide-react'

export default function StandardsMap({ standardsMapping }) {
  if (!standardsMapping?.length) return null

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-pf-border">
        <Layers size={13} className="text-pf-accent" />
        <span className="font-mono text-xs text-pf-accent uppercase tracking-widest">
          Standards Alignment
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {standardsMapping.map((standard, i) => (
          <div
            key={i}
            className="bg-pf-surface-2 border border-pf-border rounded-lg p-3 border-l-2 border-l-pf-accent"
          >
            <span className="font-mono text-xs text-pf-accent bg-pf-accent/10 px-2 py-0.5 rounded inline-block mb-2">
              {standard.code}
            </span>
            <p className="font-body text-sm text-pf-text leading-snug mb-1">
              {standard.text}
            </p>
            {standard.rationale && (
              <p className="font-body text-xs text-pf-text-muted italic leading-snug">
                {standard.rationale}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 pt-3 border-t border-pf-border text-center">
        <span className="font-mono text-xs text-pf-text-muted">
          {standardsMapping.length} standard{standardsMapping.length !== 1 ? 's' : ''} mapped
        </span>
      </div>
    </div>
  )
}

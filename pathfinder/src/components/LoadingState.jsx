import React, { useState, useEffect } from 'react'

export default function LoadingState({ message = 'Mapping your inquiry arc...' }) {
  const [showLong, setShowLong] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setShowLong(true), 10000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="min-h-screen bg-pf-bg flex flex-col items-center justify-center gap-8 p-8">
      {/* Animated compass rose */}
      <svg
        width="72"
        height="72"
        viewBox="0 0 72 72"
        style={{ animation: 'spin 4s linear infinite' }}
        aria-hidden="true"
      >
        <circle cx="36" cy="36" r="34" fill="none" stroke="#2E3147" strokeWidth="2" />
        <circle cx="36" cy="36" r="5" fill="#C8973A" />
        {/* North pointer — amber */}
        <polygon points="36,4 40,32 32,32" fill="#C8973A" />
        {/* South pointer — muted */}
        <polygon points="36,68 40,40 32,40" fill="#4a4d63" />
        {/* East pointer — muted */}
        <polygon points="68,36 40,32 40,40" fill="#4a4d63" />
        {/* West pointer — muted */}
        <polygon points="4,36 32,32 32,40" fill="#4a4d63" />
      </svg>

      <div className="text-center space-y-2">
        <p className="font-display text-xl text-pf-accent">{message}</p>
        {showLong ? (
          <p className="font-body text-pf-text-muted text-sm">
            This is taking a bit longer than usual — complex questions need more mapping…
          </p>
        ) : (
          <p className="font-body text-pf-text-muted text-sm">
            Claude is charting the terrain…
          </p>
        )}
      </div>

      <div className="flex gap-2" aria-label="Loading">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-pf-accent"
            style={{ animation: `pfPulse 1.4s ease-in-out ${i * 0.2}s infinite` }}
          />
        ))}
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pfPulse {
          0%, 80%, 100% { opacity: 0.25; transform: scale(0.75); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  )
}

import React from 'react'
import { AlertTriangle } from 'lucide-react'
import { useApp } from '../App.jsx'

export default function ErrorState({ message }) {
  const { dispatch } = useApp()

  return (
    <div className="min-h-screen bg-pf-bg flex items-center justify-center p-8">
      <div className="card max-w-lg w-full text-center space-y-5">
        <AlertTriangle className="text-pf-warning mx-auto" size={44} aria-hidden="true" />
        <h2 className="font-display text-xl text-pf-text">Something went wrong</h2>
        <p className="font-body text-pf-text-muted text-sm leading-relaxed whitespace-pre-wrap">
          {message}
        </p>
        <div className="flex gap-3 justify-center pt-2">
          <button
            onClick={() => dispatch({ type: 'SET_ERROR', message: null })}
            className="btn-primary"
          >
            Try Again
          </button>
          <button
            onClick={() => dispatch({ type: 'RESET' })}
            className="btn-secondary"
          >
            Start Over
          </button>
        </div>
      </div>
    </div>
  )
}

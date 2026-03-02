import { useCallback } from 'react'
import { useApp } from '../App.jsx'

export function useStudentProgress() {
  const { dispatch } = useApp()

  const recordAttempt = useCallback((checkpointId, response, selfMastered) => {
    dispatch({
      type: 'UPDATE_PROGRESS',
      checkpointId,
      response,
      mastered: selfMastered,
    })
  }, [dispatch])

  return { recordAttempt }
}

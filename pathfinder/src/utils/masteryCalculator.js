export const MASTERY_THRESHOLD = 0.85

/**
 * Returns a 0–1 mastery value for a single checkpoint's progress record.
 * Full mastery (1.0) only when explicitly self-assessed as mastered.
 * Partial credit builds toward 0.75 on repeated attempts.
 */
export function calculateCheckpointMastery(progressRecord) {
  if (!progressRecord) return 0
  if (progressRecord.mastered) return 1
  const attempts = progressRecord.attempts?.length || 0
  return Math.min(0.75, attempts * 0.25)
}

/**
 * Returns 0–1 representing the fraction of all checkpoints that are mastered.
 */
export function calculatePathwayMastery(studentProgress, allCheckpoints) {
  if (!allCheckpoints?.length) return 0
  const mastered = allCheckpoints.filter(cp => studentProgress[cp.id]?.mastered === true).length
  return mastered / allCheckpoints.length
}

/**
 * Flattens all skillCheckpoints from the inquiry arc into a single array,
 * annotating each with its parent supporting question.
 */
export function extractAllCheckpoints(inquiryArc) {
  if (!inquiryArc?.supportingQuestions) return []
  return inquiryArc.supportingQuestions.flatMap(sq =>
    (sq.skillCheckpoints || []).map(cp => ({
      ...cp,
      parentQuestionId: sq.id,
      parentQuestion: sq.question,
    }))
  )
}

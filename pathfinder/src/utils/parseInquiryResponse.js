/**
 * Parses Claude's API response text into a structured inquiry arc object.
 * Claude is instructed to return JSON wrapped in a ```json ... ``` code fence.
 * Falls back to raw JSON parsing if no fence is found.
 */
export function parseInquiryResponse(rawText) {
  // Try to extract JSON from a code fence first
  const fenceMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/)
  const jsonString = fenceMatch ? fenceMatch[1].trim() : rawText.trim()

  let parsed
  try {
    parsed = JSON.parse(jsonString)
  } catch (e) {
    throw new Error(`Could not parse the response as JSON. Raw response: ${rawText.slice(0, 200)}...`)
  }

  // Validate required top-level fields
  const required = ['compellingQuestion', 'standardsMapping', 'supportingQuestions', 'performanceTask']
  for (const field of required) {
    if (!parsed[field]) {
      throw new Error(`Response is missing required field: "${field}"`)
    }
  }

  // Normalize IDs on supporting questions and their checkpoints
  parsed.supportingQuestions = parsed.supportingQuestions.map((sq, sqIdx) => ({
    ...sq,
    id: sq.id || `sq-${sqIdx}`,
    skillCheckpoints: (sq.skillCheckpoints || []).map((cp, cpIdx) => ({
      ...cp,
      id: cp.id || `sq-${sqIdx}-cp-${cpIdx}`,
    })),
  }))

  return parsed
}

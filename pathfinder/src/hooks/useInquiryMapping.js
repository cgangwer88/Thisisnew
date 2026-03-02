import { useCallback } from 'react'
import { useApp } from '../App.jsx'
import { parseInquiryResponse } from '../utils/parseInquiryResponse.js'
import { VIRGINIA_SOL } from '../data/standardsReference.js'

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'
const MODEL = 'claude-sonnet-4-20250514'

function buildSystemPrompt() {
  return `You are an expert curriculum designer specializing in inquiry-based learning using the C3 Framework (College, Career, and Civic Life). You design rigorous, standards-aligned inquiry arcs grounded in backward design (UbD) and science of learning principles.

You MUST respond with ONLY a valid JSON object wrapped in a markdown code fence. Format:

\`\`\`json
{ ... }
\`\`\`

Do not include any text before or after the JSON block. The JSON must exactly match this structure:

{
  "compellingQuestion": "string — the teacher's question, refined for clarity and investigability if needed",
  "learningIntention": "string — 'Students are learning to...' framed for teacher use (2–3 sentences)",
  "transferGoal": "string — what students can do independently after this inquiry",
  "inquiryNotes": "string — 2–3 sentences of pedagogical guidance: what makes this inquiry rich, where students typically struggle, what to watch for",
  "standardsMapping": [
    {
      "code": "standard code (use the codes provided)",
      "text": "standard description",
      "rationale": "1 sentence explaining why this standard fits the inquiry"
    }
  ],
  "supportingQuestions": [
    {
      "id": "sq-0",
      "question": "a supporting question that advances the inquiry",
      "type": "descriptive | constructive | compelling",
      "skillCheckpoints": [
        {
          "id": "sq-0-cp-0",
          "skill": "skill name (e.g. Historical Sourcing, Causation, Argument from Evidence, Geographic Reasoning)",
          "prompt": "specific task or question for the student to respond to — must be answerable in 2–4 sentences",
          "exampleResponse": "a model student response demonstrating mastery",
          "rubric": "brief mastery criteria (1–2 sentences)"
        }
      ]
    }
  ],
  "performanceTask": {
    "title": "task name",
    "description": "the culminating transfer task where students answer the compelling question with evidence",
    "successCriteria": ["criterion 1", "criterion 2", "criterion 3"]
  }
}

Design rules:
1. Create 3–4 supporting questions that build sequentially — each one deepens or reframes the compelling question
2. Progress cognitive demand: descriptive questions first (sourcing, comprehension), constructive questions in the middle (causation, perspective), compelling questions at the end (argument, evaluation)
3. Each supporting question should have 2 skill checkpoints
4. Map 3–5 standards — choose only the most directly relevant
5. The performance task requires genuine transfer — not recall, but disciplinary thinking to answer the compelling question
6. Grade the vocabulary and cognitive load appropriately for the grade level provided`
}

function buildUserPrompt(gradeLevel, subject, compellingQuestion) {
  const gradeStandards = VIRGINIA_SOL[subject]?.[gradeLevel]
  const standardsList = gradeStandards?.standards
    .map(s => `${s.code}: ${s.text}`)
    .join('\n') || 'No specific standards available for this grade/subject'

  return `Create a complete inquiry arc for:

Grade Level: ${gradeLevel}
Subject: ${subject}
Compelling Question: "${compellingQuestion}"

Relevant Virginia SOL Standards to map against:
${standardsList}

Select the 3–5 most relevant standards and explain each one's connection to the inquiry.`
}

export function useInquiryMapping() {
  const { dispatch } = useApp()

  const generateMapping = useCallback(async (gradeLevel, subject, compellingQuestion) => {
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY

    if (!apiKey) {
      dispatch({
        type: 'SET_ERROR',
        message: 'API key not found. Create a .env file in the pathfinder/ directory with:\nVITE_ANTHROPIC_API_KEY=your_key_here\n\nGet your key at https://console.anthropic.com',
      })
      return
    }

    dispatch({ type: 'SET_LOADING', value: true })

    try {
      const response = await fetch(ANTHROPIC_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 4096,
          system: buildSystemPrompt(),
          messages: [
            {
              role: 'user',
              content: buildUserPrompt(gradeLevel, subject, compellingQuestion),
            },
          ],
        }),
      })

      if (!response.ok) {
        let errMessage = `API error: ${response.status}`
        try {
          const errBody = await response.json()
          errMessage = errBody.error?.message || errMessage
        } catch (_) {}
        throw new Error(errMessage)
      }

      const data = await response.json()
      const rawText = data.content?.[0]?.text
      if (!rawText) throw new Error('Empty response from Claude')

      const arc = parseInquiryResponse(rawText)
      dispatch({ type: 'SET_INQUIRY_ARC', arc })
    } catch (err) {
      dispatch({ type: 'SET_ERROR', message: err.message })
    }
  }, [dispatch])

  return { generateMapping }
}

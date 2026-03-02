import React from 'react'

/**
 * SVG donut ring showing mastery progress.
 *
 * @param {number}  progress     - 0 to 1
 * @param {number}  size         - diameter in px (default 48)
 * @param {number}  strokeWidth  - ring thickness (default 4)
 * @param {boolean} mastered     - override to full gold ring
 * @param {string}  label        - text to render in the center
 */
export default function MasteryRing({
  progress = 0,
  size = 48,
  strokeWidth = 4,
  mastered = false,
  label = null,
}) {
  const r = (size - strokeWidth * 2) / 2
  const circumference = 2 * Math.PI * r
  const displayProgress = mastered ? 1 : Math.min(1, Math.max(0, progress))
  const dashOffset = circumference * (1 - displayProgress)
  const cx = size / 2

  const ringColor = mastered
    ? '#C8973A'
    : progress >= 0.85
      ? '#4A9B6F'
      : '#C8973A'

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-label={`Mastery: ${Math.round(displayProgress * 100)}%`}
    >
      {/* Track */}
      <circle
        cx={cx}
        cy={cx}
        r={r}
        fill="none"
        stroke="#2E3147"
        strokeWidth={strokeWidth}
      />
      {/* Progress arc */}
      <circle
        cx={cx}
        cy={cx}
        r={r}
        fill="none"
        stroke={ringColor}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        strokeLinecap="round"
        transform={`rotate(-90 ${cx} ${cx})`}
        style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.3s ease' }}
      />
      {/* Center content */}
      {mastered && !label && (
        <text
          x={cx}
          y={cx}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#C8973A"
          fontSize={size * 0.34}
        >
          ✓
        </text>
      )}
      {label && (
        <text
          x={cx}
          y={cx}
          textAnchor="middle"
          dominantBaseline="central"
          fill={mastered ? '#C8973A' : '#E8E4D9'}
          fontSize={size * 0.22}
          fontFamily="JetBrains Mono, monospace"
        >
          {label}
        </text>
      )}
    </svg>
  )
}

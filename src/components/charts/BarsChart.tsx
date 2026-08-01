import { useState } from 'react'

export interface Bar {
  label: string
  value: number
}

interface BarsChartProps {
  bars: Bar[]
  yLabel?: string
  valueFormat?: (v: number) => string
  hue?: string
  highlightIndex?: number | null
}

const W = 560
const H = 280
const PAD = { top: 16, right: 20, bottom: 40, left: 44 }

export default function BarsChart({ bars, yLabel, valueFormat, hue = 'var(--color-data-blue)', highlightIndex = null }: BarsChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const activeIdx = hoverIdx ?? highlightIndex
  const max = Math.max(...bars.map((b) => b.value), 0.0001) * 1.15
  const fmt = valueFormat ?? ((v: number) => v.toFixed(2))

  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const gap = 14
  const bw = (innerW - gap * (bars.length - 1)) / bars.length

  const yAt = (v: number) => PAD.top + innerH - (v / max) * innerH

  const ticks = 4
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => (max * i) / ticks)

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none">
        {yTicks.map((t, i) => (
          <g key={i}>
            <line x1={PAD.left} x2={W - PAD.right} y1={yAt(t)} y2={yAt(t)} stroke="var(--color-line)" strokeWidth={1} />
            <text x={PAD.left - 8} y={yAt(t) + 3} textAnchor="end" fontSize="9" fill="var(--color-muted)">
              {fmt(t)}
            </text>
          </g>
        ))}
        <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--color-line)" strokeWidth={1} />
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={H - PAD.bottom}
          y2={H - PAD.bottom}
          stroke="var(--color-line)"
          strokeWidth={1}
        />

        {bars.map((b, i) => {
          const x = PAD.left + i * (bw + gap)
          const y = yAt(b.value)
          const h = H - PAD.bottom - y
          const intensity = 0.4 + 0.6 * (b.value / max)
          return (
            <g
              key={i}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <rect x={x} y={PAD.top} width={bw} height={innerH} fill="transparent" />
              <rect
                x={x}
                y={y}
                width={bw}
                height={Math.max(2, h)}
                rx={4}
                fill={hue}
                opacity={activeIdx === null || activeIdx === i ? intensity : intensity * 0.35}
              />
              {highlightIndex === i && hoverIdx === null && (
                <rect x={x - 1.5} y={y - 1.5} width={bw + 3} height={Math.max(2, h) + 3} rx={5} fill="none" stroke="var(--color-lime-ink)" strokeWidth={1.5} />
              )}
              <text
                x={x + bw / 2}
                y={H - PAD.bottom + 14}
                textAnchor="middle"
                fontSize="9"
                fill={highlightIndex === i ? 'var(--color-lime-ink)' : 'var(--color-muted)'}
              >
                {b.label}
              </text>
              {activeIdx === i && (
                <text x={x + bw / 2} y={y - 6} textAnchor="middle" fontSize="10" fill="var(--color-paper)">
                  {fmt(b.value)}
                </text>
              )}
            </g>
          )
        })}

        {yLabel && (
          <text
            x={12}
            y={(H - PAD.bottom + PAD.top) / 2}
            textAnchor="middle"
            fontSize="10"
            fill="var(--color-muted)"
            transform={`rotate(-90 12 ${(H - PAD.bottom + PAD.top) / 2})`}
          >
            {yLabel}
          </text>
        )}
      </svg>
    </div>
  )
}

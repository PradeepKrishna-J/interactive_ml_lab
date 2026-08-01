import { useMemo, useRef, useState } from 'react'

export interface Series {
  label: string
  color: string
  data: number[]
}

export interface Pinned {
  index: number
  label?: string
  color?: string
}

interface LineChartProps {
  series: Series[]
  xLabel?: string
  yLabel?: string
  yFormat?: (v: number) => string
  xTickLabels?: string[]
  pinned?: Pinned
}

const W = 560
const H = 280
const PAD = { top: 20, right: 20, bottom: 36, left: 44 }

export default function LineChart({ series, xLabel, yLabel, yFormat, xTickLabels, pinned }: LineChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  const n = series[0]?.data.length ?? 0
  const { min, max } = useMemo(() => {
    let mn = Infinity
    let mx = -Infinity
    for (const s of series) {
      for (const v of s.data) {
        if (v < mn) mn = v
        if (v > mx) mx = v
      }
    }
    if (mn === mx) {
      mn -= 1
      mx += 1
    }
    const pad = (mx - mn) * 0.12
    return { min: mn - pad, max: mx + pad }
  }, [series])

  const xAt = (i: number) => PAD.left + (i / Math.max(1, n - 1)) * (W - PAD.left - PAD.right)
  const yAt = (v: number) => H - PAD.bottom - ((v - min) / (max - min)) * (H - PAD.top - PAD.bottom)

  const pathFor = (data: number[]) =>
    data.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(2)} ${yAt(v).toFixed(2)}`).join(' ')

  const ticks = 4
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => min + ((max - min) * i) / ticks)
  const fmt = yFormat ?? ((v: number) => v.toFixed(1))

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg || n === 0) return
    const rect = svg.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * W
    const t = (relX - PAD.left) / (W - PAD.left - PAD.right)
    const idx = Math.round(t * (n - 1))
    setHoverIdx(Math.max(0, Math.min(n - 1, idx)))
  }

  return (
    <div className="w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto touch-none select-none"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {yTicks.map((t, i) => (
          <g key={i}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={yAt(t)}
              y2={yAt(t)}
              stroke="var(--color-line)"
              strokeWidth={1}
            />
            <text x={PAD.left - 8} y={yAt(t) + 3} textAnchor="end" fontSize="9" fill="var(--color-muted)">
              {fmt(t)}
            </text>
          </g>
        ))}

        <line
          x1={PAD.left}
          x2={PAD.left}
          y1={PAD.top}
          y2={H - PAD.bottom}
          stroke="var(--color-line)"
          strokeWidth={1}
        />
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={H - PAD.bottom}
          y2={H - PAD.bottom}
          stroke="var(--color-line)"
          strokeWidth={1}
        />

        {hoverIdx !== null && (
          <line
            x1={xAt(hoverIdx)}
            x2={xAt(hoverIdx)}
            y1={PAD.top}
            y2={H - PAD.bottom}
            stroke="var(--color-muted)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}

        {series.map((s) => (
          <path
            key={s.label}
            d={pathFor(s.data)}
            fill="none"
            stroke={s.color}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {hoverIdx !== null &&
          series.map((s) => (
            <circle
              key={s.label}
              cx={xAt(hoverIdx)}
              cy={yAt(s.data[hoverIdx])}
              r={4}
              fill={s.color}
              stroke="var(--color-ink)"
              strokeWidth={1.5}
            />
          ))}

        {pinned && series[0] && pinned.index >= 0 && pinned.index < n && (
          <g>
            <line
              x1={xAt(pinned.index)}
              x2={xAt(pinned.index)}
              y1={PAD.top}
              y2={yAt(series[0].data[pinned.index])}
              stroke={pinned.color ?? 'var(--color-lime-ink)'}
              strokeWidth={1.2}
              strokeDasharray="3 3"
              opacity={0.8}
            />
            <line
              x1={PAD.left}
              x2={xAt(pinned.index)}
              y1={yAt(series[0].data[pinned.index])}
              y2={yAt(series[0].data[pinned.index])}
              stroke={pinned.color ?? 'var(--color-lime-ink)'}
              strokeWidth={1.2}
              strokeDasharray="3 3"
              opacity={0.8}
            />
            <circle
              cx={xAt(pinned.index)}
              cy={yAt(series[0].data[pinned.index])}
              r={5.5}
              fill={pinned.color ?? 'var(--color-lime-ink)'}
              stroke="var(--color-surface)"
              strokeWidth={2}
            />
            {pinned.label && (
              <text
                x={xAt(pinned.index)}
                y={yAt(series[0].data[pinned.index]) - 12}
                textAnchor="middle"
                fontSize="10"
                fontWeight={600}
                fill={pinned.color ?? 'var(--color-lime-ink)'}
              >
                {pinned.label}
              </text>
            )}
          </g>
        )}

        {xLabel && (
          <text x={(W + PAD.left - PAD.right) / 2} y={H - 4} textAnchor="middle" fontSize="10" fill="var(--color-muted)">
            {xLabel}
          </text>
        )}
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

      <div className="flex items-center justify-between mt-2 min-h-5">
        <div className="flex items-center gap-4">
          {series.length > 1 &&
            series.map((s) => (
              <div key={s.label} className="flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
                <span className="inline-block w-2 h-2 rounded-full" style={{ background: s.color }} />
                {s.label}
              </div>
            ))}
        </div>
        <div className="text-xs font-mono text-[var(--color-muted)]">
          {hoverIdx !== null
            ? `${xTickLabels?.[hoverIdx] ?? hoverIdx} · ${series.map((s) => fmt(s.data[hoverIdx])).join(' / ')}`
            : ' '}
        </div>
      </div>
    </div>
  )
}

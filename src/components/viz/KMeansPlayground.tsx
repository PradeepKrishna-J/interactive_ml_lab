import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { mulberry32, seedFromString } from '../../lib/rng'
import type { OnLiveData } from '../../lib/liveData'

const W = 480
const H = 320
const PAD = 34
const DOMAIN = 10
const MAX_POINTS = 60
const K_COLORS = ['var(--color-data-blue)', 'var(--color-data-orange)', 'var(--color-data-aqua)', 'var(--color-violet)']
const K_OPTIONS = [2, 3, 4] as const
type KValue = (typeof K_OPTIONS)[number]

interface Pt {
  x: number
  y: number
}

function generatePoints(seed: string): Pt[] {
  const rnd = mulberry32(seedFromString(seed))
  const centers: [number, number][] = [
    [2.5, 7.5],
    [7.5, 7],
    [5, 2.2],
  ]
  const pts: Pt[] = []
  for (const [cx, cy] of centers) {
    for (let i = 0; i < 9; i++) {
      pts.push({
        x: Math.min(9.4, Math.max(0.6, cx + (rnd() - 0.5) * 3.4)),
        y: Math.min(9.4, Math.max(0.6, cy + (rnd() - 0.5) * 3.4)),
      })
    }
  }
  return pts
}

function initCentroids(seed: string, k: KValue): Pt[] {
  const rnd = mulberry32(seedFromString(seed + 'centroids' + k))
  return Array.from({ length: k }, () => ({ x: 1 + rnd() * 8, y: 1 + rnd() * 8 }))
}

const sx = (x: number) => PAD + (x / DOMAIN) * (W - 2 * PAD)
const sy = (y: number) => H - PAD - (y / DOMAIN) * (H - 2 * PAD)

export default function KMeansPlayground({ seed, onLiveData }: { seed: string; onLiveData?: OnLiveData }) {
  const initialPoints = useMemo(() => generatePoints(seed), [seed])
  const [points, setPoints] = useState<Pt[]>(initialPoints)
  const [k, setK] = useState<KValue>(3)
  const [centroids, setCentroids] = useState<Pt[]>(() => initCentroids(seed, 3))
  const [iteration, setIteration] = useState(0)

  const assignments = points.map((p) => {
    let best = 0
    let bestD = Infinity
    centroids.forEach((c, i) => {
      const d = Math.hypot(p.x - c.x, p.y - c.y)
      if (d < bestD) {
        bestD = d
        best = i
      }
    })
    return best
  })

  const inertia = points.reduce((acc, p, i) => {
    const c = centroids[assignments[i]]
    return acc + Math.hypot(p.x - c.x, p.y - c.y) ** 2
  }, 0)

  // Covers mount (real starting inertia), every Step (iteration grows), k changes
  // (chart keys its history by k so switching gives a fresh per-k line), and Reset
  // (iteration drops back to 0, which the chart treats as a reseed).
  useEffect(() => {
    onLiveData?.({ kmeansInertia: inertia, kmeansIteration: iteration, kmeansK: k })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inertia, iteration, k])

  const step = () => {
    const next = centroids.map((c, ci) => {
      const members = points.filter((_, i) => assignments[i] === ci)
      if (members.length === 0) return c
      return {
        x: members.reduce((a, p) => a + p.x, 0) / members.length,
        y: members.reduce((a, p) => a + p.y, 0) / members.length,
      }
    })
    setCentroids(next)
    setIteration((i) => i + 1)
  }

  const reset = () => {
    setCentroids(initCentroids(seed, k))
    setIteration(0)
  }

  const selectK = (nextK: KValue) => {
    setK(nextK)
    setCentroids(initCentroids(seed, nextK))
    setIteration(0)
  }

  const addPoint = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * W
    const relY = ((e.clientY - rect.top) / rect.height) * H
    const dataX = ((relX - PAD) / (W - 2 * PAD)) * DOMAIN
    const dataY = ((H - PAD - relY) / (H - 2 * PAD)) * DOMAIN
    if (dataX < 0 || dataX > DOMAIN || dataY < 0 || dataY > DOMAIN) return
    setPoints((p) => (p.length >= MAX_POINTS ? p : [...p, { x: dataX, y: dataY }]))
  }

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto rounded-xl bg-[var(--color-surface)] cursor-crosshair"
        onClick={addPoint}
      >
        {Array.from({ length: 6 }, (_, i) => (i / 5) * DOMAIN).map((t) => (
          <g key={t}>
            <line x1={sx(t)} x2={sx(t)} y1={PAD} y2={H - PAD} stroke="var(--color-line)" strokeWidth={1} />
            <line x1={PAD} x2={W - PAD} y1={sy(t)} y2={sy(t)} stroke="var(--color-line)" strokeWidth={1} />
          </g>
        ))}

        {points.map((p, i) => {
          const c = centroids[assignments[i]]
          return (
            <line key={`e${i}`} x1={sx(p.x)} y1={sy(p.y)} x2={sx(c.x)} y2={sy(c.y)} stroke={K_COLORS[assignments[i]]} strokeWidth={0.75} opacity={0.25} />
          )
        })}

        {points.map((p, i) => (
          <circle
            key={i}
            cx={sx(p.x)}
            cy={sy(p.y)}
            r={5}
            fill={K_COLORS[assignments[i]]}
            opacity={0.85}
            onClick={(e) => e.stopPropagation()}
          />
        ))}

        {centroids.map((c, i) => (
          <motion.g
            key={i}
            animate={{ x: sx(c.x), y: sy(c.y) }}
            initial={false}
            transition={{ type: 'spring', stiffness: 110, damping: 16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <circle r={11} fill={K_COLORS[i]} stroke="var(--color-paper)" strokeWidth={2.5} />
            <line x1={-6} x2={6} y1={0} y2={0} stroke="var(--color-ink)" strokeWidth={2} />
            <line x1={0} x2={0} y1={-6} y2={6} stroke="var(--color-ink)" strokeWidth={2} />
          </motion.g>
        ))}
      </svg>

      <p className="text-xs text-[var(--color-muted)] mt-3">
        Click empty space to add a point. Pick k, then press Step to assign every point to its nearest centroid and move centroids to the new average.
      </p>

      <div className="flex items-center gap-2 mt-3 flex-wrap">
        <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] mr-0.5">Clusters</span>
        {K_OPTIONS.map((kv) => (
          <button
            key={kv}
            onClick={() => selectK(kv)}
            className={`text-xs px-2 py-1 rounded-full border transition-colors ${
              k === kv
                ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
            }`}
          >
            k={kv}
          </button>
        ))}
        <span className="w-px h-4 bg-[var(--color-line)] mx-1" />
        <span className="font-mono text-xs text-[var(--color-muted)]">iter {iteration} · inertia {inertia.toFixed(0)}</span>
        <div className="flex items-center gap-2 ml-auto">
          <button onClick={step} className="text-xs px-3 py-1 rounded-full bg-[var(--color-lime)] text-[var(--color-ink)] font-medium hover:brightness-110 transition">
            Step
          </button>
          <button onClick={reset} className="text-xs px-2.5 py-1 rounded-full border border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)] transition-colors">
            Reset
          </button>
        </div>
      </div>
    </div>
  )
}

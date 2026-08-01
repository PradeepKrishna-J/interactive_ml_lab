import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { mulberry32, seedFromString, clamp } from '../../lib/rng'
import type { OnLiveData } from '../../lib/liveData'

const W = 480
const H = 320
const PAD = 34
const DOMAIN = 10
const MAX_POINTS = 24
const MIN_POINTS = 3
const DRAG_THRESHOLD = 3

interface Pt {
  x: number
  y: number
}

const NOISE = { low: 1.4, medium: 3.2, high: 5.5 } as const
type NoiseKey = keyof typeof NOISE
const NOISE_LABEL: Record<NoiseKey, string> = { low: 'Low', medium: 'Medium', high: 'High' }
const NOISE_KEYS = Object.keys(NOISE) as NoiseKey[]

function generatePoints(seed: string, noiseKey: NoiseKey): Pt[] {
  const rnd = mulberry32(seedFromString(seed + noiseKey))
  const slope = 0.7
  const intercept = 1.5
  const noise = NOISE[noiseKey]
  return Array.from({ length: 12 }, () => {
    const x = rnd() * DOMAIN
    const y = Math.min(DOMAIN, Math.max(0, slope * x + intercept + (rnd() - 0.5) * noise))
    return { x, y }
  })
}

function fit(points: Pt[]) {
  const n = points.length
  const sx = points.reduce((a, p) => a + p.x, 0)
  const sy = points.reduce((a, p) => a + p.y, 0)
  const sxy = points.reduce((a, p) => a + p.x * p.y, 0)
  const sxx = points.reduce((a, p) => a + p.x * p.x, 0)
  const denom = n * sxx - sx * sx || 1
  const m = (n * sxy - sx * sy) / denom
  const b = (sy - m * sx) / n
  return { m, b }
}

function meanSquaredError(points: Pt[], m: number, b: number) {
  return points.reduce((a, p) => a + (p.y - (m * p.x + b)) ** 2, 0) / points.length
}

const sx = (x: number) => PAD + (x / DOMAIN) * (W - 2 * PAD)
const sy = (y: number) => H - PAD - (y / DOMAIN) * (H - 2 * PAD)

interface DragState {
  index: number
  startX: number
  startY: number
  moved: boolean
}

function pointerToData(svg: SVGSVGElement | null, clientX: number, clientY: number) {
  if (!svg) return { dataX: 0, dataY: 0 }
  const rect = svg.getBoundingClientRect()
  const relX = ((clientX - rect.left) / rect.width) * W
  const relY = ((clientY - rect.top) / rect.height) * H
  const dataX = clamp(((relX - PAD) / (W - 2 * PAD)) * DOMAIN, 0, DOMAIN)
  const dataY = clamp(((H - PAD - relY) / (H - 2 * PAD)) * DOMAIN, 0, DOMAIN)
  return { dataX, dataY }
}

export default function RegressionPlayground({ seed, onLiveData }: { seed: string; onLiveData?: OnLiveData }) {
  const [noiseKey, setNoiseKey] = useState<NoiseKey>('medium')
  const [points, setPoints] = useState<Pt[]>(() => generatePoints(seed, 'medium'))
  const [drag, setDrag] = useState<DragState | null>(null)
  const [regEditId, setRegEditId] = useState(0)
  const { m, b } = fit(points)

  // Always holds the latest points, even mid-drag, so pointer-up handlers never
  // read a stale closure value when reporting the live MSE.
  const pointsRef = useRef(points)
  useEffect(() => {
    pointsRef.current = points
  }, [points])

  useEffect(() => {
    onLiveData?.({ regMse: meanSquaredError(points, m, b), regEditId: 0 })
    // Fire once on mount with the real starting fit, before any interaction.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const emitLiveData = (nextPoints: Pt[]) => {
    const { m: nm, b: nb } = fit(nextPoints)
    const nextId = regEditId + 1
    setRegEditId(nextId)
    onLiveData?.({ regMse: meanSquaredError(nextPoints, nm, nb), regEditId: nextId })
  }

  const x1 = 0
  const y1 = Math.min(DOMAIN, Math.max(0, m * x1 + b))
  const x2 = DOMAIN
  const y2 = Math.min(DOMAIN, Math.max(0, m * x2 + b))

  const selectNoise = (key: NoiseKey) => {
    const next = generatePoints(seed, key)
    setNoiseKey(key)
    setPoints(next)
    setDrag(null)
    emitLiveData(next)
  }

  const resetPoints = () => {
    const next = generatePoints(seed, noiseKey)
    setPoints(next)
    setDrag(null)
    emitLiveData(next)
  }

  const addPoint = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * W
    const relY = ((e.clientY - rect.top) / rect.height) * H
    const dataX = ((relX - PAD) / (W - 2 * PAD)) * DOMAIN
    const dataY = ((H - PAD - relY) / (H - 2 * PAD)) * DOMAIN
    if (dataX < 0 || dataX > DOMAIN || dataY < 0 || dataY > DOMAIN) return
    if (points.length >= MAX_POINTS) return
    const next = [...points, { x: dataX, y: dataY }]
    setPoints(next)
    emitLiveData(next)
  }

  const handlePointDown = (index: number) => (e: React.PointerEvent<SVGCircleElement>) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ index, startX: e.clientX, startY: e.clientY, moved: false })
  }

  const handlePointMove = (e: React.PointerEvent<SVGCircleElement>) => {
    if (!drag) return
    const { dataX, dataY } = pointerToData(e.currentTarget.ownerSVGElement, e.clientX, e.clientY)
    const travelled = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY)
    if (travelled > DRAG_THRESHOLD && !drag.moved) {
      setDrag((d) => (d ? { ...d, moved: true } : d))
    }
    setPoints((pts) => pts.map((p, i) => (i === drag.index ? { x: dataX, y: dataY } : p)))
  }

  const handlePointUp = (e: React.PointerEvent<SVGCircleElement>) => {
    e.stopPropagation()
    if (drag && !drag.moved) {
      const next = pointsRef.current.length > MIN_POINTS ? pointsRef.current.filter((_, i) => i !== drag.index) : pointsRef.current
      setPoints(next)
      emitLiveData(next)
    } else if (drag) {
      // Drag ended after actually moving the point — report the settled position.
      emitLiveData(pointsRef.current)
    }
    setDrag(null)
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
          const predicted = m * p.x + b
          return (
            <line
              key={`r${i}`}
              x1={sx(p.x)}
              x2={sx(p.x)}
              y1={sy(p.y)}
              y2={sy(predicted)}
              stroke="var(--color-data-orange)"
              strokeWidth={1}
              strokeDasharray="2 3"
              opacity={0.5}
            />
          )
        })}

        <motion.line
          x1={sx(x1)}
          animate={{ x2: sx(x2), y1: sy(y1), y2: sy(y2) }}
          initial={false}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          stroke="var(--color-lime-ink)"
          strokeWidth={2.5}
          strokeLinecap="round"
        />

        {points.map((p, i) => (
          <circle
            key={i}
            cx={sx(p.x)}
            cy={sy(p.y)}
            r={5}
            fill="var(--color-data-blue)"
            stroke="var(--color-ink)"
            strokeWidth={1.5}
            onPointerDown={handlePointDown(i)}
            onPointerMove={handlePointMove}
            onPointerUp={handlePointUp}
            onClick={(e) => e.stopPropagation()}
            style={{ cursor: drag?.index === i ? 'grabbing' : 'grab' }}
          />
        ))}
      </svg>

      <p className="text-xs text-[var(--color-muted)] mt-3">
        Drag any point to move it, click a point to remove it, or click empty space to add a new one — the fit line and error update live.
      </p>

      <div className="flex items-center gap-2 mt-3 flex-wrap">
        <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] mr-0.5">Noise</span>
        {NOISE_KEYS.map((key) => (
          <button
            key={key}
            onClick={() => selectNoise(key)}
            className={`text-xs px-2 py-1 rounded-full border transition-colors ${
              noiseKey === key
                ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
            }`}
          >
            {NOISE_LABEL[key]}
          </button>
        ))}
        <span className="w-px h-4 bg-[var(--color-line)] mx-1" />
        <span className="font-mono text-xs text-[var(--color-lime-ink)]">
          ŷ = {m.toFixed(2)}x + {b.toFixed(2)}
        </span>
        <button
          onClick={resetPoints}
          className="text-xs px-2.5 py-1 rounded-full border border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)] hover:border-[var(--color-paper)]/30 transition-colors ml-auto"
        >
          Reset
        </button>
      </div>
    </div>
  )
}

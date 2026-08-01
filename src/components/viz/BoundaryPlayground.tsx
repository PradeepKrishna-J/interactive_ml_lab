import { useEffect, useMemo, useState } from 'react'
import { clamp, mulberry32, seedFromString } from '../../lib/rng'
import type { OnLiveData } from '../../lib/liveData'

const W = 480
const H = 320
const PAD = 34
const DOMAIN = 10
const MARGIN = 1.1

type Cls = 'a' | 'b'
interface Pt {
  x: number
  y: number
  cls: Cls
}

type DatasetShape = 'separable' | 'overlapping' | 'circular'
type PlaceMode = 'test' | 'add'

const CLASS_COLOR: Record<Cls, string> = { a: 'var(--color-data-blue)', b: 'var(--color-data-orange)' }
const CLASS_NAME: Record<Cls, string> = { a: 'Class A', b: 'Class B' }
const DATASET_LABEL: Record<DatasetShape, string> = {
  separable: 'Separable',
  overlapping: 'Overlapping',
  circular: 'Circular',
}

function generatePoints(seed: string, dataset: DatasetShape): Pt[] {
  const rnd = mulberry32(seedFromString(seed + dataset))
  const pts: Pt[] = []

  if (dataset === 'circular') {
    // Class A: a tight cluster at the center.
    for (let i = 0; i < 8; i++) {
      const x = clamp(5 + (rnd() - 0.5) * 3, 0.6, 9.4)
      const y = clamp(5 + (rnd() - 0.5) * 3, 0.6, 9.4)
      pts.push({ x, y, cls: 'a' })
    }
    // Class B: a ring around it — no straight line can separate these.
    for (let i = 0; i < 10; i++) {
      const angle = rnd() * Math.PI * 2
      const r = 3.3 + rnd() * (4.6 - 3.3)
      const x = clamp(5 + r * Math.cos(angle), 0.6, 9.4)
      const y = clamp(5 + r * Math.sin(angle), 0.6, 9.4)
      pts.push({ x, y, cls: 'b' })
    }
    return pts
  }

  const spread = dataset === 'overlapping' ? 6.5 : 4.6
  const centers: [number, number, Cls][] = [
    [3, 7, 'a'],
    [7, 3, 'b'],
  ]
  for (const [cx, cy, cls] of centers) {
    for (let i = 0; i < 8; i++) {
      const x = clamp(cx + (rnd() - 0.5) * spread, 0.6, 9.4)
      const y = clamp(cy + (rnd() - 0.5) * spread, 0.6, 9.4)
      pts.push({ x, y, cls })
    }
  }
  return pts
}

const sx = (x: number) => PAD + (x / DOMAIN) * (W - 2 * PAD)
const sy = (y: number) => H - PAD - (y / DOMAIN) * (H - 2 * PAD)
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)

/** Real margin: the perpendicular distance (relative to the y=x boundary) between
 * the closest opposite-class pair — i.e. the actual achieved margin for this point set. */
function computeMargin(pts: Pt[]): number {
  let min = Infinity
  for (const a of pts) {
    if (a.cls !== 'a') continue
    for (const b of pts) {
      if (b.cls !== 'b') continue
      const d = Math.abs((a.y - a.x) - (b.y - b.x)) / (2 * Math.SQRT2)
      if (d < min) min = d
    }
  }
  return Number.isFinite(min) ? min : 0
}

const KNN_KS = [1, 3, 5, 7, 9, 11]

export default function BoundaryPlayground({
  seed,
  variant,
  onLiveData,
}: {
  seed: string
  variant: 'linear' | 'svm' | 'knn'
  onLiveData?: OnLiveData
}) {
  const [dataset, setDataset] = useState<DatasetShape>('separable')
  const [points, setPoints] = useState<Pt[]>(() => generatePoints(seed, 'separable'))
  const [test, setTest] = useState<{ x: number; y: number } | null>(null)
  const [k, setK] = useState(3)
  const [mode, setMode] = useState<PlaceMode>('test')
  const [addClass, setAddClass] = useState<Cls>('a')
  const [margins, setMargins] = useState<Record<DatasetShape, number>>(() => ({
    separable: computeMargin(generatePoints(seed, 'separable')),
    overlapping: computeMargin(generatePoints(seed, 'overlapping')),
    circular: computeMargin(generatePoints(seed, 'circular')),
  }))

  useEffect(() => {
    setPoints(generatePoints(seed, dataset))
    setTest(null)
  }, [seed, dataset])

  const supportVectors = useMemo(
    () =>
      [...points]
        .map((p) => ({ p, d: Math.abs(p.y - p.x) / Math.SQRT2 }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 3)
        .map((s) => s.p),
    [points],
  )

  const neighbors = useMemo(() => {
    if (variant !== 'knn' || !test) return []
    return [...points].map((p) => ({ p, d: dist(p, test) })).sort((a, b) => a.d - b.d).slice(0, k)
  }, [variant, test, k, points])

  const prediction: Cls | null = useMemo(() => {
    if (!test) return null
    if (variant === 'knn') {
      const votes = { a: 0, b: 0 }
      neighbors.forEach((n) => votes[n.p.cls]++)
      return votes.a >= votes.b ? 'a' : 'b'
    }
    return test.y > test.x ? 'a' : 'b'
  }, [test, variant, neighbors])

  const marginDist = test ? (test.y - test.x) / Math.SQRT2 : null

  // logistic-regression variant: tell the sigmoid chart where the last test point
  // landed relative to the boundary. Only once the user has actually placed one.
  useEffect(() => {
    if (variant !== 'linear' || !test) return
    onLiveData?.({ logisticZ: test.y - test.x })
  }, [variant, test, onLiveData])

  // svm variant: recompute the real margin for every dataset shape (cheap — ~16-18
  // points each), refreshing the active shape from the live `points` so an added
  // point immediately moves its bar.
  useEffect(() => {
    if (variant !== 'svm') return
    setMargins({
      separable: dataset === 'separable' ? computeMargin(points) : computeMargin(generatePoints(seed, 'separable')),
      overlapping: dataset === 'overlapping' ? computeMargin(points) : computeMargin(generatePoints(seed, 'overlapping')),
      circular: dataset === 'circular' ? computeMargin(points) : computeMargin(generatePoints(seed, 'circular')),
    })
  }, [variant, seed, dataset, points])

  useEffect(() => {
    if (variant !== 'svm') return
    onLiveData?.({ svmMarginByDataset: margins, svmActiveDataset: dataset })
  }, [variant, margins, dataset, onLiveData])

  // knn variant: real leave-one-out cross-validation accuracy for k in KNN_KS,
  // computed from whatever points are currently on the plot.
  const knnAccByK = useMemo(() => {
    if (variant !== 'knn' || points.length === 0) return {} as Record<number, number>
    const acc: Record<number, number> = {}
    KNN_KS.forEach((kk) => {
      let correct = 0
      points.forEach((held, i) => {
        const rest = points.filter((_, j) => j !== i)
        const nn = [...rest].map((p) => ({ p, d: dist(p, held) })).sort((a, b) => a.d - b.d).slice(0, kk)
        const votes = { a: 0, b: 0 }
        nn.forEach((n) => votes[n.p.cls]++)
        const predicted: Cls = votes.a >= votes.b ? 'a' : 'b'
        if (predicted === held.cls) correct++
      })
      acc[kk] = correct / points.length
    })
    return acc
  }, [variant, points])

  useEffect(() => {
    if (variant !== 'knn') return
    onLiveData?.({ knnAccByK, knnActiveK: k })
  }, [variant, knnAccByK, k, onLiveData])

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * W
    const relY = ((e.clientY - rect.top) / rect.height) * H
    const dataX = ((relX - PAD) / (W - 2 * PAD)) * DOMAIN
    const dataY = ((H - PAD - relY) / (H - 2 * PAD)) * DOMAIN
    if (dataX < 0 || dataX > DOMAIN || dataY < 0 || dataY > DOMAIN) return
    if (mode === 'add') {
      setPoints((prev) => [...prev, { x: dataX, y: dataY, cls: addClass }])
    } else {
      setTest({ x: dataX, y: dataY })
    }
  }

  const lineEndpoints = (offset: number) => {
    // y = x + offset, clipped to [0,10] on both axes
    let ax = 0
    let ay = ax + offset
    if (ay < 0) {
      ay = 0
      ax = -offset
    } else if (ay > DOMAIN) {
      ay = DOMAIN
      ax = DOMAIN - offset
    }
    let bx = DOMAIN
    let by = bx + offset
    if (by > DOMAIN) {
      by = DOMAIN
      bx = DOMAIN - offset
    } else if (by < 0) {
      by = 0
      bx = -offset
    }
    return { ax, ay, bx, by }
  }

  const boundary = lineEndpoints(0)

  const caption =
    mode === 'add'
      ? 'Choose a class above, then click the canvas to add a labeled training point.'
      : variant === 'knn'
        ? 'Click the canvas to drop a test point — its k nearest neighbors (highlighted) vote on its class.'
        : 'Click anywhere on the canvas to classify a new test point.'

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-[var(--color-surface)] cursor-crosshair" onClick={handleClick}>
        {Array.from({ length: 6 }, (_, i) => (i / 5) * DOMAIN).map((t) => (
          <g key={t}>
            <line x1={sx(t)} x2={sx(t)} y1={PAD} y2={H - PAD} stroke="var(--color-line)" strokeWidth={1} />
            <line x1={PAD} x2={W - PAD} y1={sy(t)} y2={sy(t)} stroke="var(--color-line)" strokeWidth={1} />
          </g>
        ))}

        {variant !== 'knn' && (
          <>
            <polygon
              points={`${sx(0)},${sy(0)} ${sx(boundary.bx)},${sy(boundary.by)} ${sx(DOMAIN)},${sy(DOMAIN)} ${sx(0)},${sy(DOMAIN)}`}
              fill="var(--color-data-blue)"
              opacity={0.06}
            />
            <polygon
              points={`${sx(boundary.ax)},${sy(boundary.ay)} ${sx(DOMAIN)},${sy(0)} ${sx(DOMAIN)},${sy(DOMAIN - 0.001)}`}
              fill="var(--color-data-orange)"
              opacity={0.06}
            />
          </>
        )}

        {variant === 'svm' &&
          [-MARGIN, MARGIN].map((off) => {
            const { ax, ay, bx, by } = lineEndpoints(off)
            return (
              <line
                key={off}
                x1={sx(ax)}
                y1={sy(ay)}
                x2={sx(bx)}
                y2={sy(by)}
                stroke="var(--color-muted)"
                strokeWidth={1.2}
                strokeDasharray="5 4"
              />
            )
          })}

        {variant !== 'knn' && (
          <line
            x1={sx(boundary.ax)}
            y1={sy(boundary.ay)}
            x2={sx(boundary.bx)}
            y2={sy(boundary.by)}
            stroke="var(--color-paper)"
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.85}
          />
        )}

        {variant === 'knn' &&
          neighbors.map((n, i) => (
            <line
              key={i}
              x1={sx(test!.x)}
              y1={sy(test!.y)}
              x2={sx(n.p.x)}
              y2={sy(n.p.y)}
              stroke="var(--color-lime-ink)"
              strokeWidth={1.3}
              opacity={0.6}
            />
          ))}

        {points.map((p, i) => {
          const isSV = variant === 'svm' && supportVectors.includes(p)
          const isNeighbor = variant === 'knn' && neighbors.some((n) => n.p === p)
          return (
            <circle
              key={i}
              cx={sx(p.x)}
              cy={sy(p.y)}
              r={isSV || isNeighbor ? 7 : 5}
              fill={CLASS_COLOR[p.cls]}
              stroke={isSV ? 'var(--color-paper)' : 'var(--color-ink)'}
              strokeWidth={isSV ? 2.5 : 1.5}
            />
          )
        })}

        {test && (
          <g>
            <circle cx={sx(test.x)} cy={sy(test.y)} r={9} fill="none" stroke="var(--color-lime-ink)" strokeWidth={2} />
            <circle cx={sx(test.x)} cy={sy(test.y)} r={5} fill={prediction ? CLASS_COLOR[prediction] : 'var(--color-paper)'} />
          </g>
        )}
      </svg>

      <div className="mt-3 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)]">Dataset</span>
          {(['separable', 'overlapping', 'circular'] as const).map((dv) => (
            <button
              key={dv}
              onClick={() => setDataset(dv)}
              className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                dataset === dv
                  ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                  : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
              }`}
            >
              {DATASET_LABEL[dv]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)]">Mode</span>
          {(['test', 'add'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                mode === m
                  ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                  : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
              }`}
            >
              {m === 'test' ? 'Test point' : 'Add point'}
            </button>
          ))}

          {mode === 'add' && (
            <>
              <span className="w-px h-4 bg-[var(--color-line)] mx-1" />
              <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)]">Class</span>
              <div className="flex items-center gap-1.5">
                {(['a', 'b'] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => setAddClass(c)}
                    title={`Place ${CLASS_NAME[c]} points`}
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-semibold transition-opacity"
                    style={{
                      backgroundColor: CLASS_COLOR[c],
                      color: 'var(--color-ink)',
                      outline: addClass === c ? '2px solid var(--color-lime-ink)' : '2px solid transparent',
                      outlineOffset: 2,
                      opacity: addClass === c ? 1 : 0.55,
                    }}
                  >
                    {c.toUpperCase()}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {variant === 'knn' && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)]">k (neighbors)</span>
            {[1, 3, 5].map((kv) => (
              <button
                key={kv}
                onClick={() => setK(kv)}
                className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                  k === kv
                    ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                    : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
                }`}
              >
                k={kv}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
          <p className="text-xs text-[var(--color-muted)]">{caption}</p>
          <div className="flex items-center gap-3 flex-wrap">
            {prediction && (
              <span className="text-xs font-mono" style={{ color: CLASS_COLOR[prediction] }}>
                predicted: {CLASS_NAME[prediction]}
              </span>
            )}
            {variant === 'svm' && marginDist !== null && (
              <span className="text-xs font-mono text-[var(--color-muted)]">
                margin dist: {Math.abs(marginDist).toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

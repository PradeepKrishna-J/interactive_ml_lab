import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { mulberry32, seedFromString } from '../../lib/rng'
import type { OnLiveData } from '../../lib/liveData'

const W = 480
const H = 320

type MlpShape = 'narrow' | 'wide' | 'deep'
const MLP_SHAPES: Record<MlpShape, number[]> = {
  narrow: [4, 5, 4, 3],
  wide: [4, 7, 7, 3],
  deep: [4, 5, 5, 5, 3],
}
const MLP_SHAPE_LABEL: Record<MlpShape, string> = { narrow: 'Narrow', wide: 'Wide', deep: 'Deep' }

type FilterSize = 3 | 5

function layerPositions(counts: number[]) {
  const colGap = (W - 80) / (counts.length - 1)
  return counts.map((count, li) => {
    const x = 40 + li * colGap
    const rowGap = (H - 70) / (count + 1)
    return Array.from({ length: count }, (_, ni) => ({ x, y: 35 + rowGap * (ni + 1) }))
  })
}

function MLPViz({ runId, counts }: { runId: number; counts: number[] }) {
  const layers = useMemo(() => layerPositions(counts), [counts])

  return (
    <g key={runId}>
      {layers.slice(0, -1).map((layer, li) =>
        layer.flatMap((n1, i1) =>
          layers[li + 1].map((n2, i2) => (
            <line key={`${li}-${i1}-${i2}`} x1={n1.x} y1={n1.y} x2={n2.x} y2={n2.y} stroke="var(--color-line)" strokeWidth={1} />
          )),
        ),
      )}
      {layers.map((layer, li) =>
        layer.map((n, ni) => (
          <motion.circle
            key={`${li}-${ni}`}
            cx={n.x}
            cy={n.y}
            r={9}
            fill={li === 0 ? 'var(--color-data-blue)' : li === layers.length - 1 ? 'var(--color-lime-ink)' : 'var(--color-violet)'}
            initial={{ opacity: 0.25 }}
            animate={{ opacity: [0.25, 1, 0.6] }}
            transition={{ duration: 0.7, delay: li * 0.32, times: [0, 0.45, 1] }}
          />
        )),
      )}
    </g>
  )
}

function CNNViz({ runId, seed, filterSize }: { runId: number; seed: string; filterSize: FilterSize }) {
  const grid = filterSize === 3 ? 5 : 7
  const cell = filterSize === 3 ? 34 : 24
  const originX = 46
  const originY = 40
  const rnd = useMemo(() => mulberry32(seedFromString(seed)), [seed])
  const values = useMemo(() => Array.from({ length: grid * grid }, () => rnd()), [rnd, grid])

  const slideCount = grid - filterSize + 1
  const positions = Array.from({ length: slideCount }, (_, i) => i)
  const filterPath = positions.flatMap((r) => positions.map((c) => ({ x: originX + c * cell, y: originY + r * cell })))

  const outOrigin = { x: 360, y: 100 }
  const outCell = 32
  const outputValues = positions.flatMap((r) =>
    positions.map((c) => {
      let sum = 0
      for (let dr = 0; dr < filterSize; dr++)
        for (let dc = 0; dc < filterSize; dc++) sum += values[(r + dr) * grid + (c + dc)]
      return sum / (filterSize * filterSize)
    }),
  )

  return (
    <g key={runId}>
      {values.map((v, i) => {
        const r = Math.floor(i / grid)
        const c = i % grid
        return (
          <rect
            key={i}
            x={originX + c * cell}
            y={originY + r * cell}
            width={cell - 2}
            height={cell - 2}
            rx={3}
            fill="var(--color-data-blue)"
            opacity={0.15 + v * 0.5}
          />
        )
      })}
      <motion.rect
        x={filterPath[0].x}
        y={filterPath[0].y}
        width={cell * filterSize - 2}
        height={cell * filterSize - 2}
        rx={4}
        fill="none"
        stroke="var(--color-lime-ink)"
        strokeWidth={2.5}
        animate={{ x: filterPath.map((p) => p.x), y: filterPath.map((p) => p.y) }}
        transition={{ duration: 2.7, times: filterPath.map((_, i) => i / (filterPath.length - 1)), ease: 'easeInOut' }}
      />

      <text x={outOrigin.x + 48} y={22} textAnchor="middle" fontSize="10" fill="var(--color-muted)">
        feature map
      </text>
      {outputValues.map((v, i) => {
        const r = Math.floor(i / 3)
        const c = i % 3
        return (
          <rect
            key={i}
            x={outOrigin.x + c * outCell}
            y={outOrigin.y + r * outCell}
            width={outCell - 2}
            height={outCell - 2}
            rx={3}
            fill="var(--color-violet)"
            opacity={0.2 + v * 0.65}
          />
        )
      })}

      {[0, 1, 2].map((i) => (
        <circle key={i} cx={452} cy={130 + i * 34} r={8} fill="var(--color-lime-ink)" opacity={0.85} />
      ))}
      {outputValues.slice(0, 3).map((_, oi) =>
        [0, 1, 2].map((i) => (
          <line
            key={`${oi}-${i}`}
            x1={outOrigin.x + outCell * 1.5}
            y1={outOrigin.y + outCell * 1.5}
            x2={452}
            y2={130 + i * 34}
            stroke="var(--color-line)"
            strokeWidth={1}
          />
        )),
      )}
    </g>
  )
}

function GANViz({ runId, onLiveData }: { runId: number; onLiveData?: OnLiveData }) {
  const [state, setState] = useState({ rounds: 0, fooled: false })
  const [resetId, setResetId] = useState(0)
  const { rounds, fooled } = state

  const playRound = () => {
    const nextRounds = rounds + 1
    const nextFooled = Math.random() < Math.min(0.85, 0.25 + rounds * 0.12)
    setState({ rounds: nextRounds, fooled: nextFooled })
    onLiveData?.({ ganRound: nextRounds, ganFooled: nextFooled, ganResetId: resetId })
  }

  const handleReset = () => {
    setState({ rounds: 0, fooled: false })
    const nextResetId = resetId + 1
    setResetId(nextResetId)
    onLiveData?.({ ganResetId: nextResetId })
  }

  return (
    <g key={runId}>
      <rect x={30} y={110} width={130} height={100} rx={14} fill="var(--color-surface-2)" stroke="var(--color-violet)" strokeWidth={1.5} />
      <text x={95} y={135} textAnchor="middle" fontSize="11" fill="var(--color-paper)" fontWeight={600}>
        Generator
      </text>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={62 + i * 34} cy={175} r={9} fill="var(--color-violet)" opacity={0.8} />
      ))}

      <rect x={320} y={110} width={130} height={100} rx={14} fill="var(--color-surface-2)" stroke="var(--color-data-blue)" strokeWidth={1.5} />
      <text x={385} y={135} textAnchor="middle" fontSize="11" fill="var(--color-paper)" fontWeight={600}>
        Discriminator
      </text>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={352 + i * 34} cy={175} r={9} fill="var(--color-data-blue)" opacity={0.8} />
      ))}

      <rect x={30} y={250} width={130} height={44} rx={10} fill="none" stroke="var(--color-line)" strokeWidth={1.2} />
      <text x={95} y={276} textAnchor="middle" fontSize="10" fill="var(--color-muted)">
        real data
      </text>

      <motion.line
        x1={160}
        y1={160}
        x2={318}
        y2={160}
        stroke="var(--color-violet)"
        strokeWidth={2}
        markerEnd="url(#arrow-violet)"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8 }}
      />
      <line x1={95} y1={250} x2={95} y2={214} stroke="var(--color-muted)" strokeWidth={2} markerEnd="url(#arrow-muted)" />

      <text x={240} y={40} textAnchor="middle" fontSize="12" fill={fooled ? 'var(--color-lime-ink)' : 'var(--color-data-orange)'} fontWeight={600}>
        {rounds === 0 ? 'press play to run a round' : fooled ? 'discriminator fooled ✓' : 'discriminator caught it ✗'}
      </text>

      <defs>
        <marker id="arrow-violet" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--color-violet)" />
        </marker>
        <marker id="arrow-muted" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--color-muted)" />
        </marker>
      </defs>

      <foreignObject x={130} y={280} width={220} height={30}>
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={playRound}
            className="text-xs px-3 py-1 rounded-full bg-[var(--color-lime)] text-[var(--color-ink)] font-medium hover:brightness-110 transition"
          >
            Play round
          </button>
          <button
            onClick={handleReset}
            className="text-xs px-3 py-1 rounded-full border border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)] transition-colors"
          >
            Reset
          </button>
        </div>
      </foreignObject>
    </g>
  )
}

export default function NetworkPlayground({
  seed,
  variant,
  onLiveData,
}: {
  seed: string
  variant: 'mlp' | 'cnn' | 'gan'
  onLiveData?: OnLiveData
}) {
  const [runId, setRunId] = useState(0)
  const [mlpShape, setMlpShape] = useState<MlpShape>('narrow')
  const [filterSize, setFilterSize] = useState<FilterSize>(3)

  useEffect(() => {
    if (variant === 'mlp') onLiveData?.({ mlpShape })
  }, [mlpShape])

  useEffect(() => {
    if (variant === 'cnn') onLiveData?.({ cnnFilterSize: filterSize })
  }, [filterSize])

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-[var(--color-surface)]">
        {variant === 'mlp' && <MLPViz runId={runId} counts={MLP_SHAPES[mlpShape]} />}
        {variant === 'cnn' && <CNNViz runId={runId} seed={seed} filterSize={filterSize} />}
        {variant === 'gan' && <GANViz runId={runId} onLiveData={onLiveData} />}
      </svg>
      {variant !== 'gan' && (
        <div className="mt-3">
          <p className="text-xs text-[var(--color-muted)]">
            {variant === 'mlp'
              ? 'Watch activation flow forward, layer by layer — pick a shape below, then run it.'
              : 'A filter slides across the image, building a feature map — pick a filter size below, then scan.'}
          </p>
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            {variant === 'mlp' && (
              <>
                <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] mr-0.5">Shape</span>
                {(Object.keys(MLP_SHAPES) as MlpShape[]).map((shape) => (
                  <button
                    key={shape}
                    onClick={() => {
                      setMlpShape(shape)
                      setRunId((r) => r + 1)
                    }}
                    className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                      mlpShape === shape
                        ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                        : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
                    }`}
                  >
                    {MLP_SHAPE_LABEL[shape]}
                  </button>
                ))}
              </>
            )}
            {variant === 'cnn' && (
              <>
                <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] mr-0.5">Filter</span>
                {([3, 5] as const).map((fs) => (
                  <button
                    key={fs}
                    onClick={() => {
                      setFilterSize(fs)
                      setRunId((r) => r + 1)
                    }}
                    className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                      filterSize === fs
                        ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                        : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
                    }`}
                  >
                    {fs}×{fs}
                  </button>
                ))}
              </>
            )}
            <span className="w-px h-4 bg-[var(--color-line)] mx-1" />
            <button
              onClick={() => setRunId((r) => r + 1)}
              className="text-xs px-3 py-1 rounded-full bg-[var(--color-lime)] text-[var(--color-ink)] font-medium hover:brightness-110 transition"
            >
              {variant === 'mlp' ? 'Run forward pass' : 'Scan'}
            </button>
          </div>
        </div>
      )}
      {variant === 'gan' && (
        <p className="text-xs text-[var(--color-muted)] mt-3">
          Press "Play round" below the diagram to run one round — the generator gets a little better at fooling the discriminator each time. "Reset" clears its progress.
        </p>
      )}
    </div>
  )
}

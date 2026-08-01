import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { mulberry32, seedFromString } from '../../lib/rng'
import type { OnLiveData } from '../../lib/liveData'

const W = 480
const H = 320

const TOKENS = ['The', 'robot', 'picked', 'up', 'the', 'ball', 'because', 'it', 'was', 'red']

type RnnExample = 'short' | 'medium' | 'long'
const RNN_EXAMPLES: Record<RnnExample, string[]> = {
  short: ['Yes'],
  medium: ['The', 'cat', 'sat', 'down'],
  long: ['I', 'quickly', 'closed', 'the', 'old', 'door'],
}
const RNN_EXAMPLE_LABEL: Record<RnnExample, string> = { short: 'Short', medium: 'Medium', long: 'Long' }

type AttentionHead = 1 | 2 | 3

function RNNViz({ runId, steps }: { runId: number; steps: string[] }) {
  const gap = steps.length > 1 ? (W - 80) / (steps.length - 1) : 0
  const cellY = 165
  const cellW = 92
  const cellH = 46
  const cellX = W / 2 - cellW / 2

  return (
    <g key={runId}>
      <rect x={cellX} y={cellY} width={cellW} height={cellH} rx={10} fill="var(--color-surface-2)" stroke="var(--color-violet)" strokeWidth={1.5} />
      <text x={W / 2} y={cellY + 28} textAnchor="middle" fontSize="11" fill="var(--color-paper)" fontWeight={600}>
        RNN cell
      </text>
      <path
        d={`M ${cellX + cellW} ${cellY + 14} C ${cellX + cellW + 34} ${cellY - 18}, ${cellX + cellW + 34} ${cellY + cellH + 18}, ${cellX + cellW} ${cellY + cellH - 14}`}
        fill="none"
        stroke="var(--color-muted)"
        strokeWidth={1.4}
        markerEnd="url(#rnn-arrow)"
      />
      <text x={cellX + cellW + 44} y={cellY + cellH / 2 + 4} fontSize="9" fill="var(--color-muted)">
        h
      </text>

      {steps.map((tok, i) => {
        const x = steps.length > 1 ? 40 + i * gap : W / 2
        return (
          <g key={i}>
            <rect x={x - 24} y={40} width={48} height={30} rx={8} fill="var(--color-surface-3)" stroke="var(--color-line)" strokeWidth={1} />
            <text x={x} y={60} textAnchor="middle" fontSize="10.5" fill="var(--color-paper)">
              {tok}
            </text>
            <line x1={x} y1={70} x2={W / 2 + (x - W / 2) * 0.15} y2={cellY} stroke="var(--color-line)" strokeWidth={1} />
            <motion.circle
              cx={x}
              cy={55}
              r={4}
              fill="var(--color-lime-ink)"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.5, delay: i * 0.55 }}
            />
            <rect x={x - 26} y={250} width={52} height={30} rx={8} fill="var(--color-surface-3)" stroke="var(--color-violet)" strokeWidth={1} opacity={0.7} />
            <text x={x} y={270} textAnchor="middle" fontSize="9.5" fill="var(--color-muted)">
              h{i + 1}
            </text>
            <line x1={W / 2 + (x - W / 2) * 0.15} y2={250} x2={x} y1={cellY + cellH} stroke="var(--color-line)" strokeWidth={1} />
            <motion.circle
              cx={x}
              cy={264}
              r={4}
              fill="var(--color-violet)"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.5, delay: i * 0.55 + 0.25 }}
            />
          </g>
        )
      })}

      <defs>
        <marker id="rnn-arrow" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--color-muted)" />
        </marker>
      </defs>
    </g>
  )
}

function AttentionViz({ seed, head, onLiveData }: { seed: string; head: AttentionHead; onLiveData?: OnLiveData }) {
  const [selected, setSelected] = useState(7)
  const rnd = useMemo(() => mulberry32(seedFromString(seed)), [seed])

  const weights = useMemo(() => {
    return TOKENS.map((_, j) => {
      if (j === selected) return 0
      if (head === 1) {
        // coreference: "it" strongly attends to "ball"
        if (selected === 7 && j === 5) return 0.72
        return 0.02 + rnd() * 0.18
      }
      if (head === 2) {
        // local/syntax: attend to immediate left/right neighbors
        if (j === selected - 1 || j === selected + 1) return 0.5 + rnd() * 0.15
        return 0.02 + rnd() * 0.18
      }
      // head === 3, subject-tracking: everything attends back to "robot" (index 1),
      // except "robot" itself, which falls back to low near-random weights
      if (selected !== 1 && j === 1) return 0.6 + rnd() * 0.15
      return 0.02 + rnd() * 0.18
    })
  }, [selected, rnd, head])

  useEffect(() => {
    onLiveData?.({ attnTokens: TOKENS, attnWeights: weights, attnSelected: selected })
  }, [weights, selected])

  const gap = (W - 60) / (TOKENS.length - 1)
  const y = 150
  const xAt = (i: number) => 30 + i * gap

  return (
    <g>
      {TOKENS.map((_, i) =>
        weights[i] > 0 ? (
          <line
            key={i}
            x1={xAt(selected)}
            y1={y}
            x2={xAt(i)}
            y2={y}
            stroke="var(--color-lime-ink)"
            strokeWidth={1 + weights[i] * 5}
            opacity={0.25 + weights[i] * 0.7}
          />
        ) : null,
      )}
      {TOKENS.map((tok, i) => (
        <g key={i} onClick={() => setSelected(i)} className="cursor-pointer">
          <rect
            x={xAt(i) - 22}
            y={y - 16}
            width={44}
            height={32}
            rx={8}
            fill={i === selected ? 'var(--color-lime)' : 'var(--color-surface-2)'}
            stroke={i === selected ? 'var(--color-lime)' : 'var(--color-line)'}
            strokeWidth={1.4}
          />
          <text x={xAt(i)} y={y + 5} textAnchor="middle" fontSize="10" fill={i === selected ? 'var(--color-ink)' : 'var(--color-paper)'} fontWeight={i === selected ? 700 : 400}>
            {tok}
          </text>
        </g>
      ))}
      <text x={W / 2} y={220} textAnchor="middle" fontSize="10" fill="var(--color-muted)">
        click any token to see what it attends to
      </text>
    </g>
  )
}

export default function SequencePlayground({
  seed,
  variant,
  onLiveData,
}: {
  seed: string
  variant: 'rnn' | 'attention'
  onLiveData?: OnLiveData
}) {
  const [runId, setRunId] = useState(0)
  const [example, setExample] = useState<RnnExample>('medium')
  const [head, setHead] = useState<AttentionHead>(1)
  const steps = RNN_EXAMPLES[example]

  useEffect(() => {
    if (variant === 'rnn') onLiveData?.({ rnnLength: steps.length })
  }, [steps])

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-[var(--color-surface)]">
        {variant === 'rnn' ? <RNNViz runId={runId} steps={steps} /> : <AttentionViz seed={seed} head={head} onLiveData={onLiveData} />}
      </svg>
      <div className="mt-3">
        <p className="text-xs text-[var(--color-muted)]">
          {variant === 'rnn'
            ? 'The hidden state carries context from one step into the next — pick an example below, then replay.'
            : "Self-attention weighs every other token when building a token's meaning — click any token, or switch heads below."}
        </p>
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          {variant === 'rnn' && (
            <>
              <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] mr-0.5">Example</span>
              {(Object.keys(RNN_EXAMPLES) as RnnExample[]).map((ex) => (
                <button
                  key={ex}
                  onClick={() => {
                    setExample(ex)
                    setRunId((r) => r + 1)
                  }}
                  className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                    example === ex
                      ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                      : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
                  }`}
                >
                  {RNN_EXAMPLE_LABEL[ex]}
                </button>
              ))}
              <span className="w-px h-4 bg-[var(--color-line)] mx-1" />
              <button
                onClick={() => setRunId((r) => r + 1)}
                className="text-xs px-3 py-1 rounded-full bg-[var(--color-lime)] text-[var(--color-ink)] font-medium hover:brightness-110 transition"
              >
                Replay
              </button>
            </>
          )}
          {variant === 'attention' && (
            <>
              <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] mr-0.5">Head</span>
              {([1, 2, 3] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => setHead(h)}
                  className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                    head === h
                      ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                      : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
                  }`}
                >
                  Head {h}
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

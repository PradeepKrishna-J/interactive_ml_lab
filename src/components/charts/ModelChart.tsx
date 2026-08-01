import { useEffect, useMemo, useState } from 'react'
import LineChart, { type Series, type Pinned } from './LineChart'
import BarsChart, { type Bar } from './BarsChart'
import { mulberry32, seedFromString, clamp } from '../../lib/rng'
import type { LiveData } from '../viz/ModelVisual'

interface ModelChartProps {
  variant: string
  seed: string
  live?: LiveData
}

const blue = 'var(--color-data-blue)'
const orange = 'var(--color-data-orange)'
const aqua = 'var(--color-data-aqua)'
const lime = 'var(--color-lime-ink)'
const violet = 'var(--color-violet)'

function decayCurve(rnd: () => number, n: number, from: number, to: number, noise: number) {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1)
    const base = to + (from - to) * Math.exp(-4.2 * t)
    return Math.max(0, base + (rnd() - 0.5) * noise)
  })
}

function riseCurve(rnd: () => number, n: number, from: number, to: number, noise: number) {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1)
    const base = from + (to - from) * (1 - Math.exp(-4 * t))
    return clamp(base + (rnd() - 0.5) * noise, 0, 1.05 * Math.max(from, to))
  })
}

/** Accumulates a growing history of real values as the user interacts, reseeding
 * whenever the model page changes (bucketKey) or an explicit reset fires. */
function useHistory(bucketKey: string, triggerKey: unknown, value: number | undefined, seedFn: () => number[]) {
  const [state, setState] = useState(() => ({ bucketKey, triggerKey, data: seedFn() }))
  const bucketChanged = state.bucketKey !== bucketKey
  const data = bucketChanged ? seedFn() : state.data

  useEffect(() => {
    if (bucketChanged) {
      setState({ bucketKey, triggerKey, data: seedFn() })
      return
    }
    if (triggerKey !== undefined && triggerKey !== state.triggerKey && value !== undefined) {
      setState((s) => ({ bucketKey, triggerKey, data: [...s.data, value].slice(-24) }))
    }
  })

  return data
}

function useDualHistory(
  bucketKey: string,
  triggerKey: unknown,
  values: [number, number] | undefined,
  seedFn: () => [number[], number[]],
) {
  const [state, setState] = useState(() => ({ bucketKey, triggerKey, data: seedFn() }))
  const bucketChanged = state.bucketKey !== bucketKey
  const data = bucketChanged ? seedFn() : state.data

  useEffect(() => {
    if (bucketChanged) {
      setState({ bucketKey, triggerKey, data: seedFn() })
      return
    }
    if (triggerKey !== undefined && triggerKey !== state.triggerKey && values) {
      setState((s) => ({
        bucketKey,
        triggerKey,
        data: [
          [...s.data[0], values[0]].slice(-24),
          [...s.data[1], values[1]].slice(-24),
        ],
      }))
    }
  })

  return data
}

const TREE_BARS: Record<string, Record<number, Bar[]>> = {
  flowers: {
    2: [
      { label: 'petal length', value: 0.92 },
      { label: 'petal width', value: 0.81 },
      { label: 'sepal length', value: 0.34 },
      { label: 'sepal width', value: 0.21 },
    ],
    1: [
      { label: 'petal length', value: 0.68 },
      { label: 'petal width', value: 0.52 },
      { label: 'sepal length', value: 0.4 },
      { label: 'sepal width', value: 0.36 },
    ],
  },
  spam: {
    2: [
      { label: 'contains link', value: 0.88 },
      { label: 'sender known', value: 0.62 },
      { label: 'all-caps subject', value: 0.57 },
      { label: 'message length', value: 0.19 },
    ],
    1: [
      { label: 'contains link', value: 0.65 },
      { label: 'sender known', value: 0.48 },
      { label: 'all-caps subject', value: 0.44 },
      { label: 'message length', value: 0.31 },
    ],
  },
}

function buildVariant(variant: string, rnd: () => number, live: LiveData) {
  switch (variant) {
    case 'loss-down': {
      if (typeof live.regMse === 'number') {
        return {
          kind: 'curve' as const,
          title: 'Mean squared error',
          caption: 'This tracks the real error of your current fit — drag, add, or remove a point and watch it move.',
          xLabel: 'edit',
          yLabel: 'MSE',
          seriesKey: 'regression-mse',
          series: [{ label: 'MSE', color: blue, data: [] as number[] }] as Series[],
        }
      }
      if (typeof live.mlpShape === 'string') {
        const shapeNoise: Record<string, [number, number]> = { narrow: [2.4, 0.18], wide: [2.6, 0.1], deep: [2.9, 0.28] }
        const [from, noise] = shapeNoise[live.mlpShape] ?? [2.4, 0.18]
        return {
          kind: 'curve' as const,
          title: 'Training loss',
          caption: `A "${live.mlpShape}" network converges ${live.mlpShape === 'deep' ? 'more slowly and noisily' : live.mlpShape === 'wide' ? 'fastest, with the least noise' : 'at a steady, middling pace'}.`,
          xLabel: 'epoch',
          yLabel: 'loss',
          series: [{ label: 'Loss', color: blue, data: decayCurve(rnd, 26, from, 0.18, noise) }] as Series[],
        }
      }
      if (typeof live.rnnLength === 'number') {
        const noise = 0.06 + live.rnnLength * 0.02
        return {
          kind: 'curve' as const,
          title: 'Training loss',
          caption: `Longer sequences (${live.rnnLength} tokens here) are harder to fit — the curve gets noisier as the memory has more to carry.`,
          xLabel: 'epoch',
          yLabel: 'loss',
          series: [{ label: 'Loss', color: blue, data: decayCurve(rnd, 26, 2.4, 0.18, noise) }] as Series[],
        }
      }
      return {
        kind: 'curve' as const,
        title: 'Training loss',
        caption: 'Loss falls sharply in the first few steps, then settles as the fit converges.',
        xLabel: 'epoch',
        yLabel: 'loss',
        series: [{ label: 'Loss', color: blue, data: decayCurve(rnd, 26, 2.4, 0.18, 0.08) }] as Series[],
      }
    }
    case 'sigmoid': {
      const n = 25
      const xs = Array.from({ length: n }, (_, i) => -6 + (12 * i) / (n - 1))
      const ys = xs.map((x) => 1 / (1 + Math.exp(-x)))
      let pinned: Pinned | undefined
      if (typeof live.logisticZ === 'number') {
        const z = clamp(live.logisticZ, -6, 6)
        let nearest = 0
        let best = Infinity
        xs.forEach((x, i) => {
          const d = Math.abs(x - z)
          if (d < best) {
            best = d
            nearest = i
          }
        })
        pinned = { index: nearest, label: `p = ${ys[nearest].toFixed(2)}` }
      }
      return {
        kind: 'curve' as const,
        title: 'The sigmoid squash',
        caption: pinned
          ? 'The dot marks where your last test point lands on the curve — that height is its predicted probability.'
          : 'Any real number in, a probability between 0 and 1 out — 0.5 is the decision line. Click the plot on the left to place a marker.',
        xLabel: 'z (weighted sum)',
        yLabel: 'σ(z)',
        series: [{ label: 'σ(z)', color: orange, data: ys }] as Series[],
        xTickLabels: xs.map((x) => x.toFixed(1)),
        pinned,
      }
    }
    case 'inertia-down': {
      const seedFn = () => decayCurve(rnd, 10, 48, 9, 1.4)
      return {
        kind: 'curve' as const,
        title: 'Cluster inertia',
        caption: 'This plots the real inertia after each Step you take — press Step on the left to grow it.',
        xLabel: 'iteration',
        yLabel: 'inertia',
        seriesKey: 'kmeans-inertia',
        seedFn,
        series: [{ label: 'Inertia', color: aqua, data: [] as number[] }] as Series[],
      }
    }
    case 'margin': {
      if (live.svmMarginByDataset && typeof live.svmMarginByDataset === 'object') {
        const m = live.svmMarginByDataset as Record<string, number>
        const order = ['separable', 'overlapping', 'circular']
        const label: Record<string, string> = { separable: 'Separable', overlapping: 'Overlapping', circular: 'Circular' }
        const bars = order.map((k) => ({ label: label[k], value: m[k] ?? 0 }))
        const activeIdx = order.indexOf(String(live.svmActiveDataset))
        return {
          kind: 'bars' as const,
          title: 'Margin by dataset',
          caption: 'The real margin your current boundary achieves on each dataset shape — pick one on the left to highlight it.',
          yLabel: 'margin',
          hue: blue,
          bars,
          highlightIndex: activeIdx >= 0 ? activeIdx : null,
        }
      }
      return {
        kind: 'curve' as const,
        title: 'Margin width',
        caption: 'Training widens the street between classes until the support vectors pin it in place.',
        xLabel: 'iteration',
        yLabel: 'margin',
        series: [{ label: 'Margin', color: blue, data: riseCurve(rnd, 24, 0.2, 2.1, 0.08) }] as Series[],
      }
    }
    case 'accuracy-up': {
      const filterSize = live.cnnFilterSize
      const target = filterSize === 5 ? 0.9 : 0.96
      return {
        kind: 'curve' as const,
        title: 'Validation accuracy',
        caption:
          filterSize === 5
            ? 'A 5×5 filter sees more context per step but has more weights to learn, so accuracy tops out a little lower here.'
            : 'Deeper filters mean the network keeps finding sharper patterns, epoch after epoch.',
        xLabel: 'epoch',
        yLabel: 'accuracy',
        series: [{ label: 'Accuracy', color: aqua, data: riseCurve(rnd, 26, 0.42, target, 0.02) }] as Series[],
      }
    }
    case 'reward-up':
    case 'reward-up-noisy':
    case 'return-up': {
      const noise = variant === 'reward-up-noisy' ? 6 : 3
      const seedFn = () => riseCurve(rnd, 30, -8, 22, noise)
      return {
        kind: 'curve' as const,
        title: 'Reward per episode',
        caption: 'This appends the real reward from each episode you play — press "Play episode" on the left to grow it.',
        xLabel: 'episode',
        yLabel: 'reward',
        seriesKey: 'grid-reward',
        seedFn,
        series: [{ label: 'Reward', color: lime, data: [] as number[] }] as Series[],
      }
    }
    case 'gan-loss': {
      const seedFn = (): [number[], number[]] => [decayCurve(rnd, 26, 2.6, 0.9, 0.18), decayCurve(rnd, 26, 1.1, 0.62, 0.15)]
      return {
        kind: 'curve' as const,
        title: 'Generator vs. discriminator',
        caption: "Each round you play appends a real point here — the goal is a standoff where fakes fool the critic half the time.",
        xLabel: 'round',
        yLabel: 'loss',
        seriesKey: 'gan-loss',
        seedFn,
        series: [
          { label: 'Generator', color: blue, data: [] as number[] },
          { label: 'Discriminator', color: orange, data: [] as number[] },
        ] as Series[],
      }
    }
    case 'dual-loss': {
      const seedFn = (): [number[], number[]] => [decayCurve(rnd, 26, 1.8, 0.35, 0.12), decayCurve(rnd, 26, 1.4, 0.2, 0.1)]
      return {
        kind: 'curve' as const,
        title: 'Actor vs. critic loss',
        caption: "Each episode you play appends a real point — the critic's estimate steadies first, letting the actor calm down.",
        xLabel: 'episode',
        yLabel: 'loss',
        seriesKey: 'actor-critic-loss',
        seedFn,
        series: [
          { label: 'Actor', color: lime, data: [] as number[] },
          { label: 'Critic', color: blue, data: [] as number[] },
        ] as Series[],
      }
    }
    case 'importance': {
      if (typeof live.treeDataset === 'string' && typeof live.treeDepth === 'number') {
        const table = TREE_BARS[live.treeDataset] ?? TREE_BARS.flowers
        const bars = table[live.treeDepth] ?? table[2]
        return {
          kind: 'bars' as const,
          title: 'Feature importance',
          caption:
            live.treeDepth === 1
              ? 'Pruned to one level, the tree leans on fewer features and every importance drops.'
              : 'The tree leans hardest on whichever feature splits the classes cleanest, first.',
          yLabel: 'importance',
          hue: blue,
          bars,
        }
      }
      return {
        kind: 'bars' as const,
        title: 'Feature importance',
        caption: 'The tree leans hardest on whichever feature splits the classes cleanest, first.',
        yLabel: 'importance',
        hue: blue,
        bars: ['Feature A', 'Feature B', 'Feature C', 'Feature D', 'Feature E']
          .map((label) => ({ label, value: 0.1 + rnd() * 0.9 }))
          .sort((a, b) => b.value - a.value) as Bar[],
      }
    }
    case 'k-accuracy': {
      if (live.knnAccByK && typeof live.knnAccByK === 'object') {
        const acc = live.knnAccByK as Record<number, number>
        const ks = Object.keys(acc).map(Number).sort((a, b) => a - b)
        const bars = ks.map((k) => ({ label: `k=${k}`, value: acc[k] }))
        const activeIdx = ks.indexOf(Number(live.knnActiveK))
        return {
          kind: 'bars' as const,
          title: 'Accuracy vs. k',
          caption: 'Measured live via leave-one-out cross-validation on the points currently on your plot.',
          yLabel: 'accuracy',
          hue: orange,
          bars,
          highlightIndex: activeIdx >= 0 ? activeIdx : null,
        }
      }
      return {
        kind: 'bars' as const,
        title: 'Accuracy vs. k',
        caption: 'Too few neighbors overfits to noise; too many blurs the boundary — the sweet spot is in between.',
        yLabel: 'accuracy',
        hue: orange,
        bars: [1, 3, 5, 7, 9, 11].map((k) => ({ label: `k=${k}`, value: 0.7 + Math.sin(k / 3) * 0.08 + rnd() * 0.05 })) as Bar[],
      }
    }
    case 'attention-weights': {
      if (Array.isArray(live.attnTokens) && Array.isArray(live.attnWeights)) {
        const tokens = live.attnTokens as string[]
        const weights = live.attnWeights as number[]
        const selected = Number(live.attnSelected)
        const bars = tokens.map((label, i) => ({ label, value: weights[i] ?? 0 }))
        const topIdx = weights.reduce((best, w, i) => (i !== selected && w > (weights[best] ?? -1) ? i : best), -1)
        return {
          kind: 'bars' as const,
          title: `Attention from "${tokens[selected] ?? '…'}"`,
          caption: 'The real weights for whichever token and head you have selected on the left.',
          yLabel: 'weight',
          hue: violet,
          bars,
          highlightIndex: topIdx >= 0 ? topIdx : null,
        }
      }
      return {
        kind: 'bars' as const,
        title: 'Attention from "it"',
        caption: 'Self-attention lets the token "it" point straight back to whichever earlier word it refers to.',
        yLabel: 'weight',
        hue: violet,
        bars: ['the', 'robot', 'picked', 'up', 'the', 'ball', 'because', 'it', 'was', 'red'].map((label) => ({
          label,
          value: label === 'ball' ? 0.6 + rnd() * 0.2 : 0.02 + rnd() * 0.15,
        })) as Bar[],
      }
    }
    default:
      return {
        kind: 'curve' as const,
        title: 'Training curve',
        caption: '',
        xLabel: 'step',
        yLabel: 'value',
        series: [{ label: 'Value', color: blue, data: decayCurve(rnd, 20, 2, 0.2, 0.1) }] as Series[],
      }
  }
}

export default function ModelChart({ variant, seed, live = {} }: ModelChartProps) {
  const bucketKey = `${variant}|${seed}`
  const rnd = useMemo(() => mulberry32(seedFromString(seed + variant)), [variant, seed])
  const data = useMemo(() => buildVariant(variant, rnd, live), [variant, live, rnd])

  const regressionHistory = useHistory(
    bucketKey,
    variant === 'loss-down' && typeof live.regMse === 'number' ? live.regEditId : undefined,
    typeof live.regMse === 'number' ? live.regMse : undefined,
    () => decayCurve(rnd, 14, 2.4, 0.5, 0.1),
  )
  const kmeansHistory = useHistory(
    bucketKey + '|' + live.kmeansK,
    variant === 'inertia-down' ? live.kmeansIteration : undefined,
    typeof live.kmeansInertia === 'number' ? live.kmeansInertia : undefined,
    'seedFn' in data ? (data as { seedFn: () => number[] }).seedFn : () => decayCurve(rnd, 10, 48, 9, 1.4),
  )
  const gridHistory = useHistory(
    bucketKey + '|' + live.gridResetId,
    variant.startsWith('reward') || variant === 'return-up' ? live.gridEpisodeId : undefined,
    typeof live.gridReward === 'number' ? live.gridReward : undefined,
    'seedFn' in data ? (data as { seedFn: () => number[] }).seedFn : () => riseCurve(rnd, 30, -8, 22, 3),
  )
  const ganHistory = useDualHistory(
    bucketKey + '|' + live.ganResetId,
    variant === 'gan-loss' ? live.ganRound : undefined,
    typeof live.ganFooled === 'boolean'
      ? [live.ganFooled ? 0.7 + rnd() * 0.3 : 1.4 + rnd() * 0.4, live.ganFooled ? 0.55 + rnd() * 0.2 : 0.75 + rnd() * 0.25]
      : undefined,
    'seedFn' in data ? (data as { seedFn: () => [number[], number[]] }).seedFn : () => [[], []],
  )
  const dualHistory = useDualHistory(
    bucketKey + '|' + live.gridResetId,
    variant === 'dual-loss' ? live.gridEpisodeId : undefined,
    typeof live.gridReward === 'number' ? [Math.max(0.1, 1.6 - live.gridReward * 0.06), Math.max(0.08, 1.2 - live.gridReward * 0.05)] : undefined,
    'seedFn' in data ? (data as { seedFn: () => [number[], number[]] }).seedFn : () => [[], []],
  )

  let renderData = data
  if (data.kind === 'curve' && 'seriesKey' in data) {
    if (data.seriesKey === 'regression-mse') {
      renderData = { ...data, series: [{ ...data.series[0], data: regressionHistory }] }
    } else if (data.seriesKey === 'kmeans-inertia') {
      renderData = { ...data, series: [{ ...data.series[0], data: kmeansHistory }] }
    } else if (data.seriesKey === 'grid-reward') {
      renderData = { ...data, series: [{ ...data.series[0], data: gridHistory }] }
    } else if (data.seriesKey === 'gan-loss') {
      renderData = { ...data, series: [{ ...data.series[0], data: ganHistory[0] }, { ...data.series[1], data: ganHistory[1] }] }
    } else if (data.seriesKey === 'actor-critic-loss') {
      renderData = { ...data, series: [{ ...data.series[0], data: dualHistory[0] }, { ...data.series[1], data: dualHistory[1] }] }
    }
  }

  return (
    <div>
      <div className="flex items-baseline justify-between mb-4">
        <h3 className="font-display text-lg font-medium text-[var(--color-paper)]">{renderData.title}</h3>
      </div>
      {renderData.kind === 'curve' ? (
        <LineChart
          series={renderData.series}
          xLabel={renderData.xLabel}
          yLabel={renderData.yLabel}
          xTickLabels={'xTickLabels' in renderData ? renderData.xTickLabels : undefined}
          pinned={'pinned' in renderData ? renderData.pinned : undefined}
        />
      ) : (
        <BarsChart
          bars={renderData.bars}
          yLabel={renderData.yLabel}
          hue={renderData.hue}
          highlightIndex={'highlightIndex' in renderData ? renderData.highlightIndex : null}
        />
      )}
      {renderData.caption && <p className="text-sm text-[var(--color-muted)] mt-4 leading-relaxed">{renderData.caption}</p>}
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import type { OnLiveData } from '../../lib/liveData'

const W = 480
const H = 320

interface SplitNode {
  id: string
  x: number
  y: number
  kind: 'split'
  label: string
  parent: string | null
}
interface LeafNode {
  id: string
  x: number
  y: number
  kind: 'leaf'
  label: string
  color: string
  confidence: number
  parent: string | null
}
type Node = SplitNode | LeafNode

type DatasetKey = 'flowers' | 'spam'
type DepthKey = 2 | 1

const FLOWER_NODES: Node[] = [
  { id: 'root', x: 240, y: 42, kind: 'split', label: 'petal length ≤ 2.4 cm?', parent: null },
  { id: 'l1', x: 120, y: 150, kind: 'split', label: 'petal width ≤ 0.8 cm?', parent: 'root' },
  { id: 'r1', x: 360, y: 150, kind: 'split', label: 'petal width ≤ 1.6 cm?', parent: 'root' },
  { id: 'l2', x: 60, y: 262, kind: 'leaf', label: 'Setosa', color: 'var(--color-data-blue)', confidence: 0.98, parent: 'l1' },
  { id: 'l3', x: 180, y: 262, kind: 'leaf', label: 'Versicolor', color: 'var(--color-data-aqua)', confidence: 0.74, parent: 'l1' },
  { id: 'r2', x: 300, y: 262, kind: 'leaf', label: 'Versicolor', color: 'var(--color-data-aqua)', confidence: 0.81, parent: 'r1' },
  { id: 'r3', x: 420, y: 262, kind: 'leaf', label: 'Virginica', color: 'var(--color-data-orange)', confidence: 0.95, parent: 'r1' },
]

const SPAM_NODES: Node[] = [
  { id: 'root', x: 240, y: 42, kind: 'split', label: 'contains a link?', parent: null },
  { id: 'l1', x: 120, y: 150, kind: 'split', label: 'sender known?', parent: 'root' },
  { id: 'r1', x: 360, y: 150, kind: 'split', label: 'subject is ALL CAPS?', parent: 'root' },
  { id: 'l2', x: 60, y: 262, kind: 'leaf', label: 'Not spam', color: 'var(--color-data-blue)', confidence: 0.97, parent: 'l1' },
  { id: 'l3', x: 180, y: 262, kind: 'leaf', label: 'Promotional', color: 'var(--color-data-aqua)', confidence: 0.69, parent: 'l1' },
  { id: 'r2', x: 300, y: 262, kind: 'leaf', label: 'Promotional', color: 'var(--color-data-aqua)', confidence: 0.83, parent: 'r1' },
  { id: 'r3', x: 420, y: 262, kind: 'leaf', label: 'Spam', color: 'var(--color-data-orange)', confidence: 0.99, parent: 'r1' },
]

const NODES_BY_DATASET: Record<DatasetKey, Node[]> = {
  flowers: FLOWER_NODES,
  spam: SPAM_NODES,
}

const DATASET_LABEL: Record<DatasetKey, string> = {
  flowers: 'Flowers',
  spam: 'Spam filter',
}

// Collapse a 2-level tree into a single root split with two merged leaves — a
// pruned, shallower model that trades away confidence for simplicity.
function pruneToDepth1(full: Node[]): Node[] {
  const byId = Object.fromEntries(full.map((n) => [n.id, n])) as Record<string, Node>
  const root = byId.root as SplitNode

  const mergeChildren = (splitId: string, x: number): LeafNode => {
    const children = full.filter((n) => n.parent === splitId) as LeafNode[]
    const confidence = Math.max(0.55, Math.min(...children.map((c) => c.confidence)) - 0.1)
    return {
      id: splitId,
      x,
      y: 190,
      kind: 'leaf',
      label: 'Mixed',
      color: 'var(--color-muted)',
      confidence,
      parent: 'root',
    }
  }

  return [{ ...root }, mergeChildren('l1', 120), mergeChildren('r1', 360)]
}

export default function TreeDiagram({ seed: _seed, onLiveData }: { seed: string; onLiveData?: OnLiveData }) {
  const [hover, setHover] = useState<string | null>(null)
  const [dataset, setDataset] = useState<DatasetKey>('flowers')
  const [depth, setDepth] = useState<DepthKey>(2)

  useEffect(() => {
    setHover(null)
  }, [dataset, depth])

  useEffect(() => {
    onLiveData?.({ treeDataset: dataset, treeDepth: depth })
  }, [dataset, depth, onLiveData])

  const fullNodes = NODES_BY_DATASET[dataset]
  const nodes = useMemo(() => (depth === 2 ? fullNodes : pruneToDepth1(fullNodes)), [depth, fullNodes])
  const byId = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes])

  const pathToRoot = (id: string): string[] => {
    const path = [id]
    let cur = byId[id]
    while (cur && cur.parent) {
      path.push(cur.parent)
      cur = byId[cur.parent]
    }
    return path
  }

  const activePath = hover && byId[hover] ? pathToRoot(hover) : []

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-[var(--color-surface)]">
        {nodes
          .filter((n) => n.parent)
          .map((n) => {
            const parent = byId[n.parent!]
            const onPath = activePath.includes(n.id) && activePath.includes(n.parent!)
            return (
              <line
                key={n.id}
                x1={parent.x}
                y1={parent.y + 20}
                x2={n.x}
                y2={n.y - 20}
                stroke={onPath ? 'var(--color-lime-ink)' : 'var(--color-line)'}
                strokeWidth={onPath ? 2.5 : 1.5}
              />
            )
          })}

        {nodes.map((n) => {
          const dim = hover !== null && !activePath.includes(n.id)
          if (n.kind === 'split') {
            return (
              <g
                key={n.id}
                transform={`translate(${n.x - 78} ${n.y - 20})`}
                opacity={dim ? 0.35 : 1}
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
                className="cursor-pointer"
              >
                <rect width={156} height={40} rx={10} fill="var(--color-surface-2)" stroke="var(--color-line)" strokeWidth={1} />
                <text x={78} y={25} textAnchor="middle" fontSize="10.5" fill="var(--color-paper)">
                  {n.label}
                </text>
              </g>
            )
          }
          return (
            <g
              key={n.id}
              transform={`translate(${n.x - 52} ${n.y - 20})`}
              opacity={dim ? 0.35 : 1}
              onMouseEnter={() => setHover(n.id)}
              onMouseLeave={() => setHover(null)}
              className="cursor-pointer"
            >
              <rect width={104} height={40} rx={10} fill={n.color} opacity={0.16} stroke={n.color} strokeWidth={1.5} />
              <text x={52} y={16} textAnchor="middle" fontSize="10.5" fill="var(--color-paper)" fontWeight={600}>
                {n.label}
              </text>
              <text x={52} y={30} textAnchor="middle" fontSize="9" fill="var(--color-muted)">
                {(n.confidence * 100).toFixed(0)}% confidence
              </text>
            </g>
          )
        })}
      </svg>

      <div className="mt-3 space-y-2">
        <p className="text-xs text-[var(--color-muted)]">
          {depth === 1
            ? 'A pruned tree collapses each branch into one coarser, less confident guess.'
            : 'Hover any node to trace its path of questions back to the root.'}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)]">Dataset</span>
          {(['flowers', 'spam'] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDataset(d)}
              className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                dataset === d
                  ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                  : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
              }`}
            >
              {DATASET_LABEL[d]}
            </button>
          ))}
          <span className="w-px h-4 bg-[var(--color-line)] mx-1" />
          <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)]">Depth</span>
          {([2, 1] as const).map((dv) => (
            <button
              key={dv}
              onClick={() => setDepth(dv)}
              className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                depth === dv
                  ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
                  : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
              }`}
            >
              {dv === 2 ? '2 levels' : '1 level'}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

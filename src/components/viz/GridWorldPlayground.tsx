import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import type { OnLiveData } from '../../lib/liveData'

const N = 5
const CELL = 50
const ORIGIN_X = (480 - N * CELL) / 2
const ORIGIN_Y = 26
const START: [number, number] = [4, 0]
const GOAL: [number, number] = [0, 4]
const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
const ARROW_DIR: Record<string, number> = { '1,0': 90, '-1,0': -90, '0,1': 0, '0,-1': 180 }
const REWARD_CYCLE = [0, 10, -10]

const key = (r: number, c: number) => `${r},${c}`
const cx = (c: number) => ORIGIN_X + c * CELL + CELL / 2
const cy = (r: number) => ORIGIN_Y + r * CELL + CELL / 2
const isStart = (r: number, c: number) => r === START[0] && c === START[1]
const isGoal = (r: number, c: number) => r === GOAL[0] && c === GOAL[1]

interface Scenario {
  walls: string[]
  rewards: Record<string, number>
}

const SCENARIOS: Record<string, Scenario> = {
  open: { walls: ['2,2'], rewards: {} },
  maze: { walls: ['1,0', '1,1', '1,2', '1,3', '3,1', '3,2', '3,3', '3,4'], rewards: {} },
  shortcut: { walls: [], rewards: { '2,2': -10, '1,3': 10 } },
}

function isConnected(walls: Set<string>) {
  const seen = new Set([key(...START)])
  const queue: [number, number][] = [START]
  while (queue.length) {
    const [r, c] = queue.shift()!
    if (r === GOAL[0] && c === GOAL[1]) return true
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue
      const k = key(nr, nc)
      if (walls.has(k) || seen.has(k)) continue
      seen.add(k)
      queue.push([nr, nc])
    }
  }
  return false
}

function stepCost(r: number, c: number, rewards: Record<string, number>) {
  const rv = rewards[key(r, c)] || 0
  return Math.min(2.2, Math.max(0.15, 1 - rv * 0.06))
}

function costToGoal(walls: Set<string>, rewards: Record<string, number>) {
  const cost: number[][] = Array.from({ length: N }, () => Array(N).fill(Infinity))
  const visited: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false))
  cost[GOAL[0]][GOAL[1]] = 0
  for (let iter = 0; iter < N * N; iter++) {
    let br = -1
    let bc = -1
    let bd = Infinity
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        if (!visited[r][c] && cost[r][c] < bd) {
          bd = cost[r][c]
          br = r
          bc = c
        }
      }
    if (br === -1) break
    visited[br][bc] = true
    for (const [dr, dc] of DIRS) {
      const nr = br + dr
      const nc = bc + dc
      if (nr < 0 || nr >= N || nc < 0 || nc >= N || walls.has(key(nr, nc))) continue
      const next = cost[br][bc] + stepCost(br, bc, rewards)
      if (next < cost[nr][nc]) cost[nr][nc] = next
    }
  }
  return cost
}

function greedyPath(cost: number[][], walls: Set<string>): [number, number][] {
  const path: [number, number][] = [START]
  let [r, c] = START
  let guard = 0
  while ((r !== GOAL[0] || c !== GOAL[1]) && guard++ < N * N) {
    let best: [number, number] = [r, c]
    let bestC = cost[r][c]
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (nr < 0 || nr >= N || nc < 0 || nc >= N || walls.has(key(nr, nc))) continue
      if (cost[nr][nc] < bestC) {
        bestC = cost[nr][nc]
        best = [nr, nc]
      }
    }
    if (best[0] === r && best[1] === c) break
    ;[r, c] = best
    path.push(best)
  }
  return path
}

type Mode = 'walls' | 'rewards'

export default function GridWorldPlayground({
  variant,
  onLiveData,
}: {
  seed: string
  variant: 'qtable' | 'dqn' | 'policy' | 'actor-critic'
  onLiveData?: OnLiveData
}) {
  const [runId, setRunId] = useState(0)
  const [hovered, setHovered] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('walls')
  const [scenario, setScenario] = useState<'open' | 'maze' | 'shortcut'>('open')
  const [walls, setWalls] = useState<Set<string>>(new Set(SCENARIOS.open.walls))
  const [rewards, setRewards] = useState<Record<string, number>>({ ...SCENARIOS.open.rewards })
  const [blocked, setBlocked] = useState(false)
  const [episodeId, setEpisodeId] = useState(0)
  const [resetId, setResetId] = useState(0)

  const applyScenario = (name: 'open' | 'maze' | 'shortcut') => {
    setScenario(name)
    setWalls(new Set(SCENARIOS[name].walls))
    setRewards({ ...SCENARIOS[name].rewards })
    setBlocked(false)
    setRunId((r) => r + 1)
    const nextResetId = resetId + 1
    setResetId(nextResetId)
    onLiveData?.({ gridResetId: nextResetId })
  }

  const playEpisode = () => {
    setRunId((r) => r + 1)
    const totalCost = cost[START[0]][START[1]]
    const reward = Math.round((10 - totalCost) * 3)
    const nextEpisodeId = episodeId + 1
    setEpisodeId(nextEpisodeId)
    onLiveData?.({ gridEpisodeId: nextEpisodeId, gridReward: reward, gridResetId: resetId })
  }

  const handleCellClick = (r: number, c: number) => {
    if (isStart(r, c) || isGoal(r, c)) return
    const k = key(r, c)
    if (mode === 'walls') {
      if (walls.has(k)) {
        setWalls((prev) => {
          const next = new Set(prev)
          next.delete(k)
          return next
        })
        setRunId((v) => v + 1)
        return
      }
      const attempt = new Set(walls)
      attempt.add(k)
      if (!isConnected(attempt)) {
        setBlocked(true)
        window.setTimeout(() => setBlocked(false), 1200)
        return
      }
      setWalls(attempt)
      setRewards((prev) => {
        if (!(k in prev)) return prev
        const next = { ...prev }
        delete next[k]
        return next
      })
      setRunId((v) => v + 1)
    } else {
      if (walls.has(k)) return
      setRewards((prev) => {
        const cur = prev[k] ?? 0
        const idx = REWARD_CYCLE.indexOf(cur)
        const nextVal = REWARD_CYCLE[(idx + 1) % REWARD_CYCLE.length]
        const next = { ...prev }
        if (nextVal === 0) delete next[k]
        else next[k] = nextVal
        return next
      })
      setRunId((v) => v + 1)
    }
  }

  const cost = useMemo(() => costToGoal(walls, rewards), [walls, rewards])
  const path = useMemo(() => greedyPath(cost, walls), [cost, walls])
  const maxCost = Math.max(...cost.flat().filter((d) => Number.isFinite(d)), 1)

  const policyDir = useMemo(() => {
    const dirs: Record<string, number> = {}
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (walls.has(key(r, c)) || isGoal(r, c) || !Number.isFinite(cost[r][c])) continue
        let best = ''
        let bestC = cost[r][c]
        for (const [dr, dc] of DIRS) {
          const nr = r + dr
          const nc = c + dc
          if (nr < 0 || nr >= N || nc < 0 || nc >= N || walls.has(key(nr, nc))) continue
          if (cost[nr][nc] < bestC) {
            bestC = cost[nr][nc]
            best = `${dr},${dc}`
          }
        }
        if (best) dirs[key(r, c)] = ARROW_DIR[best]
      }
    }
    return dirs
  }, [cost, walls])

  const showValues = variant === 'qtable' || variant === 'actor-critic'
  const showArrows = variant === 'policy' || variant === 'actor-critic'
  const valueOnHoverOnly = variant === 'dqn'

  return (
    <div>
      <svg viewBox="0 0 480 320" className="w-full h-auto rounded-xl bg-[var(--color-surface)]">
        {variant === 'dqn' && (
          <g transform="translate(14 14)" opacity={0.85}>
            {[0, 1, 2].map((i) => (
              <circle key={i} cx={i * 12} cy={0} r={4} fill="var(--color-violet)" />
            ))}
            <text x={44} y={4} fontSize="9" fill="var(--color-muted)">
              net
            </text>
          </g>
        )}

        {Array.from({ length: N * N }, (_, i) => {
          const r = Math.floor(i / N)
          const c = i % N
          const k = key(r, c)
          const isWall = walls.has(k)
          const goal = isGoal(r, c)
          const start = isStart(r, c)
          const reward = rewards[k]
          const d = cost[r][c]
          const intensity = Number.isFinite(d) ? 1 - d / (maxCost + 1) : 0
          const revealValue = showValues && (!valueOnHoverOnly || hovered === k)

          return (
            <g
              key={i}
              onMouseEnter={() => setHovered(k)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => handleCellClick(r, c)}
              className={start || goal ? '' : 'cursor-pointer'}
            >
              <rect
                x={ORIGIN_X + c * CELL + 1.5}
                y={ORIGIN_Y + r * CELL + 1.5}
                width={CELL - 3}
                height={CELL - 3}
                rx={8}
                fill={isWall ? 'var(--color-surface-3)' : goal ? 'var(--color-lime-ink)' : 'var(--color-surface-2)'}
                stroke={
                  goal
                    ? 'var(--color-lime-ink)'
                    : blocked && mode === 'walls'
                      ? 'var(--color-line)'
                      : reward !== undefined
                        ? reward > 0
                          ? 'var(--color-data-aqua)'
                          : 'var(--color-data-orange)'
                        : 'var(--color-line)'
                }
                strokeWidth={reward !== undefined ? 1.8 : 1.2}
                opacity={goal ? 0.9 : isWall ? 1 : 0.45 + (showValues ? Math.max(0, intensity) * 0.4 : 0)}
              />
              {start && (
                <circle cx={cx(c)} cy={cy(r)} r={CELL / 2 - 8} fill="none" stroke="var(--color-muted)" strokeWidth={1} strokeDasharray="3 3" />
              )}
              {isWall && (
                <text x={cx(c)} y={cy(r) + 4} textAnchor="middle" fontSize="14" fill="var(--color-muted)">
                  ×
                </text>
              )}
              {!isWall && !goal && revealValue && Number.isFinite(d) && (
                <text x={cx(c)} y={cy(r) - 14} textAnchor="middle" fontSize="8.5" fill="var(--color-data-blue)" fontFamily="var(--font-mono)">
                  {(intensity * 9).toFixed(1)}
                </text>
              )}
              {!isWall && !goal && showArrows && policyDir[k] !== undefined && (
                <g transform={`translate(${cx(c)} ${cy(r)}) rotate(${policyDir[k]})`}>
                  <path d="M -6 0 L 6 0 M 2 -5 L 8 0 L 2 5" stroke="var(--color-lime-ink)" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              )}
              {!isWall && !goal && reward !== undefined && (
                <text
                  x={cx(c)}
                  y={cy(r) + 17}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight={700}
                  fill={reward > 0 ? 'var(--color-data-aqua)' : 'var(--color-data-orange)'}
                >
                  {reward > 0 ? `+${reward}` : reward}
                </text>
              )}
            </g>
          )
        })}

        <motion.circle
          key={runId}
          r={11}
          fill="var(--color-data-orange)"
          stroke="var(--color-bg)"
          strokeWidth={2}
          initial={{ cx: cx(START[1]), cy: cy(START[0]) }}
          animate={{ cx: path.map((p) => cx(p[1])), cy: path.map((p) => cy(p[0])) }}
          transition={{ duration: path.length * 0.45, times: path.map((_, i) => i / Math.max(1, path.length - 1)), ease: 'easeInOut' }}
        />
      </svg>

      <div className="flex items-center justify-between mt-3 gap-2 flex-wrap">
        <p className="text-xs text-[var(--color-muted)]">
          {blocked
            ? 'That wall would cut off the only path to the goal.'
            : mode === 'walls'
              ? 'Click a cell to place or remove a wall.'
              : 'Click a cell to cycle none → +10 reward → −10 penalty.'}
        </p>
        <button
          onClick={playEpisode}
          className="text-xs px-3 py-1 rounded-full bg-[var(--color-lime)] text-[var(--color-ink)] font-medium hover:brightness-110 transition"
        >
          Play episode
        </button>
      </div>

      <div className="flex items-center gap-2 mt-3 flex-wrap">
        <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] mr-0.5">Edit</span>
        {(['walls', 'rewards'] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
              mode === m ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]' : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
            }`}
          >
            {m === 'walls' ? 'Walls' : 'Rewards'}
          </button>
        ))}
        <span className="w-px h-4 bg-[var(--color-line)] mx-1" />
        <span className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] mr-0.5">Scenario</span>
        {(['open', 'maze', 'shortcut'] as const).map((s) => (
          <button
            key={s}
            onClick={() => applyScenario(s)}
            className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
              scenario === s ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]' : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)]'
            }`}
          >
            {s === 'open' ? 'Open' : s === 'maze' ? 'Maze' : 'Shortcut'}
          </button>
        ))}
      </div>

      <p className="text-xs text-[var(--color-muted)] mt-3">
        {variant === 'qtable' && 'Each cell shows its learned value — the agent climbs toward the brightest path.'}
        {variant === 'dqn' && "Hover a cell to query the network's estimated value — nothing is stored, only approximated."}
        {variant === 'policy' && "Arrows show the policy's preferred action in every state."}
        {variant === 'actor-critic' && "Arrows are the actor's policy; numbers are the critic's value estimate."}
      </p>
    </div>
  )
}

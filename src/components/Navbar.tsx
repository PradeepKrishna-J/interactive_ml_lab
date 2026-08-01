import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { categoryMeta, modelsByCategory, type Category } from '../data/models'

const CATEGORIES: Category[] = ['ml', 'dl', 'rl']

export default function Navbar() {
  const [open, setOpen] = useState<Category | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(null)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <div className="fixed top-5 inset-x-0 z-50 flex justify-center px-4">
      <div
        ref={rootRef}
        className="relative flex items-center gap-1 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)]/80 backdrop-blur-xl px-2 py-2 shadow-[0_8px_30px_rgba(0,0,0,0.35)]"
      >
        <Link
          to="/"
          onClick={() => setOpen(null)}
          className="flex items-center gap-2 pl-2.5 pr-3 py-1.5 rounded-full hover:bg-[var(--color-overlay-5)] transition-colors"
        >
          <span className="w-6 h-6 rounded-full bg-[conic-gradient(from_180deg,var(--color-lime),var(--color-violet),var(--color-data-blue),var(--color-lime))]" />
          <span className="font-display font-semibold text-sm tracking-tight text-[var(--color-paper)] hidden sm:inline">Learnable</span>
        </Link>

        <div className="w-px h-5 bg-[var(--color-line)] mx-1" />

        {CATEGORIES.map((cat) => {
          const meta = categoryMeta[cat]
          const items = modelsByCategory(cat)
          const isOpen = open === cat
          return (
            <div key={cat} className="relative">
              <button
                onClick={() => setOpen(isOpen ? null : cat)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  isOpen ? 'bg-[var(--color-overlay-10)] text-[var(--color-paper)]' : 'text-[var(--color-muted)] hover:text-[var(--color-paper)]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.accent }} />
                {meta.label}
                <svg width="9" height="9" viewBox="0 0 9 9" className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                  <path d="M1 3 L4.5 6.5 L8 3" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                </svg>
              </button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute top-[calc(100%+12px)] left-1/2 -translate-x-1/2 w-72 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface-2)]/95 backdrop-blur-xl p-2 shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
                  >
                    <p className="px-3 pt-1.5 pb-2 text-[10px] uppercase tracking-wider text-[var(--color-muted)]">{meta.long}</p>
                    <div className="flex flex-col">
                      {items.map((m) => (
                        <button
                          key={m.slug}
                          onClick={() => {
                            setOpen(null)
                            navigate(`/model/${m.slug}`)
                          }}
                          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left hover:bg-[var(--color-overlay-5)] transition-colors group"
                        >
                          <span className="text-sm text-[var(--color-paper)]">{m.name}</span>
                          <span className="text-[var(--color-muted)] opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </div>
  )
}

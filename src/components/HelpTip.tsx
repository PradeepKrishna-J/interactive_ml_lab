import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export default function HelpTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  return (
    <div className="relative inline-flex" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="How to use this"
        className={`w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-semibold transition-colors ${
          open
            ? 'border-[var(--color-lime-ink)] text-[var(--color-lime-ink)]'
            : 'border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-paper)] hover:border-[var(--color-paper)]/30'
        }`}
      >
        ?
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute z-40 top-[calc(100%+10px)] left-0 w-72 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.35)]"
          >
            <p className="text-xs text-[var(--color-paper)] leading-relaxed">{text}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

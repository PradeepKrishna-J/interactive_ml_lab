import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

type Theme = 'dark' | 'light'

function getInitialTheme(): Theme {
  const saved = localStorage.getItem('theme')
  return saved === 'light' ? 'light' : 'dark'
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  return (
    <button
      onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className="fixed bottom-6 right-6 z-50 w-11 h-11 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)]/90 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.3)] flex items-center justify-center hover:border-[var(--color-paper)]/30 transition-colors"
    >
      <AnimatePresence mode="wait" initial={false}>
        {theme === 'dark' ? (
          <motion.svg
            key="moon"
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            initial={{ opacity: 0, rotate: -60, scale: 0.6 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 60, scale: 0.6 }}
            transition={{ duration: 0.25 }}
          >
            <path
              d="M15.5 10.5A6.5 6.5 0 0 1 7.5 2.5a6.5 6.5 0 1 0 8 8Z"
              fill="var(--color-lime)"
            />
          </motion.svg>
        ) : (
          <motion.svg
            key="sun"
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            initial={{ opacity: 0, rotate: -60, scale: 0.6 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 60, scale: 0.6 }}
            transition={{ duration: 0.25 }}
          >
            <circle cx="9" cy="9" r="3.6" fill="var(--color-lime-ink)" />
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i * Math.PI) / 4
              const x1 = 9 + Math.cos(a) * 5.6
              const y1 = 9 + Math.sin(a) * 5.6
              const x2 = 9 + Math.cos(a) * 7.6
              const y2 = 9 + Math.sin(a) * 7.6
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--color-lime-ink)" strokeWidth="1.4" strokeLinecap="round" />
            })}
          </motion.svg>
        )}
      </AnimatePresence>
    </button>
  )
}

import { motion } from 'framer-motion'
import { models } from '../data/models'

const line1 = 'The interactive way'
const line2 = 'to learn ML.'

export default function Hero() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-grid px-6">
      <div
        className="pointer-events-none absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full opacity-25 blur-[110px] animate-float"
        style={{ background: 'var(--color-violet)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-24 w-[460px] h-[460px] rounded-full opacity-20 blur-[110px] animate-float"
        style={{ background: 'var(--color-lime)', animationDelay: '2s' }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,var(--color-bg)_78%)]" />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative inline-flex items-center gap-2 rounded-full border border-[var(--color-line)] bg-[var(--color-overlay-5)] px-4 py-1.5 text-xs text-[var(--color-muted)] mb-8"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-lime)]" />
        {models.length} models · ML · DL · RL
      </motion.div>

      <h1 className="relative font-display font-semibold text-center leading-[0.98] tracking-tight text-[clamp(2.6rem,8vw,6.4rem)] max-w-5xl">
        <span className="block overflow-hidden">
          <motion.span
            className="block text-[var(--color-paper)]"
            initial={{ y: '110%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            {line1}
          </motion.span>
        </span>
        <span className="block overflow-hidden">
          <motion.span
            className="block text-gradient"
            initial={{ y: '110%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.7, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {line2}
          </motion.span>
        </span>
      </h1>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="relative mt-7 max-w-lg text-center text-base sm:text-lg text-[var(--color-muted)]"
      >
        Stop reading walls of math. Drag a point, step through an algorithm, watch a network fire —
        every model explained by playing with it.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.65 }}
        className="relative mt-10 flex items-center gap-4"
      >
        <a
          href="#explore"
          className="rounded-full bg-[var(--color-lime)] text-[var(--color-ink)] font-medium text-sm px-6 py-3 hover:brightness-110 transition"
        >
          Start exploring
        </a>
        <a
          href="#explore"
          className="rounded-full border border-[var(--color-line)] text-[var(--color-paper)] text-sm px-6 py-3 hover:bg-[var(--color-overlay-5)] transition"
        >
          See all models
        </a>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1, duration: 0.6 }}
        className="absolute bottom-9 flex flex-col items-center gap-2 text-[var(--color-muted)]"
      >
        <span className="text-[10px] uppercase tracking-widest">Scroll</span>
        <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
          <svg width="14" height="20" viewBox="0 0 14 20" fill="none">
            <rect x="1" y="1" width="12" height="18" rx="6" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="7" cy="6" r="1.6" fill="currentColor" />
          </svg>
        </motion.span>
      </motion.div>
    </section>
  )
}

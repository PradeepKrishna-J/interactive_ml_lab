import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { categoryMeta, modelsByCategory, type Category, type ModelMeta } from '../data/models'

const CATEGORIES: Category[] = ['ml', 'dl', 'rl']

function ModelCard({ model, index }: { model: ModelMeta; index: number }) {
  const accent = categoryMeta[model.category].accent
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.45, delay: (index % 3) * 0.08 }}
    >
      <Link
        to={`/model/${model.slug}`}
        className="group relative flex flex-col justify-between h-full min-h-[168px] rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--color-overlay-20)]"
        style={{ ['--hover-accent' as string]: accent }}
      >
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{ boxShadow: `0 0 0 1px ${accent}33, 0 20px 40px -20px ${accent}55` }}
        />
        <div className="relative flex items-center justify-between">
          <span
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border"
            style={{ color: accent, borderColor: `${accent}44` }}
          >
            {categoryMeta[model.category].label}
          </span>
          <span className="text-[var(--color-muted)] group-hover:text-[var(--color-paper)] group-hover:translate-x-1 transition-all">
            →
          </span>
        </div>
        <div className="relative">
          <h3 className="font-display text-xl font-medium text-[var(--color-paper)] mb-2">{model.name}</h3>
          <p className="text-sm text-[var(--color-muted)] leading-snug">{model.tagline}</p>
        </div>
      </Link>
    </motion.div>
  )
}

export default function WidgetGrid() {
  return (
    <section id="explore" className="relative px-6 py-28 max-w-6xl mx-auto scroll-mt-24">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="mb-16 max-w-xl"
      >
        <h2 className="font-display text-3xl sm:text-4xl font-medium text-[var(--color-paper)] tracking-tight">
          Every model, made visible.
        </h2>
        <p className="mt-3 text-[var(--color-muted)]">
          Fifteen models across three families. Pick one — see how it thinks, one interaction at a time.
        </p>
      </motion.div>

      <div className="flex flex-col gap-16">
        {CATEGORIES.map((cat) => {
          const meta = categoryMeta[cat]
          const items = modelsByCategory(cat)
          return (
            <div key={cat}>
              <div className="flex items-center gap-2.5 mb-6">
                <span className="w-2 h-2 rounded-full" style={{ background: meta.accent }} />
                <h3 className="font-display text-sm uppercase tracking-wider text-[var(--color-paper)]">{meta.long}</h3>
                <span className="text-xs text-[var(--color-muted)]">({items.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((m, i) => (
                  <ModelCard key={m.slug} model={m} index={i} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

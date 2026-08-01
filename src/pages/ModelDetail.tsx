import { useEffect, useState } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { categoryMeta, modelBySlug, modelsByCategory } from '../data/models'
import ModelVisual, { type LiveData } from '../components/viz/ModelVisual'
import ModelChart from '../components/charts/ModelChart'
import Footer from '../components/Footer'
import HelpTip from '../components/HelpTip'

export default function ModelDetail() {
  const { slug = '' } = useParams()
  const model = modelBySlug(slug)
  const [live, setLive] = useState<LiveData>({})

  useEffect(() => {
    window.scrollTo({ top: 0 })
    setLive({})
  }, [slug])

  if (!model) return <Navigate to="/" replace />

  const meta = categoryMeta[model.category]
  const related = modelsByCategory(model.category).filter((m) => m.slug !== model.slug)

  return (
    <>
      <section className="px-6 pt-32 pb-16 max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <Link to="/#explore" className="text-sm text-[var(--color-muted)] hover:text-[var(--color-paper)] transition-colors">
            ← All models
          </Link>

          <div className="flex items-center gap-2.5 mt-6 mb-4">
            <span className="w-2 h-2 rounded-full" style={{ background: meta.accent }} />
            <span className="text-xs uppercase tracking-wider" style={{ color: meta.accent }}>
              {meta.long}
            </span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-medium tracking-tight text-[var(--color-paper)] max-w-3xl">
            {model.name}
          </h1>
          <p className="mt-5 max-w-2xl text-base sm:text-lg text-[var(--color-muted)] leading-relaxed">{model.description}</p>

          <div className="flex flex-wrap gap-3 mt-6">
            {model.bullets.map((b) => (
              <span
                key={b}
                className="inline-flex items-center gap-2 text-xs text-[var(--color-paper)]/80 rounded-full border border-[var(--color-line)] bg-[var(--color-overlay-3)] px-3 py-1.5"
              >
                <span className="w-1 h-1 rounded-full" style={{ background: meta.accent }} />
                {b}
              </span>
            ))}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-14">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.45 }}
            className="rounded-3xl border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-7"
          >
            <div className="flex items-center gap-2 mb-5">
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-[var(--color-line)] text-[var(--color-muted)]">
                Left · Visual
              </span>
              <h2 className="font-display text-sm text-[var(--color-paper)]">Play with it</h2>
              <HelpTip text={model.howTo} />
            </div>
            <ModelVisual visual={model.visual} variant={model.visualVariant} seed={model.slug} onLiveData={setLive} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="rounded-3xl border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-7"
          >
            <div className="flex items-center gap-2 mb-5">
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-[var(--color-line)] text-[var(--color-muted)]">
                Right · Graphical
              </span>
              <h2 className="font-display text-sm text-[var(--color-paper)]">Read the numbers</h2>
            </div>
            <ModelChart variant={model.chartVariant} seed={model.slug} live={live} />
          </motion.div>
        </div>

        <div className="mt-20">
          <h3 className="font-display text-sm uppercase tracking-wider text-[var(--color-muted)] mb-5">
            More in {meta.long}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {related.map((m) => (
              <Link
                key={m.slug}
                to={`/model/${m.slug}`}
                className="group rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5 hover:border-[var(--color-overlay-20)] hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-base text-[var(--color-paper)]">{m.name}</h4>
                  <span className="text-[var(--color-muted)] group-hover:text-[var(--color-paper)] group-hover:translate-x-1 transition-all">→</span>
                </div>
                <p className="text-xs text-[var(--color-muted)] mt-1.5 leading-snug">{m.tagline}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <Footer />
    </>
  )
}

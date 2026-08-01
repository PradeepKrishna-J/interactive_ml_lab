import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="border-t border-[var(--color-line)] px-6 py-10">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-[conic-gradient(from_180deg,var(--color-lime),var(--color-violet),var(--color-data-blue),var(--color-lime))]" />
          <span className="font-display font-medium text-sm text-[var(--color-paper)]">Learnable</span>
        </div>
        <p className="text-xs text-[var(--color-muted)]">Machine learning, deep learning, reinforcement learning — learned by doing.</p>
        <Link to="/#explore" className="text-xs text-[var(--color-muted)] hover:text-[var(--color-paper)] transition-colors">
          Browse all models →
        </Link>
      </div>
    </footer>
  )
}

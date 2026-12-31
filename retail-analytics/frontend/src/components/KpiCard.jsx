export default function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'indigo',
  badge,
}) {
  const accentStyles = {
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400',
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-50">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`shrink-0 rounded-lg p-2.5 ${accentStyles[accent] || accentStyles.indigo}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800/80">
          {subtitle && (
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
          {badge}
        </div>
      )}
    </div>
  )
}

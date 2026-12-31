import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react'

export function LoadingState({ message = 'Loading Hadoop MapReduce analytics...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600 dark:border-slate-700 dark:border-t-indigo-400" />
      <p className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-200">{message}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Parsing MapReduce output records and CSV reports
      </p>
    </div>
  )
}

export function ErrorState({ title = 'Unable to Load Analytics', message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 p-8 text-center dark:border-rose-900/60 dark:bg-rose-950/20"
    >
      <div className="rounded-full bg-rose-100 p-3 text-rose-600 dark:bg-rose-900/40 dark:text-rose-400">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-300">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry Loading
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title = 'No matching records', description }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center dark:border-slate-800 dark:bg-slate-900/40">
      <Inbox className="h-8 w-8 text-slate-400 dark:text-slate-500" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">{title}</p>
      {description && (
        <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">{description}</p>
      )}
    </div>
  )
}

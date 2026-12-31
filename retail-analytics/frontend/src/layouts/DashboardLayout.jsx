import { useState } from 'react'
import {
  Activity,
  BarChart3,
  Cpu,
  Database,
  LayoutDashboard,
  Menu,
  Package,
  RefreshCw,
  Store,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import ThemeToggle from '../components/ThemeToggle'
import StatusBadge from '../components/StatusBadge'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Business Intelligence' },
  { id: 'revenue', label: 'Revenue Analytics', icon: BarChart3, group: 'Business Intelligence' },
  { id: 'stores', label: 'Store Analytics', icon: Store, group: 'Business Intelligence' },
  { id: 'products', label: 'Product Analytics', icon: Package, group: 'Business Intelligence' },
  { id: 'monitoring', label: 'Sales Monitoring', icon: Activity, group: 'Business Intelligence' },
  { id: 'hadoop', label: 'Hadoop & HDFS', icon: Cpu, group: 'Technical Telemetry' },
]

export default function DashboardLayout({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  sourceMode,
  onRefresh,
  refreshing,
  alertCount = 0,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const currentItem = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0]

  const renderNavContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
          <Database className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            Retail Analytics
          </p>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
            Hadoop 3.5.0 MapReduce
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Main navigation">
        {['Business Intelligence', 'Technical Telemetry'].map((group) => (
          <div key={group}>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {group}
            </p>
            <ul className="mt-2 space-y-1">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon
                const isActive = activeTab === item.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id)
                        setMobileMenuOpen(false)
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'monitoring' && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                            alertCount > 0
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {alertCount}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 p-4 dark:border-slate-800">
        <div className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
          <p className="font-medium text-slate-700 dark:text-slate-200">Dataset Scope</p>
          <p className="mt-1 text-slate-500 dark:text-slate-400">Nov 1–30, 2026 • 75,000 Txns</p>
          <p className="text-slate-500 dark:text-slate-400">Stores BR201–BR220 • 10 Products</p>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:block">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white shadow-xl dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {currentItem.label}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Retail Big Data Analytics Using Hadoop and MapReduce
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {sourceMode === 'api' ? (
                <StatusBadge variant="success">
                  <Wifi className="h-3 w-3" aria-hidden="true" />
                  <span>FastAPI Connected</span>
                </StatusBadge>
              ) : (
                <StatusBadge variant="warning">
                  <WifiOff className="h-3 w-3" aria-hidden="true" />
                  <span>Local Export Mode</span>
                </StatusBadge>
              )}

              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>

              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </div>
          </div>
        </header>

        {sourceMode === 'offline' && (
          <div className="border-b border-amber-200 bg-amber-50/80 px-4 py-2 text-xs text-amber-800 sm:px-6 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
              <span>
                Backend API is currently unavailable. Displaying analytics parsed directly from
                exported Hadoop MapReduce output (<code className="font-mono">/data/part-00000</code>
                ) and CSV reports.
              </span>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  )
}

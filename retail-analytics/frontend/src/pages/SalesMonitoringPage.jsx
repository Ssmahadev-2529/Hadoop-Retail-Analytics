import { useMemo, useState } from 'react'
import { Activity, AlertTriangle, CheckCircle2, TrendingDown, TrendingUp } from 'lucide-react'
import KpiCard from '../components/KpiCard'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import DailyRevenueChart from '../charts/DailyRevenueChart'
import SalesChangeChart from '../charts/SalesChangeChart'
import { formatINR, formatPercent } from '../services/formatters'

export default function SalesMonitoringPage({ dailyRevenue, salesAlerts }) {
  const [statusFilter, setStatusFilter] = useState('ALL')

  const { indicators, alerts, daily_changes, evaluation_history, threshold_percent } = salesAlerts

  const filteredDays = useMemo(() => {
    return daily_changes.filter((d) => {
      if (statusFilter === 'DECLINE') return d.change_percent !== null && d.change_percent < 0
      if (statusFilter === 'GAIN') return d.change_percent !== null && d.change_percent > 0
      if (statusFilter === 'ALERTS') return d.is_alert
      return true
    })
  }, [daily_changes, statusFilter])

  return (
    <div className="space-y-6">
      {/* Performance Indicators */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Sales-Drop Alerts (≥10%)"
          value={String(salesAlerts.alert_count)}
          subtitle={
            salesAlerts.alert_count === 0
              ? 'No drops of 10% or more'
              : `${salesAlerts.alert_count} threshold breach(es)`
          }
          icon={salesAlerts.alert_count === 0 ? CheckCircle2 : AlertTriangle}
          accent={salesAlerts.alert_count === 0 ? 'emerald' : 'amber'}
        />
        <KpiCard
          title="Max Single-Day Drop"
          value={
            indicators.max_drop
              ? formatPercent(indicators.max_drop.change_percent, { signed: true })
              : '—'
          }
          subtitle={
            indicators.max_drop
              ? `${indicators.max_drop.date} (${formatINR(indicators.max_drop.revenue)})`
              : ''
          }
          icon={TrendingDown}
          accent="amber"
        />
        <KpiCard
          title="Max Single-Day Gain"
          value={
            indicators.max_gain
              ? formatPercent(indicators.max_gain.change_percent, { signed: true })
              : '—'
          }
          subtitle={
            indicators.max_gain
              ? `${indicators.max_gain.date} (${formatINR(indicators.max_gain.revenue)})`
              : ''
          }
          icon={TrendingUp}
          accent="emerald"
        />
        <KpiCard
          title="Daily Volatility (Std Dev)"
          value={formatPercent(indicators.volatility_std_percent)}
          subtitle={`${indicators.positive_days} up days • ${indicators.negative_days} down days`}
          icon={Activity}
          accent="sky"
        />
      </div>

      {/* Actual Alert Status Panel */}
      <SectionCard
        title="Active Sales-Drop Alerts"
        subtitle={`Evaluated from reports/sales_alerts.csv using rule: Day-over-day change ≤ ${threshold_percent}%`}
        action={
          <StatusBadge variant={alerts.length === 0 ? 'success' : 'danger'}>
            {alerts.length === 0 ? 'ALL CLEAR (0 ALERTS)' : `${alerts.length} ACTIVE ALERT(S)`}
          </StatusBadge>
        }
      >
        {alerts.length === 0 ? (
          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                No daily sales drop of 10% or more detected
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300/90">
                Verified directly against <code className="font-mono">reports/sales_alerts.csv</code>{' '}
                and <code className="font-mono">reports/daily_sales.csv</code>. The largest observed
                decline in November 2026 was{' '}
                <span className="font-semibold tabular-nums">
                  {formatPercent(indicators.max_drop?.change_percent)}
                </span>{' '}
                on {indicators.max_drop?.date}, which remained within the -10.0% threshold.
              </p>
            </div>
          </div>
        ) : (
          <ul className="space-y-2">
            {alerts.map((alert) => (
              <li
                key={alert.date}
                className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm dark:border-rose-900/60 dark:bg-rose-950/30"
              >
                <span className="font-medium text-rose-900 dark:text-rose-200">
                  {alert.message}
                </span>
                <span className="font-mono text-xs font-semibold text-rose-700 tabular-nums dark:text-rose-300">
                  {formatINR(alert.revenue)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Daily Sales Trend"
          subtitle="30-day revenue curve with monthly daily average"
        >
          <DailyRevenueChart
            data={dailyRevenue.daily}
            average={dailyRevenue.daily_average}
            height={300}
          />
        </SectionCard>

        <SectionCard
          title="Day-over-Day Percentage Change"
          subtitle="Dashed red line marks the -10% alert threshold"
        >
          <SalesChangeChart
            data={daily_changes}
            threshold={threshold_percent}
            height={300}
          />
        </SectionCard>
      </div>

      {/* Alert History */}
      <SectionCard
        title="Alert Evaluation History"
        subtitle="Audit log of automated threshold checks on actual MapReduce output"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="pb-2.5 font-medium">Check ID</th>
                <th className="pb-2.5 font-medium">Period Evaluated</th>
                <th className="pb-2.5 font-medium">Rule</th>
                <th className="pb-2.5 font-medium">Source</th>
                <th className="pb-2.5 text-right font-medium">Triggered</th>
                <th className="pb-2.5 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {evaluation_history.map((item) => (
                <tr key={item.check_id}>
                  <td className="py-2.5 font-mono text-xs font-semibold">{item.check_id}</td>
                  <td className="py-2.5 text-xs">{item.period_evaluated}</td>
                  <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">
                    {item.threshold_rule}
                  </td>
                  <td className="py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {item.source_file}
                  </td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">
                    {item.alerts_triggered}
                  </td>
                  <td className="py-2.5 text-xs">
                    <StatusBadge variant={item.alerts_triggered === 0 ? 'success' : 'danger'}>
                      {item.result}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Daily Change Table */}
      <SectionCard
        title="Daily Change Log"
        subtitle={`Showing ${filteredDays.length} of ${daily_changes.length} days`}
        action={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter daily changes"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Days (30)</option>
            <option value="GAIN">Positive Days Only</option>
            <option value="DECLINE">Decline Days Only</option>
            <option value="ALERTS">Threshold Breaches (≤ -10%)</option>
          </select>
        }
      >
        {filteredDays.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No days match this filter (0 threshold breaches in the dataset).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-medium">Date</th>
                  <th className="pb-2.5 text-right font-medium">Daily Revenue</th>
                  <th className="pb-2.5 text-right font-medium">Day-over-Day %</th>
                  <th className="pb-2.5 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredDays.map((row) => (
                  <tr key={row.date} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2 font-mono text-xs font-medium">{row.date}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">
                      {formatINR(row.revenue)}
                    </td>
                    <td
                      className={`py-2 text-right font-medium tabular-nums ${
                        row.change_percent === null
                          ? 'text-slate-400'
                          : row.change_percent >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {row.change_percent === null
                        ? 'Baseline'
                        : formatPercent(row.change_percent, { signed: true })}
                    </td>
                    <td className="py-2 text-right">
                      {row.change_percent === null ? (
                        <StatusBadge variant="neutral">Day 1</StatusBadge>
                      ) : row.is_alert ? (
                        <StatusBadge variant="danger">Alert</StatusBadge>
                      ) : (
                        <StatusBadge variant="success">Normal</StatusBadge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  )
}

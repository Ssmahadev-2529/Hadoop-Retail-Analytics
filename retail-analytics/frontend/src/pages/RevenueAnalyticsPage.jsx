import { useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import DailyRevenueChart from '../charts/DailyRevenueChart'
import CategoryBarChart from '../charts/CategoryBarChart'
import CategoryPieChart from '../charts/CategoryPieChart'
import HourlyRevenueChart from '../charts/HourlyRevenueChart'
import { formatINR, formatNumber, formatPercent } from '../services/formatters'

export default function RevenueAnalyticsPage({
  dailyRevenue,
  categoryRevenue,
  hourlyRevenue,
}) {
  const [selectedWeek, setSelectedWeek] = useState('ALL')

  const filteredDaily = useMemo(() => {
    if (selectedWeek === 'ALL') return dailyRevenue.daily
    const wk = dailyRevenue.weekly_summary.find((w) => w.week === selectedWeek)
    if (!wk) return dailyRevenue.daily
    return dailyRevenue.daily.filter(
      (d) => d.date >= wk.start_date && d.date <= wk.end_date
    )
  }, [dailyRevenue, selectedWeek])

  return (
    <div className="space-y-6">
      {/* Daily Revenue Line Chart */}
      <SectionCard
        title="Daily Revenue Performance"
        subtitle="Daily sales totals across November 1–30, 2026"
        action={
          <div className="flex items-center gap-2">
            <label htmlFor="week-filter" className="text-xs text-slate-500 dark:text-slate-400">
              Period:
            </label>
            <select
              id="week-filter"
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">Full Month (30 Days)</option>
              {dailyRevenue.weekly_summary.map((wk) => (
                <option key={wk.week} value={wk.week}>
                  {wk.week} ({wk.start_date.slice(5)} to {wk.end_date.slice(5)})
                </option>
              ))}
            </select>
          </div>
        }
      >
        <DailyRevenueChart
          data={filteredDaily}
          average={dailyRevenue.daily_average}
          height={330}
        />
      </SectionCard>

      {/* Monthly & Weekly Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Monthly Revenue Summary"
          subtitle="Aggregated directly from Hadoop DAY records"
        >
          <div className="space-y-4">
            {dailyRevenue.monthly_summary.map((m) => (
              <div
                key={m.month}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {m.label}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {m.days_count} active trading days
                    </p>
                  </div>
                  <p className="text-xl font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                    {formatINR(m.revenue)}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 text-xs sm:grid-cols-3 dark:border-slate-700">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Daily Average</p>
                    <p className="mt-0.5 font-semibold tabular-nums">
                      {formatINR(m.daily_average)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Peak Day ({m.peak_day.date})</p>
                    <p className="mt-0.5 font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                      {formatINR(m.peak_day.revenue)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">
                      Lowest Day ({m.lowest_day.date})
                    </p>
                    <p className="mt-0.5 font-semibold text-amber-600 tabular-nums dark:text-amber-400">
                      {formatINR(m.lowest_day.revenue)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Weekly Revenue Breakdown"
          subtitle="Calendar week rollups within November 2026"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-medium">Week</th>
                  <th className="pb-2.5 font-medium">Date Range</th>
                  <th className="pb-2.5 text-right font-medium">Days</th>
                  <th className="pb-2.5 text-right font-medium">Revenue</th>
                  <th className="pb-2.5 text-right font-medium">Daily Avg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {dailyRevenue.weekly_summary.map((wk) => (
                  <tr key={wk.week} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 font-medium">{wk.week}</td>
                    <td className="py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {wk.start_date} → {wk.end_date}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{wk.days}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">
                      {formatINR(wk.revenue)}
                    </td>
                    <td className="py-2.5 text-right text-slate-500 tabular-nums dark:text-slate-400">
                      {formatINR(wk.daily_average)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>

      {/* Category Revenue Bar & Pie */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Category-wise Revenue"
          subtitle="Total revenue generated per retail category"
        >
          <CategoryBarChart data={categoryRevenue.categories} height={300} />
        </SectionCard>

        <SectionCard
          title="Revenue Distribution"
          subtitle="Percentage share across categories"
        >
          <CategoryPieChart data={categoryRevenue.categories} height={300} />
        </SectionCard>
      </div>

      {/* Category Summary Table */}
      <SectionCard title="Category Performance Breakdown" subtitle="Verified against MapReduce CATEGORY & PRODUCT_REVENUE totals">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="pb-2.5 font-medium">Category</th>
                <th className="pb-2.5 font-medium">Products</th>
                <th className="pb-2.5 text-right font-medium">Units Sold</th>
                <th className="pb-2.5 text-right font-medium">Revenue</th>
                <th className="pb-2.5 text-right font-medium">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {categoryRevenue.categories.map((cat) => (
                <tr key={cat.category} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 font-semibold">{cat.category}</td>
                  <td className="py-2.5 text-xs text-slate-500 dark:text-slate-400">
                    {cat.products?.join(', ') || `${cat.product_count} products`}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">
                    {formatNumber(cat.units_sold)}
                  </td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">
                    {formatINR(cat.revenue)}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">
                    <StatusBadge variant="info">{formatPercent(cat.share_percent)}</StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Hourly Revenue Analysis */}
      <SectionCard
        title="Hourly Revenue Analysis (00:00 – 23:00)"
        subtitle={`Peak sales hour: ${hourlyRevenue.peak_hour?.label} (${formatINR(hourlyRevenue.peak_hour?.revenue)})`}
        action={
          <StatusBadge variant="warning">
            Peak: {hourlyRevenue.peak_hour?.label}
          </StatusBadge>
        }
      >
        <HourlyRevenueChart data={hourlyRevenue.hourly} height={320} />
      </SectionCard>
    </div>
  )
}

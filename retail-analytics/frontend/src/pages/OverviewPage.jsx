import {
  Award,
  Clock,
  IndianRupee,
  Package,
  Receipt,
  Store,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import KpiCard from '../components/KpiCard'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import DailyRevenueChart from '../charts/DailyRevenueChart'
import CategoryPieChart from '../charts/CategoryPieChart'
import { formatINR, formatNumber, formatPercent } from '../services/formatters'

export default function OverviewPage({
  overview,
  dailyRevenue,
  categoryRevenue,
  topStores,
  topProducts,
  hadoopStatus,
  hdfsStatus,
  onNavigate,
}) {
  return (
    <div className="space-y-6">
      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          title="Total Revenue"
          value={formatINR(overview.total_revenue)}
          subtitle={overview.dataset?.period}
          icon={IndianRupee}
          accent="indigo"
        />
        <KpiCard
          title="Total Transactions"
          value={formatNumber(overview.total_transactions)}
          subtitle={`${formatNumber(overview.total_units_sold)} total units sold`}
          icon={Receipt}
          accent="emerald"
        />
        <KpiCard
          title="Total Stores"
          value={formatNumber(overview.total_stores)}
          subtitle={overview.dataset?.store_range}
          icon={Store}
          accent="sky"
        />
        <KpiCard
          title="Total Products"
          value={formatNumber(overview.total_products)}
          subtitle={`${overview.total_categories} categories`}
          icon={Package}
          accent="amber"
        />
        <KpiCard
          title="Avg Transaction Value"
          value={formatINR(overview.average_transaction_value, { decimals: true })}
          subtitle={`Customers ${overview.dataset?.customer_range}`}
          icon={TrendingUp}
          accent="violet"
        />
      </div>

      {/* Executive Highlights */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Highest Revenue Store</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {overview.highest_revenue_store?.store_id} —{' '}
            {formatINR(overview.highest_revenue_store?.revenue)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Lowest Revenue Store</span>
            <TrendingDown className="h-4 w-4 text-amber-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {overview.lowest_revenue_store?.store_id} —{' '}
            {formatINR(overview.lowest_revenue_store?.revenue)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Best-Selling Product (Units)</span>
            <Award className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {overview.best_selling_product?.product} —{' '}
            {formatNumber(overview.best_selling_product?.units_sold)} units
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Peak Sales Hour</span>
            <Clock className="h-4 w-4 text-sky-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {overview.peak_sales_hour?.hour} — {formatINR(overview.peak_sales_hour?.revenue)}
          </p>
        </div>
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Daily Revenue Trend (November 2026)"
          subtitle="30-day revenue trajectory computed by Hadoop MapReduce"
          action={
            <button
              type="button"
              onClick={() => onNavigate('revenue')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Deep Dive →
            </button>
          }
        >
          <DailyRevenueChart
            data={dailyRevenue.daily}
            average={dailyRevenue.daily_average}
            height={300}
          />
        </SectionCard>

        <SectionCard
          title="Category Revenue Mix"
          subtitle="Distribution across 5 retail categories"
          action={
            <button
              type="button"
              onClick={() => onNavigate('revenue')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Details →
            </button>
          }
        >
          <CategoryPieChart data={categoryRevenue.categories} height={300} />
        </SectionCard>
      </div>

      {/* Bottom Snapshot Tables + Pipeline Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SectionCard
          title="Top 5 Stores"
          subtitle="Ranked by total November revenue"
          action={
            <button
              type="button"
              onClick={() => onNavigate('stores')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              All 20 Stores →
            </button>
          }
        >
          <div className="space-y-3">
            {topStores.stores.slice(0, 5).map((store) => (
              <div
                key={store.store_id}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-800"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 tabular-nums dark:bg-indigo-950 dark:text-indigo-300">
                    {store.rank}
                  </span>
                  <span className="font-mono text-sm font-semibold">{store.store_id}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">{formatINR(store.revenue)}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatPercent(store.share_percent)} share
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Top 5 Products (Units)"
          subtitle="Best-selling items by volume"
          action={
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              All 10 Products →
            </button>
          }
        >
          <div className="space-y-3">
            {topProducts.products.slice(0, 5).map((item) => (
              <div
                key={item.product}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-800"
              >
                <div>
                  <p className="text-sm font-semibold">{item.product}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.category}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {formatNumber(item.units_sold)} units
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatINR(item.revenue)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Pipeline & Storage Health"
          subtitle="Hadoop Streaming & HDFS status"
          action={
            <button
              type="button"
              onClick={() => onNavigate('hadoop')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Telemetry →
            </button>
          }
        >
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">MapReduce Status</span>
              <StatusBadge variant="success">{hadoopStatus.execution_status}</StatusBadge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Execution Mode</span>
              <StatusBadge variant="info">{hadoopStatus.execution_mode}</StatusBadge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">HDFS Status</span>
              <StatusBadge variant="success">{hdfsStatus.hdfs_status}</StatusBadge>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Map / Reduce Records</span>
              <span className="font-mono text-xs font-semibold tabular-nums">
                {formatNumber(hadoopStatus.map_input_records)} →{' '}
                {formatNumber(hadoopStatus.reduce_output_records)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">HDFS Blocks / Rep</span>
              <span className="font-mono text-xs font-semibold tabular-nums">
                {hdfsStatus.total_blocks} × {hdfsStatus.block_size_label} (RF{' '}
                {hdfsStatus.replication_factor})
              </span>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  )
}

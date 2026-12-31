import { useMemo, useState } from 'react'
import { ArrowUpDown, Search } from 'lucide-react'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { EmptyState } from '../components/DataState'
import StoreComparisonChart from '../charts/StoreComparisonChart'
import { formatINR, formatPercent } from '../services/formatters'

export default function StoreAnalyticsPage({ topStores, bottomStores }) {
  const [search, setSearch] = useState('')
  const [tierFilter, setTierFilter] = useState('ALL')
  const [sortField, setSortField] = useState('rank')
  const [sortDir, setSortDir] = useState('asc')

  const allStores = topStores.all_stores || []
  const averageRevenue = useMemo(() => {
    if (!allStores.length) return 0
    return allStores.reduce((acc, s) => acc + s.revenue, 0) / allStores.length
  }, [allStores])

  const filteredStores = useMemo(() => {
    const query = search.trim().toLowerCase()
    return allStores
      .filter((s) => {
        if (tierFilter === 'TOP10' && !s.is_top_10) return false
        if (tierFilter === 'BOTTOM10' && !s.is_bottom_10) return false
        if (query && !s.store_id.toLowerCase().includes(query)) return false
        return true
      })
      .sort((a, b) => {
        const mult = sortDir === 'asc' ? 1 : -1
        if (sortField === 'store_id') return a.store_id.localeCompare(b.store_id) * mult
        return (a[sortField] - b[sortField]) * mult
      })
  }, [allStores, search, tierFilter, sortField, sortDir])

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir(field === 'revenue' ? 'desc' : 'asc')
    }
  }

  return (
    <div className="space-y-6">
      {/* Top 10 & Bottom 10 Side-by-Side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Top 10 Stores by Revenue"
          subtitle="Sourced from reports/top_stores.csv & STORE records"
          action={<StatusBadge variant="success">Leader: {topStores.stores[0]?.store_id}</StatusBadge>}
        >
          <StoreComparisonChart
            data={topStores.stores}
            average={averageRevenue}
            barColor="#10b981"
            height={290}
          />
        </SectionCard>

        <SectionCard
          title="Bottom 10 Stores by Revenue"
          subtitle="Sourced from reports/bottom_stores.csv & STORE records"
          action={
            <StatusBadge variant="warning">Lowest: {bottomStores.stores[0]?.store_id}</StatusBadge>
          }
        >
          <StoreComparisonChart
            data={bottomStores.stores}
            average={averageRevenue}
            barColor="#f59e0b"
            height={290}
          />
        </SectionCard>
      </div>

      {/* All 20 Stores Comparison */}
      <SectionCard
        title="All 20 Stores Revenue Comparison (BR201–BR220)"
        subtitle="Green indicates Top 10 tier; amber indicates Bottom 10 tier; dashed line marks store average"
      >
        <StoreComparisonChart
          data={allStores}
          average={averageRevenue}
          highlightTopBottom
          height={320}
        />
      </SectionCard>

      {/* Searchable & Filterable Store Ranking Table */}
      <SectionCard
        title="Store Ranking Table"
        subtitle={`Showing ${filteredStores.length} of ${allStores.length} retail branches`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search store ID (e.g. BR214)"
                aria-label="Search store ID"
                className="w-48 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              aria-label="Filter stores by performance tier"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Stores (20)</option>
              <option value="TOP10">Top 10 Stores</option>
              <option value="BOTTOM10">Bottom 10 Stores</option>
            </select>
          </div>
        }
      >
        {filteredStores.length === 0 ? (
          <EmptyState
            title="No stores match your filter"
            description="Try clearing the search query or switching to All Stores."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('rank')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      Rank <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="pb-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('store_id')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      Store ID <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="pb-2.5 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('revenue')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      Revenue <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="pb-2.5 text-right font-medium">Share</th>
                  <th className="pb-2.5 text-right font-medium">vs Average</th>
                  <th className="pb-2.5 text-right font-medium">Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredStores.map((store) => (
                  <tr
                    key={store.store_id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="py-2.5 font-semibold tabular-nums">#{store.rank}</td>
                    <td className="py-2.5 font-mono font-semibold">{store.store_id}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">
                      {formatINR(store.revenue)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {formatPercent(store.share_percent)}
                    </td>
                    <td
                      className={`py-2.5 text-right font-medium tabular-nums ${
                        store.vs_average_percent >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatPercent(store.vs_average_percent, { signed: true })}
                    </td>
                    <td className="py-2.5 text-right">
                      <StatusBadge variant={store.is_top_10 ? 'success' : 'warning'}>
                        {store.is_top_10 ? 'Top 10' : 'Bottom 10'}
                      </StatusBadge>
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

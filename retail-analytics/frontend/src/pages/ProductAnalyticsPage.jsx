import { useMemo, useState } from 'react'
import { Award, IndianRupee, Package, Search } from 'lucide-react'
import KpiCard from '../components/KpiCard'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { EmptyState } from '../components/DataState'
import {
  CategoryProductDistributionChart,
  ProductRevenueBarChart,
  ProductUnitsBarChart,
} from '../charts/ProductCharts'
import { formatINR, formatNumber, formatPercent } from '../services/formatters'

export default function ProductAnalyticsPage({ topProducts }) {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('units_sold')

  const products = topProducts.products || []
  const bestByUnits = products[0]
  const bestByRevenue = useMemo(
    () => [...products].sort((a, b) => b.revenue - a.revenue)[0],
    [products]
  )

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  )

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products
      .filter((p) => {
        if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false
        if (q && !p.product.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
          return false
        }
        return true
      })
      .sort((a, b) => b[sortBy] - a[sortBy])
  }, [products, search, categoryFilter, sortBy])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          title="Best-Selling Product (Units)"
          value={bestByUnits?.product || '—'}
          subtitle={`${formatNumber(bestByUnits?.units_sold)} units (${formatPercent(bestByUnits?.units_share_percent)} share)`}
          icon={Award}
          accent="sky"
        />
        <KpiCard
          title="Top Revenue Product"
          value={bestByRevenue?.product || '—'}
          subtitle={`${formatINR(bestByRevenue?.revenue)} (${formatPercent(bestByRevenue?.revenue_share_percent)} share)`}
          icon={IndianRupee}
          accent="indigo"
        />
        <KpiCard
          title="Total Units Sold"
          value={formatNumber(topProducts.total_units_sold)}
          subtitle={`Across ${topProducts.count} products in ${categories.length - 1} categories`}
          icon={Package}
          accent="emerald"
        />
      </div>

      {/* Units Sold & Revenue Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Product-wise Units Sold"
          subtitle="Ranked by total quantity sold (reports/top_products.csv)"
        >
          <ProductUnitsBarChart data={products} height={330} />
        </SectionCard>

        <SectionCard
          title="Product Revenue Comparison"
          subtitle="Ranked by revenue (PRODUCT_REVENUE records)"
        >
          <ProductRevenueBarChart data={products} height={330} />
        </SectionCard>
      </div>

      {/* Category-wise Product Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Category-wise Product Units Distribution"
          subtitle="Total units sold per category"
        >
          <CategoryProductDistributionChart
            data={topProducts.category_distribution}
            height={280}
          />
        </SectionCard>

        <SectionCard
          title="Category Portfolio Summary"
          subtitle="Product count, volume, and revenue share by category"
        >
          <div className="space-y-3">
            {topProducts.category_distribution.map((cat) => (
              <div
                key={cat.category}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3.5 py-2.5 dark:border-slate-800"
              >
                <div>
                  <p className="text-sm font-semibold">{cat.category}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {cat.products?.join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">{formatINR(cat.revenue)}</p>
                  <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatNumber(cat.units_sold)} units • {formatPercent(cat.revenue_share_percent)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Product Ranking Table */}
      <SectionCard
        title="Product Ranking Table"
        subtitle={`Showing ${filteredProducts.length} of ${products.length} products`}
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
                placeholder="Search product..."
                aria-label="Search product"
                className="w-44 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products by"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="units_sold">Sort: Units Sold</option>
              <option value="revenue">Sort: Revenue</option>
              <option value="avg_unit_price">Sort: Avg Unit Price</option>
            </select>
          </div>
        }
      >
        {filteredProducts.length === 0 ? (
          <EmptyState
            title="No products match your filter"
            description="Adjust the category filter or search text."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-medium">Units Rank</th>
                  <th className="pb-2.5 font-medium">Rev Rank</th>
                  <th className="pb-2.5 font-medium">Product</th>
                  <th className="pb-2.5 font-medium">Category</th>
                  <th className="pb-2.5 text-right font-medium">Units Sold</th>
                  <th className="pb-2.5 text-right font-medium">Revenue</th>
                  <th className="pb-2.5 text-right font-medium">Avg Unit Price</th>
                  <th className="pb-2.5 text-right font-medium">Rev Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredProducts.map((p) => (
                  <tr key={p.product} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 font-semibold tabular-nums">#{p.rank_by_units}</td>
                    <td className="py-2.5 text-slate-500 tabular-nums dark:text-slate-400">
                      #{p.rank_by_revenue}
                    </td>
                    <td className="py-2.5 font-semibold">{p.product}</td>
                    <td className="py-2.5">
                      <StatusBadge variant="neutral">{p.category}</StatusBadge>
                    </td>
                    <td className="py-2.5 text-right font-medium tabular-nums">
                      {formatNumber(p.units_sold)}
                    </td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">
                      {formatINR(p.revenue)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 tabular-nums dark:text-slate-300">
                      {formatINR(p.avg_unit_price, { decimals: true })}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {formatPercent(p.revenue_share_percent)}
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

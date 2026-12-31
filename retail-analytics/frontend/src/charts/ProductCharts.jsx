import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactINR, formatINR, formatNumber, formatPercent } from '../services/formatters'

const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899']

function ProductTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-slate-100">
        {row.product} ({row.category})
      </p>
      <p className="mt-1 tabular-nums text-slate-600 dark:text-slate-300">
        Units Sold: <span className="font-semibold">{formatNumber(row.units_sold)}</span>
      </p>
      <p className="tabular-nums text-slate-600 dark:text-slate-300">
        Revenue: <span className="font-semibold">{formatINR(row.revenue)}</span>
      </p>
    </div>
  )
}

export function ProductUnitsBarChart({ data, height = 320 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 24, left: 20, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis
            type="number"
            tickFormatter={formatNumber}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            domain={['auto', 'auto']}
          />
          <YAxis
            type="category"
            dataKey="product"
            width={118}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
          />
          <Tooltip content={<ProductTooltip />} />
          <Bar dataKey="units_sold" fill="#0ea5e9" radius={[0, 4, 4, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ProductRevenueBarChart({ data, height = 320 }) {
  const sorted = [...data].sort((a, b) => b.revenue - a.revenue)
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart
          data={sorted}
          layout="vertical"
          margin={{ top: 8, right: 24, left: 20, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis
            type="number"
            tickFormatter={formatCompactINR}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
          />
          <YAxis
            type="category"
            dataKey="product"
            width={118}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
          />
          <Tooltip content={<ProductTooltip />} />
          <Bar dataKey="revenue" fill="#6366f1" radius={[0, 4, 4, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function CatDistTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{row.category}</p>
      <p className="mt-1 tabular-nums text-slate-600 dark:text-slate-300">
        Products: {row.product_count} | Units: {formatNumber(row.units_sold)}
      </p>
      <p className="tabular-nums text-slate-500 dark:text-slate-400">
        Revenue Share: {formatPercent(row.revenue_share_percent)}
      </p>
    </div>
  )
}

export function CategoryProductDistributionChart({ data, height = 280 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} />
          <YAxis
            tickFormatter={formatNumber}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            width={62}
          />
          <Tooltip content={<CatDistTooltip />} />
          <Bar dataKey="units_sold" radius={[6, 6, 0, 0]} isAnimationActive={false}>
            {data.map((entry, idx) => (
              <Cell key={entry.category} fill={COLORS[idx % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactINR, formatINR, formatPercent } from '../services/formatters'

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-slate-100">
        {row.store_id} (Rank #{row.rank})
      </p>
      <p className="mt-1 tabular-nums text-slate-600 dark:text-slate-300">
        Revenue: <span className="font-semibold">{formatINR(row.revenue)}</span>
      </p>
      <p className="tabular-nums text-slate-500 dark:text-slate-400">
        vs Average: {formatPercent(row.vs_average_percent, { signed: true })}
      </p>
    </div>
  )
}

export default function StoreComparisonChart({
  data,
  average,
  barColor = '#6366f1',
  highlightTopBottom = false,
  height = 320,
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis dataKey="store_id" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} />
          <YAxis
            tickFormatter={formatCompactINR}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            width={68}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<CustomTooltip />} />
          {average ? (
            <ReferenceLine y={average} stroke="#64748b" strokeDasharray="4 4" />
          ) : null}
          <Bar dataKey="revenue" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((entry) => {
              let fill = barColor
              if (highlightTopBottom) {
                fill = entry.is_top_10 ? '#10b981' : '#f59e0b'
              }
              return <Cell key={entry.store_id} fill={fill} />
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactINR, formatINR, formatPercent } from '../services/formatters'

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{label}</p>
      <p className="mt-1 text-slate-600 tabular-nums dark:text-slate-300">
        Revenue: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{formatINR(row.revenue)}</span>
      </p>
      {row.change_percent !== null && row.change_percent !== undefined && (
        <p className="mt-0.5 tabular-nums text-slate-500 dark:text-slate-400">
          DoD Change:{' '}
          <span
            className={
              row.change_percent >= 0
                ? 'font-medium text-emerald-600 dark:text-emerald-400'
                : 'font-medium text-rose-600 dark:text-rose-400'
            }
          >
            {formatPercent(row.change_percent, { signed: true })}
          </span>
        </p>
      )}
    </div>
  )
}

export default function DailyRevenueChart({ data, average, height = 320 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => v.slice(5)}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
          />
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
            <ReferenceLine
              y={average}
              stroke="#64748b"
              strokeDasharray="4 4"
              label={{
                value: `Avg ${formatCompactINR(average)}`,
                position: 'insideTopRight',
                fill: '#64748b',
                fontSize: 11,
              }}
            />
          ) : null}
          <Line
            type="monotone"
            dataKey="revenue"
            stroke="#6366f1"
            strokeWidth={2.25}
            dot={{ r: 3, fill: '#6366f1', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#4f46e5' }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

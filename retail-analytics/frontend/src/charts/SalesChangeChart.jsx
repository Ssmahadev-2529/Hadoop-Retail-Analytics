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
import { formatINR, formatPercent } from '../services/formatters'

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{row.date}</p>
      <p className="mt-1 tabular-nums text-slate-600 dark:text-slate-300">
        Revenue: <span className="font-semibold">{formatINR(row.revenue)}</span>
      </p>
      <p className="tabular-nums text-slate-500 dark:text-slate-400">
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
    </div>
  )
}

export default function SalesChangeChart({ data, threshold = -10, height = 300 }) {
  const filtered = data.filter((d) => d.change_percent !== null && d.change_percent !== undefined)

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={filtered} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => v.slice(5)}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => `${v}%`}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            width={48}
            domain={[-12, 12]}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="#64748b" />
          <ReferenceLine
            y={threshold}
            stroke="#e11d48"
            strokeDasharray="4 4"
            label={{
              value: `Alert Threshold (${threshold}%)`,
              position: 'insideBottomRight',
              fill: '#e11d48',
              fontSize: 11,
            }}
          />
          <Bar dataKey="change_percent" radius={[3, 3, 0, 0]} isAnimationActive={false}>
            {filtered.map((entry) => (
              <Cell
                key={entry.date}
                fill={
                  entry.change_percent <= threshold
                    ? '#e11d48'
                    : entry.change_percent >= 0
                      ? '#10b981'
                      : '#f59e0b'
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

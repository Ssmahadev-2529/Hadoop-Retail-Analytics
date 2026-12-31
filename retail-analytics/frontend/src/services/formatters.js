const intFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
})

const decimalFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatINR(value, { decimals = false } = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  const num = Number(value)
  return `₹${decimals ? decimalFormatter.format(num) : intFormatter.format(Math.round(num))}`
}

export function formatCompactINR(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  const num = Number(value)
  const abs = Math.abs(num)
  if (abs >= 1_000_000_000) {
    return `₹${(num / 1_000_000_000).toFixed(2)}B`
  }
  if (abs >= 1_000_000) {
    return `₹${(num / 1_000_000).toFixed(1)}M`
  }
  if (abs >= 1_000) {
    return `₹${(num / 1_000).toFixed(1)}K`
  }
  return `₹${intFormatter.format(num)}`
}

export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  return intFormatter.format(Number(value))
}

export function formatPercent(value, { signed = false, decimals = 2 } = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  const num = Number(value)
  const sign = signed && num > 0 ? '+' : ''
  return `${sign}${num.toFixed(decimals)}%`
}

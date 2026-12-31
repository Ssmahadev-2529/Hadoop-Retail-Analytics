import axios from 'axios'

function parsePartFile(text) {
  const records = []
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) continue
    const tabIdx = line.lastIndexOf('\t')
    if (tabIdx === -1) continue
    const key = line.slice(0, tabIdx)
    const valStr = line.slice(tabIdx + 1)
    const pipeIdx = key.indexOf('|')
    if (pipeIdx === -1) continue
    const metric = key.slice(0, pipeIdx).trim()
    const name = key.slice(pipeIdx + 1).trim()
    const value = Number(valStr)
    if (!Number.isFinite(value)) continue
    records.push({ metric, name, value })
  }
  return records
}

function parseSimpleCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length === 0) return []
  const headers = lines[0].split(',').map((h) => h.trim())
  return lines.slice(1).map((line) => {
    const cols = line.split(',')
    const row = {}
    headers.forEach((h, i) => {
      const raw = (cols[i] ?? '').trim()
      if (h === 'Value' || h === 'Change_Percent') {
        row[h] = raw === '' ? null : Number(raw)
      } else {
        row[h] = raw
      }
    })
    return row
  })
}

export async function loadAnalyticsFromLocalFiles() {
  const [
    partRes,
    dailyCsvRes,
    topStoresRes,
    bottomStoresRes,
    topProductsRes,
    alertsCsvRes,
    catMapRes,
  ] = await Promise.all([
    axios.get('/data/part-00000', { responseType: 'text' }),
    axios.get('/data/daily_sales.csv', { responseType: 'text' }).catch(() => ({ data: '' })),
    axios.get('/data/top_stores.csv', { responseType: 'text' }).catch(() => ({ data: '' })),
    axios.get('/data/bottom_stores.csv', { responseType: 'text' }).catch(() => ({ data: '' })),
    axios.get('/data/top_products.csv', { responseType: 'text' }).catch(() => ({ data: '' })),
    axios.get('/data/sales_alerts.csv', { responseType: 'text' }).catch(() => ({ data: '' })),
    axios.get('/data/product_categories.json').catch(() => ({ data: {} })),
  ])

  const records = parsePartFile(partRes.data)
  if (records.length === 0) {
    throw new Error('Exported Hadoop output file /data/part-00000 contains no valid records.')
  }

  const productCategories = catMapRes.data || {}
  const byMetric = (m) => records.filter((r) => r.metric === m)

  const totalMap = Object.fromEntries(byMetric('TOTAL').map((r) => [r.name, r.value]))
  const totalRevenue = Number(totalMap.Revenue || 0)
  const totalTransactions = Math.round(Number(totalMap.Transactions || 0))

  // Stores
  const rawStores = [...byMetric('STORE')].sort((a, b) => b.value - a.value)
  const totalStoreRev = rawStores.reduce((acc, s) => acc + s.value, 0) || 1
  const avgStoreRev = rawStores.length ? totalStoreRev / rawStores.length : 0
  const allStores = rawStores.map((s, idx) => ({
    rank: idx + 1,
    store_id: s.name,
    revenue: s.value,
    share_percent: Number(((s.value / totalStoreRev) * 100).toFixed(2)),
    vs_average_percent: Number((((s.value - avgStoreRev) / avgStoreRev) * 100).toFixed(2)),
    is_top_10: idx < 10,
    is_bottom_10: idx >= Math.max(rawStores.length - 10, 0),
  }))

  const storeById = Object.fromEntries(allStores.map((s) => [s.store_id, s]))
  const topStoresCsv = parseSimpleCsv(topStoresRes.data)
  const bottomStoresCsv = parseSimpleCsv(bottomStoresRes.data)
  const top10Stores =
    topStoresCsv.length > 0
      ? topStoresCsv.map((r) => storeById[r.Name]).filter(Boolean)
      : allStores.slice(0, 10)
  const bottom10Stores =
    bottomStoresCsv.length > 0
      ? bottomStoresCsv.map((r) => storeById[r.Name]).filter(Boolean)
      : [...allStores].sort((a, b) => a.revenue - b.revenue).slice(0, 10)

  // Products
  const unitsMap = Object.fromEntries(byMetric('PRODUCT').map((r) => [r.name, Math.round(r.value)]))
  const prodRevMap = Object.fromEntries(byMetric('PRODUCT_REVENUE').map((r) => [r.name, r.value]))
  const topProductsCsv = parseSimpleCsv(topProductsRes.data)
  const productNames =
    topProductsCsv.length > 0
      ? topProductsCsv.map((r) => r.Name)
      : Object.keys(unitsMap).sort((a, b) => (unitsMap[b] || 0) - (unitsMap[a] || 0))

  const totalUnits = Object.values(unitsMap).reduce((a, b) => a + b, 0) || 1
  const totalProdRev = Object.values(prodRevMap).reduce((a, b) => a + b, 0) || 1
  const revOrder = [...productNames].sort((a, b) => (prodRevMap[b] || 0) - (prodRevMap[a] || 0))
  const revRank = Object.fromEntries(revOrder.map((n, i) => [n, i + 1]))

  const products = productNames.map((name, idx) => {
    const units = unitsMap[name] || 0
    const revenue = prodRevMap[name] || 0
    return {
      rank_by_units: idx + 1,
      rank_by_revenue: revRank[name] || idx + 1,
      product: name,
      category: productCategories[name] || 'Uncategorized',
      units_sold: units,
      revenue,
      avg_unit_price: units > 0 ? Number((revenue / units).toFixed(2)) : 0,
      units_share_percent: Number(((units / totalUnits) * 100).toFixed(2)),
      revenue_share_percent: Number(((revenue / totalProdRev) * 100).toFixed(2)),
    }
  })

  const catDistMap = {}
  products.forEach((p) => {
    if (!catDistMap[p.category]) {
      catDistMap[p.category] = {
        category: p.category,
        product_count: 0,
        units_sold: 0,
        revenue: 0,
        products: [],
      }
    }
    catDistMap[p.category].product_count += 1
    catDistMap[p.category].units_sold += p.units_sold
    catDistMap[p.category].revenue += p.revenue
    catDistMap[p.category].products.push(p.product)
  })

  const categoriesRaw = [...byMetric('CATEGORY')].sort((a, b) => b.value - a.value)
  const totalCatRev = categoriesRaw.reduce((a, c) => a + c.value, 0) || 1
  const categories = categoriesRaw.map((c) => {
    const meta = catDistMap[c.name] || { product_count: 0, units_sold: 0, products: [] }
    return {
      category: c.name,
      revenue: c.value,
      share_percent: Number(((c.value / totalCatRev) * 100).toFixed(2)),
      product_count: meta.product_count,
      units_sold: meta.units_sold,
      products: meta.products,
    }
  })

  const categoryDistribution = Object.values(catDistMap)
    .sort((a, b) => b.revenue - a.revenue)
    .map((c) => ({
      ...c,
      revenue_share_percent: Number(((c.revenue / totalProdRev) * 100).toFixed(2)),
      units_share_percent: Number(((c.units_sold / totalUnits) * 100).toFixed(2)),
    }))

  // Daily
  const dailyCsv = parseSimpleCsv(dailyCsvRes.data)
  let daily = []
  if (dailyCsv.length > 0) {
    daily = dailyCsv
      .map((r) => ({
        date: r.Name,
        revenue: Number(r.Value),
        change_percent: r.Change_Percent !== null ? Number(r.Change_Percent.toFixed(4)) : null,
        is_alert: r.Change_Percent !== null && r.Change_Percent <= -10,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
  } else {
    const sortedDays = [...byMetric('DAY')].sort((a, b) => a.name.localeCompare(b.name))
    let prev = null
    daily = sortedDays.map((d) => {
      const cp = prev ? ((d.value - prev) / prev) * 100 : null
      prev = d.value
      return {
        date: d.name,
        revenue: d.value,
        change_percent: cp !== null ? Number(cp.toFixed(4)) : null,
        is_alert: cp !== null && cp <= -10,
      }
    })
  }

  const monthGroups = {}
  const weekGroups = {}
  daily.forEach((d) => {
    const m = d.date.slice(0, 7)
    if (!monthGroups[m]) monthGroups[m] = []
    monthGroups[m].push(d)
    const dayNum = Number(d.date.slice(8, 10)) || 1
    const wk = `Week ${Math.floor((dayNum - 1) / 7) + 1}`
    if (!weekGroups[wk]) weekGroups[wk] = []
    weekGroups[wk].push(d)
  })

  const monthlySummary = Object.entries(monthGroups).map(([month, rows]) => {
    const rev = rows.reduce((a, r) => a + r.revenue, 0)
    const peak = rows.reduce((a, b) => (b.revenue > a.revenue ? b : a), rows[0])
    const low = rows.reduce((a, b) => (b.revenue < a.revenue ? b : a), rows[0])
    return {
      month,
      label: month === '2026-11' ? 'November 2026' : month,
      revenue: rev,
      days_count: rows.length,
      daily_average: Number((rev / rows.length).toFixed(2)),
      peak_day: { date: peak.date, revenue: peak.revenue },
      lowest_day: { date: low.date, revenue: low.revenue },
    }
  })

  const weeklySummary = Object.entries(weekGroups).map(([week, rows]) => {
    const rev = rows.reduce((a, r) => a + r.revenue, 0)
    return {
      week,
      start_date: rows[0].date,
      end_date: rows[rows.length - 1].date,
      days: rows.length,
      revenue: rev,
      daily_average: Number((rev / rows.length).toFixed(2)),
    }
  })

  // Hourly
  const hoursRaw = [...byMetric('HOUR')].sort((a, b) => a.name.localeCompare(b.name))
  const totalHourlyRev = hoursRaw.reduce((a, h) => a + h.value, 0) || 1
  const maxHourRev = Math.max(...hoursRaw.map((h) => h.value))
  const minHourRev = Math.min(...hoursRaw.map((h) => h.value))
  const hourly = hoursRaw.map((h) => {
    const code = h.name.padStart(2, '0')
    return {
      hour: code,
      label: `${code}:00`,
      revenue: h.value,
      share_percent: Number(((h.value / totalHourlyRev) * 100).toFixed(2)),
      is_peak: h.value === maxHourRev,
      is_lowest: h.value === minHourRev,
    }
  })
  const peakHour = hourly.reduce((a, b) => (b.revenue > a.revenue ? b : a), hourly[0])
  const lowestHour = hourly.reduce((a, b) => (b.revenue < a.revenue ? b : a), hourly[0])

  // Sales alerts
  const alertsCsv = parseSimpleCsv(alertsCsvRes.data)
  const alerts =
    alertsCsv.length > 0
      ? alertsCsv
          .filter((r) => r.Change_Percent !== null && r.Change_Percent <= -10)
          .map((r) => ({
            date: r.Name,
            revenue: Number(r.Value),
            change_percent: Number(r.Change_Percent.toFixed(2)),
            severity: r.Change_Percent <= -20 ? 'critical' : 'warning',
            message: `Daily sales declined by ${Math.abs(r.Change_Percent).toFixed(2)}% on ${r.Name}`,
          }))
      : daily
          .filter((d) => d.change_percent !== null && d.change_percent <= -10)
          .map((d) => ({
            date: d.date,
            revenue: d.revenue,
            change_percent: Number(d.change_percent.toFixed(2)),
            severity: d.change_percent <= -20 ? 'critical' : 'warning',
            message: `Daily sales declined by ${Math.abs(d.change_percent).toFixed(2)}% on ${d.date}`,
          }))

  const changes = daily.filter((d) => d.change_percent !== null)
  const maxDropRow = changes.reduce((a, b) => (b.change_percent < a.change_percent ? b : a), changes[0])
  const maxGainRow = changes.reduce((a, b) => (b.change_percent > a.change_percent ? b : a), changes[0])
  const meanCp = changes.reduce((a, c) => a + c.change_percent, 0) / (changes.length || 1)
  const variance =
    changes.reduce((a, c) => a + (c.change_percent - meanCp) ** 2, 0) / (changes.length || 1)

  const metricBreakdown = {}
  records.forEach((r) => {
    metricBreakdown[r.metric] = (metricBreakdown[r.metric] || 0) + 1
  })

  const highestStore = allStores[0]
  const lowestStore = allStores[allStores.length - 1]
  const bestSellingProduct = products[0]
  const highestRevProduct = [...products].sort((a, b) => b.revenue - a.revenue)[0]

  const datasetSize = 5084649
  const blockSize = 1048576
  const totalBlocks = Math.ceil(datasetSize / blockSize)
  let rem = datasetSize
  const blocks = Array.from({ length: totalBlocks }, (_, idx) => {
    const size = Math.min(blockSize, rem)
    rem -= size
    return {
      block_index: idx,
      block_id: `blk_retail_${String(idx).padStart(2, '0')}`,
      size_bytes: size,
      utilization_percent: Number(((size / blockSize) * 100).toFixed(2)),
      replication: 1,
      datanode: 'localhost (127.0.0.1:9866)',
    }
  })

  return {
    overview: {
      total_revenue: totalRevenue,
      total_transactions: totalTransactions,
      total_stores: allStores.length,
      total_products: products.length,
      total_categories: categories.length,
      total_units_sold: totalUnits,
      average_transaction_value: Number((totalRevenue / (totalTransactions || 1)).toFixed(2)),
      highest_revenue_store: highestStore
        ? { store_id: highestStore.store_id, revenue: highestStore.revenue }
        : null,
      lowest_revenue_store: lowestStore
        ? { store_id: lowestStore.store_id, revenue: lowestStore.revenue }
        : null,
      best_selling_product: bestSellingProduct
        ? {
            product: bestSellingProduct.product,
            units_sold: bestSellingProduct.units_sold,
            revenue: bestSellingProduct.revenue,
          }
        : null,
      highest_revenue_product: highestRevProduct
        ? {
            product: highestRevProduct.product,
            revenue: highestRevProduct.revenue,
            units_sold: highestRevProduct.units_sold,
          }
        : null,
      peak_sales_hour: peakHour
        ? { hour: peakHour.label, hour_code: peakHour.hour, revenue: peakHour.revenue }
        : null,
      dataset: {
        period: 'November 1–30, 2026',
        start_date: daily[0]?.date || '2026-11-01',
        end_date: daily[daily.length - 1]?.date || '2026-11-30',
        total_days: daily.length,
        store_range: 'BR201–BR220',
        customer_range: 'CUST1000–CUST9999',
      },
      top_categories: categories,
    },
    dailyRevenue: {
      total_revenue: totalRevenue,
      days_count: daily.length,
      daily_average: Number((totalRevenue / (daily.length || 1)).toFixed(2)),
      daily,
      monthly_summary: monthlySummary,
      weekly_summary: weeklySummary,
    },
    categoryRevenue: {
      total_revenue: totalCatRev,
      categories,
    },
    hourlyRevenue: {
      total_revenue: totalHourlyRev,
      average_hourly_revenue: Number((totalHourlyRev / (hourly.length || 1)).toFixed(2)),
      peak_hour: peakHour,
      lowest_hour: lowestHour,
      hourly,
    },
    topStores: {
      count: top10Stores.length,
      total_stores: allStores.length,
      stores: top10Stores,
      all_stores: allStores,
    },
    bottomStores: {
      count: bottom10Stores.length,
      total_stores: allStores.length,
      stores: bottom10Stores,
    },
    topProducts: {
      count: products.length,
      total_units_sold: totalUnits,
      total_revenue: totalProdRev,
      products,
      category_distribution: categoryDistribution,
    },
    salesAlerts: {
      threshold_percent: -10.0,
      alert_count: alerts.length,
      status: alerts.length > 0 ? 'ALERT' : 'NORMAL',
      alerts,
      daily_changes: daily,
      indicators: {
        average_daily_revenue: Number((totalRevenue / (daily.length || 1)).toFixed(2)),
        positive_days: changes.filter((c) => c.change_percent > 0).length,
        negative_days: changes.filter((c) => c.change_percent < 0).length,
        volatility_std_percent: Number(Math.sqrt(variance).toFixed(2)),
        max_drop: maxDropRow
          ? {
              date: maxDropRow.date,
              change_percent: Number(maxDropRow.change_percent.toFixed(2)),
              revenue: maxDropRow.revenue,
            }
          : null,
        max_gain: maxGainRow
          ? {
              date: maxGainRow.date,
              change_percent: Number(maxGainRow.change_percent.toFixed(2)),
              revenue: maxGainRow.revenue,
            }
          : null,
      },
      evaluation_history: [
        {
          check_id: 'CHK-DAILY-PCT-10',
          period_evaluated: `${daily[0]?.date || '2026-11-01'} to ${daily[daily.length - 1]?.date || '2026-11-30'}`,
          days_evaluated: daily.length,
          threshold_rule: 'Day-over-day revenue change <= -10.0%',
          source_file: '/data/sales_alerts.csv',
          alerts_triggered: alerts.length,
          result:
            alerts.length === 0
              ? 'No daily sales drop of 10% or more detected.'
              : `${alerts.length} sales drop alert(s) triggered.`,
        },
      ],
    },
    hadoopStatus: {
      hadoop_version: '3.5.0',
      hdfs_input_path: '/retail/input/retail_sales.csv',
      hdfs_output_path: '/retail/output',
      output_part_file: '/retail/output/part-00000',
      execution_status: 'SUCCESS',
      mapper: 'mapper.py',
      reducer: 'reducer.py',
      map_input_records: 75001,
      map_output_records: 600000,
      reduce_input_records: 600000,
      reduce_output_records: records.length,
      mapper_tasks: 5,
      reducer_tasks: 1,
      execution_mode: 'Local mode',
      is_multi_node_cluster: false,
      execution_label: 'Hadoop Streaming (Local Mode — Single-Host Execution)',
      execution_note:
        'Executed via Hadoop Streaming in local mode (-D mapreduce.framework.name=local), not on a distributed multi-node YARN cluster.',
      streaming_command:
        'hadoop jar "$STREAMING_JAR" -D mapreduce.framework.name=local -D mapreduce.job.reduces=1 -files mapper.py,reducer.py -input /retail/input/retail_sales.csv -output /retail/output -mapper "python3 mapper.py" -reducer "python3 reducer.py"',
      metric_breakdown: metricBreakdown,
    },
    hdfsStatus: {
      hdfs_path: '/retail/input/retail_sales.csv',
      block_demo_path: '/retail/blockdemo/retail_sales.csv',
      dataset_size_bytes: datasetSize,
      dataset_size_mib: Number((datasetSize / blockSize).toFixed(2)),
      block_size_bytes: blockSize,
      block_size_label: '1 MiB',
      total_blocks: totalBlocks,
      replication_factor: 1,
      missing_blocks: 0,
      corrupt_blocks: 0,
      under_replicated_blocks: 0,
      hdfs_status: 'HEALTHY',
      live_datanodes: 1,
      datanode_note:
        'Only one live DataNode was available in this single-node HDFS environment, so replication factor was set to 1 instead of the standard cluster default of 3.',
      blocks,
    },
  }
}

import axios from 'axios'
import { loadAnalyticsFromLocalFiles } from './localParser'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 4500,
})

export async function fetchAllDashboardData() {
  try {
    await apiClient.get('/api/health', { timeout: 2000 })

    const [
      overview,
      dailyRevenue,
      categoryRevenue,
      hourlyRevenue,
      topStores,
      bottomStores,
      topProducts,
      salesAlerts,
      hadoopStatus,
      hdfsStatus,
    ] = await Promise.all([
      apiClient.get('/api/overview').then((r) => r.data),
      apiClient.get('/api/revenue/daily').then((r) => r.data),
      apiClient.get('/api/revenue/category').then((r) => r.data),
      apiClient.get('/api/revenue/hourly').then((r) => r.data),
      apiClient.get('/api/stores/top').then((r) => r.data),
      apiClient.get('/api/stores/bottom').then((r) => r.data),
      apiClient.get('/api/products/top').then((r) => r.data),
      apiClient.get('/api/sales/alerts').then((r) => r.data),
      apiClient.get('/api/hadoop/status').then((r) => r.data),
      apiClient.get('/api/hdfs/status').then((r) => r.data),
    ])

    return {
      sourceMode: 'api',
      lastUpdated: new Date().toISOString(),
      data: {
        overview,
        dailyRevenue,
        categoryRevenue,
        hourlyRevenue,
        topStores,
        bottomStores,
        topProducts,
        salesAlerts,
        hadoopStatus,
        hdfsStatus,
      },
    }
  } catch (apiError) {
    const fallbackData = await loadAnalyticsFromLocalFiles()
    return {
      sourceMode: 'offline',
      apiErrorMessage:
        apiError?.response?.data?.detail ||
        apiError?.message ||
        'FastAPI backend unreachable',
      lastUpdated: new Date().toISOString(),
      data: fallbackData,
    }
  }
}

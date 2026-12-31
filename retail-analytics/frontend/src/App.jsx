import { useCallback, useEffect, useState } from 'react'
import DashboardLayout from './layouts/DashboardLayout'
import { ErrorState, LoadingState } from './components/DataState'
import { fetchAllDashboardData } from './services/api'
import OverviewPage from './pages/OverviewPage'
import RevenueAnalyticsPage from './pages/RevenueAnalyticsPage'
import StoreAnalyticsPage from './pages/StoreAnalyticsPage'
import ProductAnalyticsPage from './pages/ProductAnalyticsPage'
import SalesMonitoringPage from './pages/SalesMonitoringPage'
import HadoopHdfsPage from './pages/HadoopHdfsPage'

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light'
  const saved = window.localStorage.getItem('retail-analytics-theme')
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App() {
  const [activeTab, setActiveTab] = useState('overview')
  const [theme, setTheme] = useState(getInitialTheme)
  const [state, setState] = useState({
    loading: true,
    refreshing: false,
    error: null,
    sourceMode: 'api',
    payload: null,
  })

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    window.localStorage.setItem('retail-analytics-theme', theme)
  }, [theme])

  const loadDashboard = useCallback(async (isRefresh = false) => {
    setState((prev) => ({
      ...prev,
      loading: !prev.payload,
      refreshing: isRefresh,
      error: null,
    }))

    try {
      const result = await fetchAllDashboardData()
      setState({
        loading: false,
        refreshing: false,
        error: null,
        sourceMode: result.sourceMode,
        payload: result.data,
      })
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        refreshing: false,
        error: err?.message || 'Failed to load Hadoop MapReduce analytics.',
      }))
    }
  }, [])

  useEffect(() => {
    loadDashboard(false)
  }, [loadDashboard])

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  const renderPage = () => {
    if (state.loading) {
      return <LoadingState />
    }
    if (state.error || !state.payload) {
      return <ErrorState message={state.error} onRetry={() => loadDashboard(true)} />
    }

    const {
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
    } = state.payload

    switch (activeTab) {
      case 'overview':
        return (
          <OverviewPage
            overview={overview}
            dailyRevenue={dailyRevenue}
            categoryRevenue={categoryRevenue}
            topStores={topStores}
            topProducts={topProducts}
            hadoopStatus={hadoopStatus}
            hdfsStatus={hdfsStatus}
            onNavigate={setActiveTab}
          />
        )
      case 'revenue':
        return (
          <RevenueAnalyticsPage
            dailyRevenue={dailyRevenue}
            categoryRevenue={categoryRevenue}
            hourlyRevenue={hourlyRevenue}
          />
        )
      case 'stores':
        return <StoreAnalyticsPage topStores={topStores} bottomStores={bottomStores} />
      case 'products':
        return <ProductAnalyticsPage topProducts={topProducts} />
      case 'monitoring':
        return <SalesMonitoringPage dailyRevenue={dailyRevenue} salesAlerts={salesAlerts} />
      case 'hadoop':
        return <HadoopHdfsPage hadoopStatus={hadoopStatus} hdfsStatus={hdfsStatus} />
      default:
        return (
          <OverviewPage
            overview={overview}
            dailyRevenue={dailyRevenue}
            categoryRevenue={categoryRevenue}
            topStores={topStores}
            topProducts={topProducts}
            hadoopStatus={hadoopStatus}
            hdfsStatus={hdfsStatus}
            onNavigate={setActiveTab}
          />
        )
    }
  }

  return (
    <DashboardLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      theme={theme}
      onToggleTheme={toggleTheme}
      sourceMode={state.sourceMode}
      onRefresh={() => loadDashboard(true)}
      refreshing={state.refreshing}
      alertCount={state.payload?.salesAlerts?.alert_count ?? 0}
    >
      {renderPage()}
    </DashboardLayout>
  )
}

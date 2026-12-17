import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/hooks/useAuth'
import { getDashboardSummary, getCategoryBreakdown, getMonthlyTrends, getRecentTransactions } from '@/lib/db/queries'
import { formatNPR, formatNPRCompact } from '@/lib/utils/currency'
import { getDateRange, formatDate, getCurrentDate } from '@/lib/utils/date'
import { TRANSACTION_TYPES, BUDGET_PERIODS, APP_CONFIG } from '@/lib/constants/index'
import Sidebar from '@/components/layout/Sidebar'
import TopBar from '@/components/layout/TopBar'
import { Card, ProgressBar, ProgressFill, Badge } from '@/components/ui'

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  // Get filter parameters
  const filter = searchParams.get('filter') || 'month'
  const locale = searchParams.get('locale') || 'en'
  const dateFormat = searchParams.get('date_format') || 'AD'

  // Calculate date range
  const { start, end } = getDateRange(filter as any)
  const startDate = start.toISOString().split('T')[0]
  const endDate = end.toISOString().split('T')[0]

  // State
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [categoryData, setCategoryData] = useState<CategoryBreakdown[]>([])
  const [monthlyTrends, setMonthlyTrends] = useState<MonthlyTrend[]>([])
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch data
  useEffect(() => {
    let cancelled = false

    async function fetchData() {
      if (!user) return

      try {
        // Get dashboard summary
        const summaryData = await getDashboardSummary(startDate, endDate)
        setSummary(summaryData)

        // Get category breakdown
        const categoryData = await getCategoryBreakdown(startDate, endDate, 'expense')
        setCategoryData(categoryData)

        // Get monthly trends
        const trends = await getMonthlyTrends(12)
        setMonthlyTrends(trends)

        // Get recent transactions
        const recent = await getRecentTransactions(10)
        setRecentTransactions(recent)

        setError(null)
      } catch (err) {
        console.error('Dashboard fetch error:', err)
        setError('Failed to load dashboard data')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()

    return () => {
      cancelled = true
    }
  }, [user, filter, locale, dateFormat])

  // Format number helper
  const fmt = (amount: number) => formatNPRCompact(amount)

  if (!user) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-md mx-auto text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-navy-600 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-navy-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                className="stroke-current"
                d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
              />
            </svg>
          </div>
          <h2 className="text-xl font-medium text-foreground mb-2">Sign in to view dashboard</h2>
          <p className="text-muted-foreground">Welcome to PaisaMate. Sign in to track your finances.</p>
          <div className="mt-4">
            <a
              href="/auth/signup"
              className="btn-primary"
            >
              Get Started
            </a>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-2xl mx-auto">
          {/* Dashboard skeleton */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* Balance Card */}
            <Card className="p-4">
              <div className="flex items-baseline space-x-2">
                <div className="w-12 h-12 rounded-xl bg-navy-900 flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-emerald-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      className="stroke-current"
                      d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m5.618-4.405a8 8 0 11-11.384 11.385"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Balance</p>
                  <p className="text-2xl font-bold text-emerald-500">रु --,--,--</p>
                </div>
              </div>
            </Card>

            {/* Income Card */}
            <Card className="p-4">
              <div className="flex items-baseline space-x-2">
                <div className="w-12 h-12 rounded-xl bg-green-900 flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-emerald-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      className="stroke-current"
                      d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m6.398-2.059A8.988 8.988 0 0112 15a8.988 8.988 0 01-6.602-2.059L9 18l1.5-2.7A5 5 0 1113.5 11h.05c.35 0 .678.088 1 .25l-.048.123.076.528c.339 1.195 1.06 2.107 2.23 3.05.315.175.61.297.893.383 1.56.568 3.067 1.834 3.067 4.65 0 0-1.588.75-3.5 2.09m-8.297 2.843a7.973 7.973 0 00-1.887.651l-.388.09m0 0l-.388.09c-.65.099-.18.54.388 1.17l.388.09c.55-.55-.18-1.17-.388-1.17m7.53 5.168-.388.09a7.971 7.971 0 00-.388-1.17p-3.15a7.971 7.971 0 00-1.887-.652l-.388.09m0 0l-.388.09c-.65.099-.18.54.388 1.17l.388.09m7.53-5.168-.388-.09a7.971 7.971 0 00-.388-1.17p3.15a7.971 7.971 0 001.887-.652l.388-.09m0 0l.388-.09c.65-.099.18-.54-.388-1.17l-.388-.09M12 3v9l.001-.016m0 0l3.5 1.948m0 0l3.5-1.948m-7.53 5.168h.028l.388.09a7.973 7.973 0 011.887.652l.388-.09M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Income</p>
                  <p className="text-2xl font-bold text-emerald-500">रु {fmt(summary?.total_income || 0)}</p>
                </div>
              </div>
            </Card>

            {/* Expenses Card */}
            <Card className="p-4">
              <div className="flex items-baseline space-x-2">
                <div className="w-12 h-12 rounded-xl bg-red-900 flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-red-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      className="stroke-current"
                      d="M14.752 11.168l-3.197 3.197m0-3.197l3.197 3.197m-4.238-3.197l-3.197-3.197m4.238 3.197l3.197-3.197M18.384 5.71l-1.916-1.916M7.816 5.71l1.916 1.916M7.113 11.315l-1.916-1.916M16.685 11.315l1.916 1.916M15.05 15.05l1.916-1.916M8.95 8.95l1.916 1.916M15.05 8.95l-1.916-1.916M8.95 15.05l1.916-1.916m6.364-6.364l1.414 1.414m-6.364 6.364l-1.414-1.414"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Expenses</p>
                  <p className="text-2xl font-bold text-red-500">रu {fmt(summary?.total_expenses || 0)}</p>
                </div>
              </div>
            </Card>

            {/* Savings Card */}
            <Card className="p-4">
              <div className="flex items-baseline space-x-2">
                <div className="w-12 h-12 rounded-xl bg-navy-900 flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-navy-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      className="stroke-current"
                      d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m5.618-4.405a8 8 0 11-11.384 11.385"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Savings</p>
                  <p className="text-2xl font-bold text-emerald-500">रu {fmt(summary?.total_savings || 0)}</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Monthly Summary */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="md:col-span-2">
              <Card className="p-4">
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Monthly Summary</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Income</p>
                    <p className="text-lg font-medium text-emerald-500">रu {fmt(summary?.monthly_income || 0)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Expenses</p>
                    <p className="text-lg font-medium text-red-500">रu {fmt(summary?.monthly_expenses || 0)}</p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground">Net</p>
                  <p className="text-lg font-bold {summary?.monthly_net >= 0 ? 'text-emerald-500' : 'text-red-500'}">
                    {fmt(summary?.monthly_net || 0)}
                  </p>
                </div>
              </Card>
            </div>

            {/* Budget Progress */}
            <div>
              <Card className="p-4">
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Budget Progress</h3>
                {/* Budget cards will be populated dynamically */}
              </Card>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="mt-6">
            <Card className="p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Recent Transactions</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {recentTransactions.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No transactions found. Add your first transaction!
                  </p>
                )}
                {recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center gap-3 p-2 rounded-md border-border
                             {tx.type === 'income' && 'bg-emerald-50/50 text-emerald-500/80'
                              }{tx.type === 'expense' && 'bg-red-50/50 text-red-500/80'
                              }{tx.type === 'transfer' && 'bg-navy-50/50 text-navy-500/80'}"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      {tx.type === 'income' && (
                        <path
                          className="stroke-current"
                          d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4M7 6l3 3L7 18m11 4l-3-3m0 4l-3 3M15 12l-3 3m3-3l-3-3M9 18v-6l3-3v6M6 10l3 9h6l3-9M11 5l.001 12c-.04.6-.4 1.1-.9.8L3 13l.05-.07L12 3l.95.07c.5.3.8.7.8 1v.001z"
                        />
                      )}
                      {tx.type === 'expense' && (
                        <path
                          className="stroke-current"
                          d="M18 6L6 18m0-6l6 6M6 6l-6 6m6-6v12a6 6 0 0 0 6 6v-6a6 6 0 0 0-6-6z"
                        />
                      )}
                      {tx.type === 'transfer' && (
                        <path
                          className="stroke-current"
                          d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m5.618-4.405a8 8 0 11-11.384 11.385"
                        />
                      )}
                    </svg>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {tx.description || tx.category || 'Uncategorized'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(new Date(tx.date), dateFormat as 'AD' | 'BS')}
                      </p>
                    </div>
                    <p className="text-emerald-500 font-medium">
                      {fmt(tx.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    )
  }
}
import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/hooks/useAuth'
import { getFinancialReport, getTransactionsForExport } from '@/lib/db/queries'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { reportFiltersSchema } from '@/lib/validations/schemas'
import { formatNPR, formatNPRCompact } from '@/lib/utils/currency'
import { TRANSACTION_TYPES, TRANSACTION_CATEGORIES, BUDGET_PERIODS, APP_CONFIG } from '@/lib/constants/index'
import { Calendar, X, CheckCircle, Loader2, Pencil, Trash, Target, Shield, BarChart3, Layout, FileText, FolderDownload, Csv, Pdf } from 'lucide-react'
import { Card, Input, Label, Select, SelectItem, SelectTrigger, SelectContent, SelectValue, Form, FormControl, FormLabel, FormMessage, Button } from '@/components/ui'
import { ProgressBar } from '@/components/ui/progress-bar'
import { useRef, useCallback } from 'react'

export default function ReportsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  // State
  const [filters, setFilters] = useState<{
    start_date: string
    end_date: string
    account_ids: string[]
    categories: string[]
    types: string[]
  }>({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    account_ids: [],
    categories: [],
    types: [],
  })

  const [report, setReport] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exportFormat, setExportFormat] = useState<'pdf' | 'csv' | null>(null)

  // Load report
  useEffect(() => {
    async function loadReport() {
      if (!user) return

      try {
        setIsLoading(true)
        const reportData = await getFinancialReport({
          start_date: filters.start_date,
          end_date: filters.end_date,
          account_ids: filters.account_ids,
          categories: filters.categories as any[],
          types: filters.types as any[],
        })
        setReport(reportData)
        setError(null)
      } catch (err) {
        console.error('Report error:', err)
        setError('Failed to generate report')
      } finally {
        setIsLoading(false)
      }
    }

    loadReport()
  }, [user, filters.start_date, filters.end_date, filters.account_ids, filters.categories, filters.types])

  // Handle filter changes
  const onSubmit = async (data: any) => {
    try {
      const validation = reportFiltersSchema.safeParse(data)

      if (!validation.success) {
        return
      }

      setFilters({
        start_date: validation.data.start_date,
        end_date: validation.data.end_date,
        account_ids: validation.data.account_ids || [],
        categories: validation.data.categories || [],
        types: validation.data.types || [],
      })

      navigate(`/reports?start=${validation.data.start_date}&end=${validation.data.end_date}&locale=${searchParams.get('locale') || 'en'}`, {
        replace: true,
      })
    } catch (err) {
      console.error('Filter error:', err)
    }
  }

  // Handle export
  const handleExport = useCallback(() => {
    if (!report) return

    const { start_date, end_date } = filters

    // Download CSV
    if (exportFormat === 'csv') {
      getTransactionsForExport({ start_date, end_date })
        .then((transactions) => {
          const header = 'Date,Type,Category,Amount,Account,Description\n'
          const rows = transactions.map((t: any) => {
            const date = new Date(t.date).toLocaleDateString()
            const type = t.type.charAt(0).toUpperCase() + t.type.slice(1)
            const amount = formatNPR(t.amount)
            const account = t.accounts?.[0]?.name || 'N/A'
            const desc = (t.description || '').replace(/,,/g, ',')
            return `${date},${type},${t.category || ''},${amount},${account},${desc}`
          })
          const csv = header + rows.join('\n')
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `paisaMate-report-${start_date}_to_${end_date}.csv`
          a.click()
          URL.revokeObjectURL(url)
        })
        .catch(console.error)
    }

    // Download PDF
    if (exportFormat === 'pdf') {
      // TODO: Implement PDF generation
      alert('PDF export coming soon!')
    }
  }, [report, exportFormat, filters])

  if (!user) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-md mx-auto text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-navy-600 flex items-center justify-center">
            <svg className="w-8 h-8 text-navy-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path className="stroke-current" d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            </svg>
          </div>
          <h2 className="text-xl font-medium text-foreground mb-2">Sign in to view reports</h2>
          <p className="text-muted-foreground">Welcome to PaisaMate. Sign in to generate financial reports.</p>
          <div className="mt-4">
            <a href="/auth/signup" className="btn-primary">
              Get Started
            </a>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-3xl mx-auto">
          {/* Report skeletons */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 mb-6">
            <Card className="p-4 h-48">
              <div className="h-full rounded-md bg-border/50 animate-pulse" />
            </Card>
            <Card className="p-4 h-48">
              <div className="h-full rounded-md bg-border/50 animate-pulse" />
            </Card>
            <Card className="p-4 h-48">
              <div className="h-full rounded-md bg-border/50 animate-pulse" />
            </Card>
          </div>

          {/* Charts skeletons */}
          <div className="grid grid-cols-2 gap-4">
            <Card className="p-4 h-40">
              <div className="h-full rounded-md bg-border/50 animate-pulse" />
            </Card>
            <Card className="p-4 h-40">
              <div className="h-full rounded-md bg-border/50 animate-pulse" />
            </Card>
          </div>

          {/* Export options */}
          <div className="mt-6 p-4 rounded-lg border-border bg-navy-900/50">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Export Report</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-ring focus-visible:ring-offset-2
                         bg-navy-50 text-navy-600 hover:bg-navy-100"
                >
                  CSV
                </button>
              <button
                className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-ring focus-visible:ring-offset-2
                         bg-navy-50 text-navy-600 hover:bg-navy-100"
              >
                PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-3xl mx-auto text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-navy-600 flex items-center justify-center">
            <svg className="w-8 h-8 text-navy-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path className="stroke-current" d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            </svg>
          </div>
          <h2 className="text-xl font-medium text-foreground mb-2">Generating Report</h2>
          <p className="text-muted-foreground">Please wait while we generate your financial report.</p>
        </div>
      </div>
    )
  }

  // Format helpers
  const fmt = (amount: number) => formatNPRCompact(amount)

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-navy-500">Financial Reports</h2>

          {/* Export options */}
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => setExportFormat('csv')}
              title="Export as CSV"
            >
              CSV
            </Button>
            <Button
              variant="ghost"
              onClick={() => setExportFormat('pdf')}
              title="Export as PDF"
            >
              PDF
            </Button>
          </div>
        </div>

        {/* Filters Form */}
        <Card className="mb-6 p-4">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Report Filters</h3>

          <Form {...{ ref: undefined }} onSubmit={onSubmit}>
            <FormControl>
              <Label className="form-label">Start Date</Label>
              <Input
                type="date"
                value={filters.start_date}
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                className="input-field"
              />
            </FormControl>

            <FormControl>
              <Label className="form-label">End Date</Label>
              <Input
                type="date"
                value={filters.end_date}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                className="input-field"
              />
            </FormControl>

            <FormControl>
              <Label className="form-label">Accounts</Label>
              <Select
                onValueChange={(e) => setFilters({ ...filters, account_ids: e.target.value ? [e.target.value] : [] })}
                defaultValue=""
              >
                <SelectValue />
                <SelectTrigger>
                  <SelectContent multiple>
                    <SelectItem value="">All Accounts</SelectItem>
                    {/* Accounts will be populated */}
                  </SelectContent>
                </SelectTrigger>
              </Select>
            </FormControl>

            <FormControl>
              <Label className="form-label">Categories</Label>
              <Select
                onValueChange={(e) => setFilters({ ...filters, categories: e.target.value ? [e.target.value] : [] })}
                defaultValue=""
              >
                <SelectValue />
                <SelectTrigger>
                  <SelectContent multiple>
                    <SelectItem value="">All Categories</SelectItem>
                    {TRANSACTION_CATEGORIES.filter(c => c !== 'transfer').map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </SelectTrigger>
              </Select>
            </FormControl>

            <FormControl>
              <Label className="form-label">Transaction Types</Label>
              <Select
                onValueChange={(e) => setFilters({ ...filters, types: e.target.value ? [e.target.value] : [] })}
                defaultValue=""
              >
                <SelectValue />
                <SelectTrigger>
                  <SelectContent multiple>
                    <SelectItem value="">All Types</SelectItem>
                    {TRANSACTION_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </SelectTrigger>
              </Select>
            </FormControl>

            <div className="flex gap-3 mt-6">
              <button
                type="submit"
                className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-ring focus-visible:ring-offset-2
                         bg-emerald-600 text-emerald-50 hover:bg-emerald-500"
              >
                Apply Filters
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilters({
                    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    end_date: new Date().toISOString().split('T')[0],
                    account_ids: [],
                    categories: [],
                    types: [],
                  })
                }}
                className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-ring focus-visible:ring-offset-2
                         bg-navy-50 text-navy-600 hover:bg-navy-100"
              >
                Reset
              </button>
            </div>
          </Form>
        </Card>

        {/* Report Content */}
        {report && (
          <div className="space-y-6">
            {/* Summary */}
            {report.summary && (
              <Card>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Summary</h3>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Income</p>
                    <p className="text-lg font-bold text-emerald-500">रु {fmt(report.summary.total_income)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Expenses</p>
                    <p className="text-lg font-bold text-red-500">रu {fmt(report.summary.total_expenses)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Net Flow</p>
                    <p className="text-lg font-bold {report.summary.net_flow >= 0 ? 'text-emerald-500' : 'text-red-500'}">
                      {fmt(report.summary.net_flow)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Period</p>
                    <p>{filters.start_date} to {filters.end_date}</p>
                  </div>
                </div>
              </Card>
            )}

            {/* Income by Category */}
            {report.income_by_category && report.income_by_category.length > 0 && (
              <Card>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Income by Category</h3>
                <div className="space-y-2">
                  {report.income_by_category.map((item: any) => (
                    <div key={item.category} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{item.category}</span>
                      <span className="text-lg font-bold text-emerald-500">{fmt(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Expenses by Category */}
            {report.expenses_by_category && report.expenses_by_category.length > 0 && (
              <Card>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Expenses by Category</h3>
                <div className="space-y-2">
                  {report.expenses_by_category.map((item: any) => (
                    <div key={item.category} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{item.category}</span>
                      <span className="text-lg font-bold text-red-500">{fmt(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Monthly Trends */}
            {report.monthly_trends && report.monthly_trends.length > 0 && (
              <Card>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Monthly Trends</h3>
                <div className="space-y-2">
                  {report.monthly_trends.map((item: any) => (
                    <div key={item.month} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{item.month}</span>
                      <span className="text-lg font-bold">
                        Income: {fmt(item.income)} | Expenses: {fmt(item.expenses)}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Top Expenses */}
            {report.top_expenses && report.top_expenses.length > 0 && (
              <Card>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Top Expenses</h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {report.top_expenses.map((tx: any) => (
                    <div key={tx.id} className="flex items-center gap-2 p-1 rounded-md border-border
                             bg-red-50/50 text-red-500/80">
                      <svg
                        className="w-3 h-3"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          className="stroke-current"
                          d="M18 6L6 18m0-6l6 6M6 6l-6 6m6-6v12a6 6 0 0 0 6 6v-6a6 6 0 0 0-6-6z"
                        />
                      </svg>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {tx.description || tx.category || 'Uncategorized'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(tx.date).toLocaleDateString()}
                        </p>
                      </div>
                      <p className="text-emerald-500 font-medium">{fmt(tx.amount)}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Account Balances */}
            {report.account_balances && report.account_balances.length > 0 && (
              <Card>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Account Balances</h3>
                <div className="space-y-2">
                  {report.account_balances.map((acct: any) => (
                    <div key={acct.id} className="flex items-center gap-2 p-1 rounded-md border-border
                             {acct.type === 'cash' && 'bg-emerald-50/50 text-emerald-500/80'
                              }{acct.type === 'bank' && 'bg-navy-50/50 text-navy-500/80'
                              }{acct.type === 'esewa' && 'bg-red-50/50 text-red-500/80'
                              }{acct.type === 'khalti' && 'bg-purple-50/50 text-purple-500/80'}">
                      <svg
                        className="w-3 h-3"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        {acct.type === 'cash' && (
                          <path className="stroke-current" d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4" />
                        )}
                        {acct.type === 'bank' && (
                          <path className="stroke-current" d="M15 10V19l-5-5m5 2l-3-3m0 0l-3 3m3-3v12a8 8 0 008-8H7z" />
                        )}
                        {acct.type === 'esewa' && (
                          <path className="stroke-current" d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h8z" />
                        )}
                      </svg>
                      <div>
                        <p className="text-sm font-medium">{acct.name || acct.type}</p>
                        <p className="text-xs text-muted-foreground">{formatNPRCompact(acct.balance)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Export Section */}
        <div className="mt-6 p-4 rounded-lg border-border bg-navy-900/50">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Export Report</h3>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="ghost"
              onClick={() => handleExportCSV()}
              title="Export as CSV"
            >
              CSV
            </Button>
            <Button
              variant="ghost"
              onClick={() => handleExportPDF()}
              title="Export as PDF"
            >
              PDF
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            {report && report.summary ? `Report covers ${formatNPR(report.summary.total_income)} total income` : ''}
          </p>
        </div>
      </div>
    )
  }
}

// Helper functions
function handleExportCSV() {
  const { start_date, end_date } = filters

  getTransactionsForExport({ start_date, end_date })
    .then((transactions: any[]) => {
      const header = 'Date,Type,Category,Amount,Account,Description\n'
      const rows = transactions.map((t: any) => {
        const date = new Date(t.date).toLocaleDateString()
        const type = t.type.charAt(0).toUpperCase() + t.type.slice(1)
        const amount = formatNPR(t.amount)
        const account = t.accounts?.[0]?.name || 'N/A'
        const desc = (t.description || '').replace(/,,/g, ',')
        return `${date},${type},${t.category || ''},${amount},${account},${desc}`
      })
      const csv = header + rows.join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `paisaMate-report-${start_date}_to_${end_date}.csv`
      a.click()
      URL.revokeObjectURL(url)
    })
    .catch(console.error)
}

function handleExportPDF() {
  // TODO: Implement PDF generation using @react-pdf/renderer
  alert('PDF export functionality is under development. Use CSV export for now.')
}
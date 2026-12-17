import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/hooks/useAuth'
import { getBudgets, getBudgetProgress, createBudget, updateBudget, deleteBudget } from '@/lib/db/queries'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { createBudgetSchema } from '@/lib/validations/schemas'
import { formatNPR, formatNPRCompact } from '@/lib/utils/currency'
import { TRANSACTION_CATEGORIES, BUDGET_PERIODS } from '@/lib/constants/index'
import { Calendar, X, CheckCircle, Loader2, Pencil, Trash, TrendingUp, LayoutDashboard } from 'lucide-react'
import { Card, Input, Label, Select, SelectItem, SelectTrigger, SelectContent, SelectValue, Form, FormControl, FormLabel, FormMessage } from '@/components/ui'
import { ProgressBar } from '@/components/ui/progress-bar'

export default function BudgetsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  // State
  const [budgets, setBudgets] = useState<any[]>([])
  const [budgetProgress, setBudgetProgress] = useState<any[]>([])
  const [newBudget, setNewBudget] = useState({
    category: 'food' as any,
    amount: '',
    period: 'monthly' as any,
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    alert_threshold: 80,
  })

  // Load data
  useEffect(() => {
    async function loadData() {
      if (!user) return
      try {
        const Budgets = await getBudgets()
        const progress = await getBudgetProgress()
        setBudgets(Budgets)
        setBudgetProgress(progress)
      } catch (err) {
        console.error('Load budgets error:', err)
      }
    }
    loadData()
  }, [user])

  // Format amount helper
  const fmt = (amount: number) => formatNPRCompact(amount)

  if (!user) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-md mx-auto text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-navy-600 flex items-center justify-center">
            <svg className="w-8 h-8 text-navy-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path className="stroke-current" d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            </svg>
          </div>
          <h2 className="text-xl font-medium text-foreground mb-2">Sign in to view budgets</h2>
          <p className="text-muted-foreground">Welcome to PaisaMate. Sign in to set budgets.</p>
          <div className="mt-4">
            <a href="/auth/signup" className="btn-primary">
              Get Started
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-navy-500">Budgets</h2>
          <button
            onClick={() => setNewBudget({
              category: 'food' as any,
              amount: '',
              period: 'monthly' as any,
              start_date: new Date().toISOString().split('T')[0],
              end_date: '',
              alert_threshold: 80,
            })}
            className="btn-primary w-full"
          >
            + Set Budget
          </button>
        </div>

        {/* Budget Progress Summary */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 mb-6">
          {budgetProgress.map((bp) => (
            <Card key={bp.budget.id} className="p-4">
              <div className="flex items-baseline space-x-2">
                <div className="w-10 h-10 rounded-md flex-shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: bp.budget.color || '#10b981', color: 'white' }}>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    {bp.budget.category === 'food' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m5.618-4.405a8 8 0 11-11.384 11.385"
                      />
                    )}
                    {bp.budget.category === 'transport' && (
                      <path
                        className="stroke-current"
                        d="M18 6L6 18m0-6l6 6M6 6l-6 6m6-6v12a6 6 0 0 0 6 6v-6a6 6 0 0 0-6-6z"
                      />
                    )}
                    {bp.budget.category === 'shopping' && (
                      <path
                        className="stroke-current"
                        d="M12 2v20M17 5l-5 5-5-5m5 5v6a2 2 0 002 2h2.343m4.425-3.171a6 6 0 01-4.243 1.414l-.293.293m1.415 1.414a4 4 0 01-.707 2.828l-.293.293m1.414.707l3 3a4 4 0 01-4.443 1.11l-.293-.293m9.9-4.595v-1.488m3.696 4.595v1.488m-5.896 1.488H8.358m4.69 0a2.5 2.5 0 100 5 2.5 2.5 0 00-5-5z"
                      />
                    )}
                    {bp.budget.category === 'rent' && (
                      <path
                        className="stroke-current"
                        d="M14.752 11.168l-3.197 3.197m0-3.197l3.197 3.197m-4.238-3.197l-3.197-3.197m4.238 3.197l3.197-3.197M18.384 5.71l-1.916-1.916M7.816 5.71l1.916 1.916M7.113 11.315l-1.916-1.916M16.685 11.315l1.916 1.916M15.05 15.05l1.916-1.916M8.95 8.95l1.916 1.916M8.95 15.05l-1.916-1.916m6.364-6.364l1.414 1.414m-6.364 6.364l-1.414-1.414"
                      />
                    )}
                    {bp.budget.category === 'bills' && (
                      <path
                        className="stroke-current"
                        d="M14.752 11.168l-3.197 3.197m0-3.197l3.197 3.197m-4.238-3.197l-3.197-3.197m4.238 3.197l3.197-3.197M18.384 5.71l-1.916-1.916M7.816 5.71l1.916 1.916M7.113 11.315l-1.916-1.916M16.685 11.315l1.916 1.916M15.05 15.05l1.916-1.916M8.95 8.95l1.916 1.916M8.95 15.05l-1.916-1.916m6.364-6.364l1.414 1.414m-6.364 6.364l-1.414-1.414"
                      />
                    )}
                    {bp.budget.category === 'health' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m5.618-4.405a8 8 0 11-11.384 11.385"
                      />
                    )}
                    {bp.budget.category === 'education' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4M15 9l-6 6m0 0l6 6m-6-6v12l-6-6M6 12a6 6 0 0112 0v6h6v-6z"
                      />
                    )}
                    {bp.budget.category === 'entertainment' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4M4 12a8 8 0 018 0m8 0a8 8 0 01-8 0M9 3v2l3 3l-3 3h6a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v7.343m4.657-3.343a6 6 0 01-4.243 1.414l-.293.293m1.415 1.414a4 4 0 01-.707 2.828l-.293.293m1.414.707l3 3a4 4 0 01-4.443 1.11l-.293-.293"
                      />
                    )}
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {bp.budget.category}
                  </p>
                  <p className="text-lg font-bold text-emerald-500">
                    {fmt(bp.budget.amount)}
                  </p>
                </div>
              </div>

              {/* Progress bar */}
              <ProgressBar
                value={bp.percentage}
                className="mt-2"
              />

              {/* Stats */}
              <div className="mt-3 text-sm">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Spent:</span>
                  <span>{fmt(bp.spent)}</span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Remaining:</span>
                  <span>{fmt(bp.remaining)}</span>
                </div>
              </div>

              {/* Alert status */}
              <div className="mt-2 px-2 py-1 rounded-md text-xs font-medium
                       {bp.is_over && 'bg-red-100 text-red-800'}
                       {bp.is_near_limit && 'bg-emerald-100 text-emerald-800'}
                       {(!bp.is_over && !bp.is_near_limit && 'bg-navy-100 text-navy-800')}">
                {bp.is_over ? 'Over Budget' : bp.is_near_limit ? 'Approaching Limit' : 'Within Budget'}
              </div>
            </Card>
          ))}
        </div>

        {/* Add/Edit Budget Form */}
        <Card className="mt-6 p-4">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">
            {newBudget.id ? 'Edit Budget' : 'Set New Budget'}
          </h3>

          <Form {...{ ref: undefined }} onSubmit={async (data) => {
            try {
              const validation = createBudgetSchema.safeParse(data)

              if (!validation.success) {
                return
              }

              if (newBudget.id) {
                await updateBudget(newBudget.id, {
                  category: validation.data.category,
                  amount: validation.data.amount,
                  period: validation.data.period,
                  start_date: validation.data.start_date,
                  end_date: validation.data.end_date,
                  alert_threshold: validation.data.alert_threshold,
                })
              } else {
                await createBudget({
                  category: validation.data.category,
                  amount: validation.data.amount,
                  period: validation.data.period,
                  start_date: validation.data.start_date,
                  end_date: validation.data.end_date,
                  alert_threshold: validation.data.alert_threshold,
                })
              }

              setNewBudget({
                category: 'food' as any,
                amount: '',
                period: 'monthly' as any,
                start_date: new Date().toISOString().split('T')[0],
                end_date: '',
                alert_threshold: 80,
              })

              navigate('/budgets', { replace: true })
            } catch (err) {
              console.error('Budget error:', err)
            }
          }}>
            <FormControl>
              <Label className="form-label">Category</Label>
              <Select
                onValueChange={(e) => setNewBudget({ ...newBudget, category: e.target.value as any })}
                defaultValue="food"
              >
                <SelectValue />
                <SelectTrigger>
                  <SelectContent>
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
              <Label className="form-label">Amount (NPR)</Label>
              <Input
                type="text"
                value={newBudget.amount}
                onChange={(e) => setNewBudget({ ...newBudget, amount: e.target.value })}
                className="input-field"
                placeholder="0"
              />
              <FormMessage>{newBudget.amount && 'Enter valid amount'</FormMessage>}
            </FormControl>

            <FormControl>
              <Label className="form-label">Period</Label>
              <Select
                onValueChange={(e) => setNewBudget({ ...newBudget, period: e.target.value as any })}
                defaultValue="monthly"
              >
                <SelectValue />
                <SelectTrigger>
                  <SelectContent>
                    {BUDGET_PERIODS.map((period) => (
                      <SelectItem key={period.value} value={period.value}>
                        {period.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </SelectTrigger>
              </Select>
            </FormControl>

            <FormControl>
              <Label className="form-label">Start Date</Label>
              <Input
                type="date"
                value={newBudget.start_date}
                onChange={(e) => setNewBudget({ ...newBudget, start_date: e.target.value })}
                className="input-field"
              />
            </FormControl>

            {newBudget.period !== 'yearly' && (
              <FormControl>
                <Label className="form-label">End Date</Label>
                <Input
                  type="date"
                  value={newBudget.end_date}
                  onChange={(e) => setNewBudget({ ...newBudget, end_date: e.target.value })}
                  className="input-field"
                />
              </FormControl>
            )}

            <FormControl>
              <Label className="form-label">Alert Threshold (%)</Label>
              <Input
                type="number"
                value={newBudget.alert_threshold}
                onChange={(e) => setNewBudget({ ...newBudget, alert_threshold: Number(e.target.value) })}
                className="input-field"
                min="50"
                max="100"
              />
            </FormControl>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => {
                  setNewBudget({
                    category: 'food' as any,
                    amount: '',
                    period: 'monthly' as any,
                    start_date: new Date().toISOString().split('T')[0],
                    end_date: '',
                    alert_threshold: 80,
                  })
                }}
                className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-ring focus-visible:ring-offset-2
                         bg-navy-50 text-navy-600 hover:bg-navy-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-ring focus-visible:ring-offset-2
                         bg-emerald-600 text-emerald-50 hover:bg-emerald-500"
              >
                {newBudget.id ? 'Update Budget' : 'Create Budget'}
              </button>
            </div>
          </Form>
        </Card>
      </div>
    </div>
  )
}
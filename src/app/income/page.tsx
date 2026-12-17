import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/hooks/useAuth'
import { createTransaction, getTransactions, updateTransaction, deleteTransaction } from '@/lib/db/queries'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { createTransactionSchema } from '@/lib/validations/schemas'
import { formatNPR, formatNPRCompact } from '@/lib/utils/currency'
import { TRANSACTION_CATEGORIES, INCOME_CATEGORIES, ACCOUNT_TYPES } from '@/lib/constants/index'
import { Calendar, TrendingUp, X, CheckCircle, Loader2, Pencil, Trash } from 'lucide-react'
import { Card, Input, Label, Select, SelectItem, SelectTrigger, SelectContent, SelectValue, Form, FormControl, FormLabel, FormMessage } from '@/components/ui'
import { ProgressBar } from '@/components/ui/progress-bar'

export default function IncomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [transactions, setTransactions] = useState<any[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Get filter parameters
  const filter = searchParams.get('filter') || 'month'
  const dateFormat = searchParams.get('date_format') || 'AD'

  // Calculate date range
  const { start, end } = getDateRange(filter as any)
  const startDate = start.toISOString().split('T')[0]
  const endDate = end.toISOString().split('T')[0]

  // Form state
  const [formData, setFormData] = useState({
    account_id: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    category: 'salary',
    description: '',
    payment_method: '',
  })

  // Load transactions
  useEffect(() => {
    async function loadTransactions() {
      if (!user) return
      try {
        const txs = await getTransactions({
          account_id: undefined,
          type: 'income',
          category: undefined,
          start_date: startDate,
          end_date: endDate,
          limit: 50,
        })
        setTransactions(txs)
      } catch (err) {
        console.error('Load transactions error:', err)
      }
    }
    loadTransactions()
  }, [user, startDate, endDate])

  // Handle form submit
  const onSubmit = async (data: any) => {
    try {
      const validation = createTransactionSchema.safeParse({
        ...formData,
        type: 'income',
        category: formData.category,
      })

      if (!validation.success) {
        // Show errors
        return
      }

      await createTransaction({
        account_id: formData.account_id,
        type: 'income',
        category: formData.category as any,
        amount: validation.data.amount,
        date: validation.data.date,
        description: validation.data.description,
        payment_method: validation.data.payment_method,
      })

      setFormData({
        account_id: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        category: 'salary',
        description: '',
        payment_method: '',
      })

      setTransactions(prev => [validation.data, ...prev.slice(0, 9)])
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Create transaction error:', err)
    }
  }

  // Handle edit
  const handleEdit = async (id: string) => {
    const tx = transactions.find(t => t.id === id)
    if (!tx) return

    setIsEditing(true)
    setEditingId(id)
    setFormData({
      account_id: tx.account_id,
      amount: formatNPRCompact(tx.amount),
      date: tx.date,
      category: tx.category,
      description: tx.description || '',
      payment_method: tx.payment_method || '',
    })
  }

  // Handle update
  const handleUpdate = async () => {
    if (!editingId) return

    try {
      const validation = createTransactionSchema.safeParse({
        ...formData,
        type: 'income',
        category: formData.category as any,
      })

      if (!validation.success) return

      await updateTransaction(editingId, {
        ...formData,
        type: 'income',
        category: formData.category as any,
      })

      setIsEditing(false)
      setEditingId(null)
      setFormData({
        account_id: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        category: 'salary',
        description: '',
        payment_method: '',
      })

      setTransactions(prev =>
        prev.map(t => t.id === editingId ? validation.data : t)
      )
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Update transaction error:', err)
    }
  }

  // Handle delete
  const handleDelete = async (id: string) => {
    try {
      await deleteTransaction(id)
      setTransactions(prev => prev.filter(t => t.id !== id))
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Delete transaction error:', err)
    }
  }

  // Format amount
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
          <h2 className="text-xl font-medium text-foreground mb-2">Sign in to view income</h2>
          <p className="text-muted-foreground">Welcome to PaisaMate. Sign in to track your income.</p>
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
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-navy-500">Income</h2>
          <button
            onClick={() => navigate('/transactions')}
            className="text-navy-600 hover:text-navy-800 text-sm"
          >
            ← Back to Transactions
          </button>
        </div>

        {/* Add Income Form */}
        <Card className="mb-6 p-4">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Add Income</h3>

          <Form {...{ ref: undefined }} onSubmit={onSubmit}>
            <FormControl>
              <Label className="form-label">Account</Label>
              <Select
                onValueChange={setFormData}
                defaultValue=""
              >
                <SelectValue />
                <SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Select Account</SelectItem>
                    {/* Accounts will be fetched dynamically */}
                  </SelectContent>
                </SelectTrigger>
              </Select>
            </FormControl>

            <FormControl>
              <Label className="form-label">Amount (NPR)</Label>
              <Input
                type="text"
                placeholder="0"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="input-field"
                disabled={isEditing}
              />
              <FormMessage>{formData.amount && 'Enter a valid amount in paisa or rupees'</FormMessage>}
            </FormControl>

            <FormControl>
              <Label className="form-label">Date</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="input-field"
              />
            </FormControl>

            <FormControl>
              <Label className="form-label">Category</Label>
              <Select
                onValueChange={setFormData}
                defaultValue="salary"
              >
                <SelectValue />
                <SelectTrigger>
                  <SelectContent>
                    {INCOME_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </SelectTrigger>
              </Select>
            </FormControl>

            <FormControl>
              <Label className="form-label">Description</Label>
              <Input
                placeholder="Optional description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input-field"
              />
            </FormControl>

            <FormControl>
              <Label className="form-label">Payment Method</Label>
              <Input
                placeholder="e.g., Cash, Bank Transfer, UPI"
                value={formData.payment_method}
                onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                className="input-field"
              />
            </FormControl>

            <div className="flex gap-2 mt-6">
              <button
                type="button"
                onClick={() => {
                  setFormData({
                    account_id: '',
                    amount: '',
                    date: new Date().toISOString().split('T')[0],
                    category: 'salary',
                    description: '',
                    payment_method: '',
                  })
                  setIsEditing(false)
                  setEditingId(null)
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
                disabled={isEditing}
                className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-ring focus-visible:ring-offset-2
                         bg-emerald-600 text-emerald-50 hover:bg-emerald-500"
              >
                {isEditing ? 'Update Income' : 'Add Income'}
              </button>
            </div>
          </Form>
        </Card>

        {/* Income History */}
        <Card>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">
            Income History
            <span className="text-xs text-navy-400 ml-2">
              ({transactions.length} records)
            </span>
          </h3>

          {transactions.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No income transactions found. Add your first income above.
            </p>
          )}

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center gap-3 p-2 rounded-md border-border
                         {tx.type === 'income' && 'bg-emerald-50/50 text-emerald-500/80'}"
              >
                <div className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0">
                  <svg
                    className="w-4 h-4 text-emerald-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      className="stroke-current"
                      d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m6.398-2.059A8.988 8.988 0 0112 15a8.988 8.988 0 01-6.602-2.059L9 18l1.5-2.7A5 5 0 1113.5 11h.05c.35 0 .678.088 1 .25l-.048.123.076.528c.339 1.195 1.06 2.107 2.23 3.05.315.175.61.297.893.383 1.56.568 3.067 1.834 3.067 4.65 0 0-1.588.75-3.5 2.09"
                    />
                  </svg>
                </div>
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
                <div className="ml-3 flex-shrink-0">
                  {isEditing && editingId === tx.id ? (
                    <>
                      <button
                        onClick={handleUpdate}
                        className="text-emerald-600 hover:text-emerald-500 text-sm"
                        title="Update"
                      >
                        <CheckCircle className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => {
                          setIsEditing(false)
                          setEditingId(null)
                          setFormData({
                            account_id: '',
                            amount: '',
                            date: new Date().toISOString().split('T')[0],
                            category: 'salary',
                            description: '',
                            payment_method: '',
                          })
                        }}
                        className="text-navy-600 hover:text-navy-800 text-sm"
                        title="Cancel"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => handleEdit(tx.id)}
                        className="text-navy-600 hover:text-navy-800 text-sm"
                        title="Edit"
                      >
                        <Pencil className="w-3 h-3 mr-1" />
                      </button>
                      <button
                        onClick={() => handleDelete(tx.id)}
                        className="text-red-600 hover:text-red-500 text-sm"
                        title="Delete"
                      >
                        <Trash className="w-3 h-3 mr-1" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
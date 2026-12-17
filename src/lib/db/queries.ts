import { createClient } from '@/lib/supabase/server'
import type {
  Account,
  Transaction,
  Budget,
  SavingsGoal,
  DashboardSummary,
  CategoryBreakdown,
  MonthlyTrend,
  BudgetProgress,
  SavingsGoalProgress,
  ReportFilters,
  FinancialReport,
  AccountType,
  TransactionType,
  TransactionCategory,
} from '@/types/database'

/**
 * Account Queries
 */

export async function getAccounts(): Promise<Account[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true })

  if (error) throw new Error(error.message)
  return data || []
}

export async function getAccountById(id: string): Promise<Account | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    throw new Error(error.message)
  }
  return data
}

export async function getDefaultAccount(type?: AccountType): Promise<Account | null> {
  const supabase = createClient()
  let query = supabase
    .from('accounts')
    .select('*')
    .eq('is_default', true)

  if (type) {
    query = query.eq('type', type)
  }

  const { data, error } = await query.maybeSingle()

  if (error) throw new Error(error.message)
  return data
}

export async function createAccount(input: {
  name: string
  type: AccountType
  balance?: number
  currency?: string
  icon?: string
  color?: string
  is_default?: boolean
  institution?: string
  account_number?: string
}): Promise<Account> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // If setting as default, unset other defaults of same type
  if (input.is_default) {
    await supabase
      .from('accounts')
      .update({ is_default: false })
      .eq('user_id', user.id)
      .eq('type', input.type)
      .eq('is_default', true)
  }

  const { data, error } = await supabase
    .from('accounts')
    .insert({
      user_id: user.id,
      ...input,
      balance: input.balance || 0,
      currency: input.currency || 'NPR',
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateAccount(id: string, input: Partial<Account>): Promise<Account> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // If setting as default, unset other defaults of same type
  if (input.is_default && input.type) {
    await supabase
      .from('accounts')
      .update({ is_default: false })
      .eq('user_id', user.id)
      .eq('type', input.type)
      .eq('is_default', true)
      .neq('id', id)
  }

  const { data, error } = await supabase
    .from('accounts')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function deleteAccount(id: string): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Check if account has transactions
  const { count } = await supabase
    .from('transactions')
    .select('*', { count: 'exact', head: true })
    .eq('account_id', id)

  if (count && count > 0) {
    throw new Error('Cannot delete account with existing transactions')
  }

  const { error } = await supabase
    .from('accounts')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)
}

/**
 * Transaction Queries
 */

export async function getTransactions(filters?: {
  account_id?: string
  type?: TransactionType
  category?: TransactionCategory
  start_date?: string
  end_date?: string
  limit?: number
  offset?: number
}): Promise<Transaction[]> {
  const supabase = createClient()
  let query = supabase
    .from('transactions')
    .select('*')
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })

  if (filters?.account_id) query = query.eq('account_id', filters.account_id)
  if (filters?.type) query = query.eq('type', filters.type)
  if (filters?.category) query = query.eq('category', filters.category)
  if (filters?.start_date) query = query.gte('date', filters.start_date)
  if (filters?.end_date) query = query.lte('date', filters.end_date)
  if (filters?.limit) query = query.limit(filters.limit)
  if (filters?.offset) query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1)

  const { data, error } = await query

  if (error) throw new Error(error.message)
  return data || []
}

export async function getTransactionById(id: string): Promise<Transaction | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    throw new Error(error.message)
  }
  return data
}

export async function createTransaction(input: {
  account_id: string
  type: TransactionType
  category: TransactionCategory
  amount: number
  date: string
  description?: string
  payment_method?: string
  notes?: string
}): Promise<Transaction> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: user.id,
      ...input,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)

  // Update account balance
  await updateAccountBalance(input.account_id)

  return data
}

export async function updateTransaction(id: string, input: Partial<Transaction>): Promise<Transaction> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Get old transaction for balance recalculation
  const oldTransaction = await getTransactionById(id)
  if (!oldTransaction) throw new Error('Transaction not found')

  const { data, error } = await supabase
    .from('transactions')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw new Error(error.message)

  // Recalculate balances for affected accounts
  await updateAccountBalance(oldTransaction.account_id)
  if (input.account_id && input.account_id !== oldTransaction.account_id) {
    await updateAccountBalance(input.account_id)
  }

  return data
}

export async function deleteTransaction(id: string): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const transaction = await getTransactionById(id)
  if (!transaction) throw new Error('Transaction not found')

  // If it's a transfer, delete the counterpart too
  if (transaction.type === 'transfer' && transaction.reference_id) {
    await supabase
      .from('transactions')
      .delete()
      .eq('reference_id', transaction.reference_id)
      .eq('user_id', user.id)
  } else {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw new Error(error.message)
  }

  // Recalculate account balance
  await updateAccountBalance(transaction.account_id)
}

/**
 * Transfer Logic
 */

export async function createTransfer(input: {
  from_account_id: string
  to_account_id: string
  amount: number
  date: string
  description?: string
  notes?: string
}): Promise<{ from: Transaction; to: Transaction }> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  if (input.from_account_id === input.to_account_id) {
    throw new Error('Source and destination accounts must be different')
  }

  // Verify both accounts belong to user
  const { data: accounts } = await supabase
    .from('accounts')
    .select('id')
    .in('id', [input.from_account_id, input.to_account_id])
    .eq('user_id', user.id)

  if (!accounts || accounts.length !== 2) {
    throw new Error('One or both accounts not found')
  }

  const referenceId = crypto.randomUUID()

  // Create both transactions in a transaction
  const { data, error } = await supabase.rpc('create_transfer', {
    p_user_id: user.id,
    p_from_account_id: input.from_account_id,
    p_to_account_id: input.to_account_id,
    p_amount: input.amount,
    p_date: input.date,
    p_description: input.description,
    p_notes: input.notes,
    p_reference_id: referenceId,
  })

  if (error) throw new Error(error.message)

  return data
}

/**
 * Account Balance Management
 */

async function updateAccountBalance(accountId: string): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Use RPC function for atomic balance calculation
  const { error } = await supabase.rpc('recalculate_account_balance', {
    p_account_id: accountId,
    p_user_id: user.id,
  })

  if (error) throw new Error(error.message)
}

/**
 * Dashboard Queries
 */

export async function getDashboardSummary(
  startDate: string,
  endDate: string
): Promise<DashboardSummary> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Get total balance across all accounts
  const { data: accounts } = await supabase
    .from('accounts')
    .select('balance')
    .eq('user_id', user.id)

  const total_balance = accounts?.reduce((sum, a) => sum + (a.balance || 0), 0) || 0

  // Get period transactions (excluding transfers)
  const { data: transactions } = await supabase
    .from('transactions')
    .select('type, amount')
    .eq('user_id', user.id)
    .neq('type', 'transfer')
    .gte('date', startDate)
    .lte('date', endDate)

  const total_income = transactions
    ?.filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0) || 0

  const total_expenses = transactions
    ?.filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0) || 0

  // Get current month range for monthly stats
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]

  const { data: monthlyTransactions } = await supabase
    .from('transactions')
    .select('type, amount')
    .eq('user_id', user.id)
    .neq('type', 'transfer')
    .gte('date', monthStart)
    .lte('date', monthEnd)

  const monthly_income = monthlyTransactions
    ?.filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0) || 0

  const monthly_expenses = monthlyTransactions
    ?.filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0) || 0

  return {
    total_balance,
    total_income,
    total_expenses,
    total_savings: total_income - total_expenses,
    monthly_income,
    monthly_expenses,
    monthly_net: monthly_income - monthly_expenses,
  }
}

export async function getCategoryBreakdown(
  startDate: string,
  endDate: string,
  type: TransactionType = 'expense'
): Promise<CategoryBreakdown[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase.rpc('get_category_breakdown', {
    p_user_id: user.id,
    p_type: type,
    p_start_date: startDate,
    p_end_date: endDate,
  })

  if (error) throw new Error(error.message)
  return data || []
}

export async function getMonthlyTrends(months: number = 12): Promise<MonthlyTrend[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase.rpc('get_monthly_trends', {
    p_user_id: user.id,
    p_months: months,
  })

  if (error) throw new Error(error.message)
  return data || []
}

export async function getRecentTransactions(limit: number = 10): Promise<Transaction[]> {
  return getTransactions({ limit })
}

/**
 * Budget Queries
 */

export async function getBudgets(): Promise<Budget[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data || []
}

export async function getActiveBudgets(): Promise<Budget[]> {
  const supabase = createClient()
  const now = new Date().toISOString().split('T')[0]
  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .lte('start_date', now)
    .or(`end_date.is.null,end_date.gte.${now}`)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data || []
}

export async function getBudgetProgress(): Promise<BudgetProgress[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const budgets = await getActiveBudgets()
  const results: BudgetProgress[] = []

  for (const budget of budgets) {
    const { data: spentData } = await supabase.rpc('get_budget_spent', {
      p_user_id: user.id,
      p_category: budget.category,
      p_start_date: budget.start_date,
      p_end_date: budget.end_date,
    })

    const spent = spentData?.[0]?.total || 0
    const remaining = budget.amount - spent
    const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0

    results.push({
      budget,
      spent,
      remaining,
      percentage,
      is_over: spent > budget.amount,
      is_near_limit: percentage >= budget.alert_threshold,
    })
  }

  return results
}

export async function createBudget(input: {
  category: TransactionCategory
  amount: number
  period: 'weekly' | 'monthly' | 'yearly'
  start_date: string
  end_date?: string
  alert_threshold?: number
}): Promise<Budget> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase
    .from('budgets')
    .insert({
      user_id: user.id,
      ...input,
      alert_threshold: input.alert_threshold || 80,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateBudget(id: string, input: Partial<Budget>): Promise<Budget> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase
    .from('budgets')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function deleteBudget(id: string): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)
}

/**
 * Savings Goals Queries
 */

export async function getSavingsGoals(): Promise<SavingsGoal[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data || []
}

export async function getSavingsGoalProgress(): Promise<SavingsGoalProgress[]> {
  const goals = await getSavingsGoals()
  const now = new Date()

  return goals.map(goal => {
    const progress_percentage = goal.target_amount > 0
      ? (goal.current_amount / goal.target_amount) * 100
      : 0

    const remaining_amount = goal.target_amount - goal.current_amount

    let days_remaining: number | null = null
    if (goal.deadline) {
      const deadline = new Date(goal.deadline)
      const diffMs = deadline.getTime() - now.getTime()
      days_remaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
    }

    return {
      goal,
      progress_percentage,
      remaining_amount,
      days_remaining,
    }
  })
}

export async function createSavingsGoal(input: {
  name: string
  target_amount: number
  current_amount?: number
  deadline?: string
  icon?: string
  color?: string
}): Promise<SavingsGoal> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase
    .from('savings_goals')
    .insert({
      user_id: user.id,
      ...input,
      current_amount: input.current_amount || 0,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateSavingsGoal(id: string, input: Partial<SavingsGoal>): Promise<SavingsGoal> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase
    .from('savings_goals')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function deleteSavingsGoal(id: string): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('savings_goals')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)
}

export async function addToSavingsGoal(id: string, amount: number): Promise<SavingsGoal> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase.rpc('add_to_savings_goal', {
    p_goal_id: id,
    p_user_id: user.id,
    p_amount: amount,
  })

  if (error) throw new Error(error.message)
  return data
}

/**
 * Reports Queries
 */

export async function getFinancialReport(filters: ReportFilters): Promise<FinancialReport> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase.rpc('get_financial_report', {
    p_user_id: user.id,
    p_start_date: filters.start_date,
    p_end_date: filters.end_date,
    p_account_ids: filters.account_ids,
    p_categories: filters.categories,
    p_types: filters.types,
  })

  if (error) throw new Error(error.message)
  return data
}

export async function getTransactionsForExport(filters: ReportFilters): Promise<Transaction[]> {
  const supabase = createClient()
  let query = supabase
    .from('transactions')
    .select(`
      *,
      accounts (name, type)
    `)
    .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
    .gte('date', filters.start_date)
    .lte('date', filters.end_date)
    .order('date', { ascending: false })

  if (filters.account_ids?.length) {
    query = query.in('account_id', filters.account_ids)
  }
  if (filters.categories?.length) {
    query = query.in('category', filters.categories)
  }
  if (filters.types?.length) {
    query = query.in('type', filters.types)
  }

  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data || []
}
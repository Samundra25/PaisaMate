// Database types generated from Supabase
// Run: npm run db:types to regenerate

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type AccountType = 'cash' | 'bank' | 'esewa' | 'khalti' | 'ime_pay' | 'other'

export type TransactionType = 'income' | 'expense' | 'transfer'

export type TransactionCategory =
  | 'salary'
  | 'business'
  | 'freelancing'
  | 'investment'
  | 'gifts'
  | 'other_income'
  | 'food'
  | 'transport'
  | 'shopping'
  | 'rent'
  | 'bills'
  | 'health'
  | 'education'
  | 'entertainment'
  | 'other_expense'
  | 'transfer'

export type BudgetPeriod = 'weekly' | 'monthly' | 'yearly'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  locale: 'en' | 'ne'
  currency: string
  timezone: string
  date_format: 'AD' | 'BS'
  created_at: string
  updated_at: string
}

export interface Account {
  id: string
  user_id: string
  name: string
  type: AccountType
  balance: number // Stored in minor units (paisa)
  currency: string
  icon: string | null
  color: string | null
  is_default: boolean
  institution: string | null
  account_number: string | null
  created_at: string
  updated_at: string
}

export interface Transaction {
  id: string
  user_id: string
  account_id: string
  type: TransactionType
  category: TransactionCategory
  amount: number // Always positive, stored in minor units
  date: string // YYYY-MM-DD
  description: string | null
  reference_id: string | null
  payment_method: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Budget {
  id: string
  user_id: string
  category: TransactionCategory
  amount: number // In minor units
  period: BudgetPeriod
  start_date: string
  end_date: string | null
  alert_threshold: number // Percentage
  created_at: string
  updated_at: string
}

export interface SavingsGoal {
  id: string
  user_id: string
  name: string
  target_amount: number // In minor units
  current_amount: number // In minor units
  deadline: string | null
  icon: string | null
  color: string | null
  created_at: string
  updated_at: string
}

// Extended types with relations
export interface TransactionWithAccount extends Transaction {
  account: Account
}

export interface AccountWithTransactions extends Account {
  transactions: Transaction[]
}

// Input types for forms
export interface CreateAccountInput {
  name: string
  type: AccountType
  balance?: number
  currency?: string
  icon?: string
  color?: string
  is_default?: boolean
  institution?: string
  account_number?: string
}

export interface UpdateAccountInput extends Partial<CreateAccountInput> {
  id: string
}

export interface CreateTransactionInput {
  account_id: string
  type: TransactionType
  category: TransactionCategory
  amount: number
  date: string
  description?: string
  payment_method?: string
  notes?: string
}

export interface UpdateTransactionInput extends Partial<CreateTransactionInput> {
  id: string
}

export interface TransferInput {
  from_account_id: string
  to_account_id: string
  amount: number
  date: string
  description?: string
  notes?: string
}

export interface CreateBudgetInput {
  category: TransactionCategory
  amount: number
  period: BudgetPeriod
  start_date: string
  end_date?: string
  alert_threshold?: number
}

export interface UpdateBudgetInput extends Partial<CreateBudgetInput> {
  id: string
}

export interface CreateSavingsGoalInput {
  name: string
  target_amount: number
  current_amount?: number
  deadline?: string
  icon?: string
  color?: string
}

export interface UpdateSavingsGoalInput extends Partial<CreateSavingsGoalInput> {
  id: string
}

// Dashboard types
export interface DashboardSummary {
  total_balance: number
  total_income: number
  total_expenses: number
  total_savings: number
  monthly_income: number
  monthly_expenses: number
  monthly_net: number
}

export interface CategoryBreakdown {
  category: TransactionCategory
  amount: number
  percentage: number
  count: number
}

export interface MonthlyTrend {
  month: string
  income: number
  expenses: number
  net: number
}

export interface BudgetProgress {
  budget: Budget
  spent: number
  remaining: number
  percentage: number
  is_over: boolean
  is_near_limit: boolean
}

export interface SavingsGoalProgress {
  goal: SavingsGoal
  progress_percentage: number
  remaining_amount: number
  days_remaining: number | null
}

// Report types
export interface ReportFilters {
  start_date: string
  end_date: string
  account_ids?: string[]
  categories?: TransactionCategory[]
  types?: TransactionType[]
}

export interface FinancialReport {
  summary: DashboardSummary
  income_by_category: CategoryBreakdown[]
  expenses_by_category: CategoryBreakdown[]
  monthly_trends: MonthlyTrend[]
  account_balances: Account[]
  top_expenses: Transaction[]
}
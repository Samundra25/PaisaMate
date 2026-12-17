// Application constants

export const ACCOUNT_TYPES = [
  { value: 'cash', label: 'Cash', icon: 'wallet', color: '#10b981' },
  { value: 'bank', label: 'Bank Account', icon: 'building-2', color: '#3b82f6' },
  { value: 'esewa', label: 'eSewa', icon: 'smartphone', color: '#e11d48' },
  { value: 'khalti', label: 'Khalti', icon: 'smartphone', color: '#7c3aed' },
  { value: 'ime_pay', label: 'IME Pay', icon: 'smartphone', color: '#f59e0b' },
  { value: 'other', label: 'Other Wallet', icon: 'credit-card', color: '#6b7280' },
] as const

export const INCOME_CATEGORIES = [
  { value: 'salary', label: 'Salary', icon: 'briefcase', color: '#10b981' },
  { value: 'business', label: 'Business', icon: 'factory', color: '#059669' },
  { value: 'freelancing', label: 'Freelancing', icon: 'laptop', color: '#047857' },
  { value: 'investment', label: 'Investment', icon: 'trending-up', color: '#065f46' },
  { value: 'gifts', label: 'Gifts', icon: 'gift', color: '#064e3b' },
  { value: 'other_income', label: 'Other Income', icon: 'plus-circle', color: '#6b7280' },
] as const

export const EXPENSE_CATEGORIES = [
  { value: 'food', label: 'Food & Dining', icon: 'utensils', color: '#ef4444' },
  { value: 'transport', label: 'Transport', icon: 'bus', color: '#f97316' },
  { value: 'shopping', label: 'Shopping', icon: 'shopping-bag', color: '#eab308' },
  { value: 'rent', label: 'Rent', icon: 'home', color: '#8b5cf6' },
  { value: 'bills', label: 'Bills & Utilities', icon: 'file-text', color: '#ec4899' },
  { value: 'health', label: 'Healthcare', icon: 'heart-pulse', color: '#14b8a6' },
  { value: 'education', label: 'Education', icon: 'graduation-cap', color: '#06b6d4' },
  { value: 'entertainment', label: 'Entertainment', icon: 'film', color: '#f43f5e' },
  { value: 'other_expense', label: 'Other Expense', icon: 'more-horizontal', color: '#6b7280' },
] as const

export const ALL_CATEGORIES = [
  ...INCOME_CATEGORIES,
  ...EXPENSE_CATEGORIES,
  { value: 'transfer', label: 'Transfer', icon: 'arrow-right-left', color: '#6b7280' },
] as const

export const BUDGET_PERIODS = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
] as const

export const DATE_FILTERS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
] as const

export const TRANSACTION_TYPES = [
  { value: 'income', label: 'Income', color: '#10b981' },
  { value: 'expense', label: 'Expense', color: '#ef4444' },
  { value: 'transfer', label: 'Transfer', color: '#6b7280' },
] as const

export const PAYMENT_METHODS = [
  'Cash',
  'Card',
  'UPI',
  'Bank Transfer',
  'eSewa',
  'Khalti',
  'IME Pay',
  'Other',
] as const

export const SAVINGS_GOAL_ICONS = [
  'smartphone',
  'shield',
  'bike',
  'plane',
  'home',
  'graduation-cap',
  'heart-pulse',
  'gift',
  'car',
  'landmark',
  'piggy-bank',
  'target',
] as const

export const SAVINGS_GOAL_COLORS = [
  '#10b981', '#3b82f6', '#8b5cf6', '#ec4899',
  '#f59e0b', '#ef4444', '#06b6d4', '#84cc16',
  '#f97316', '#6366f1', '#14b8a6', '#f43f5e',
] as const

export const ACCOUNT_ICONS = [
  'wallet',
  'building-2',
  'smartphone',
  'credit-card',
  'piggy-bank',
  'safe',
  'coins',
  'banknote',
] as const

export const APP_CONFIG = {
  name: 'PaisaMate',
  tagline: 'Your Money, Your Control.',
  currency: 'NPR',
  currencySymbol: 'रु',
  locale: 'en-IN',
  timezone: 'Asia/Kathmandu',
  maxAccounts: 20,
  maxBudgets: 50,
  maxSavingsGoals: 20,
  sessionTimeout: 24 * 60 * 60 * 1000, // 24 hours
} as const

export const CHART_COLORS = {
  income: '#10b981',
  expense: '#ef4444',
  transfer: '#6b7280',
  savings: '#3b82f6',
  budget: '#f59e0b',
  categories: [
    '#10b981', '#3b82f6', '#8b5cf6', '#ec4899',
    '#f59e0b', '#ef4444', '#06b6d4', '#84cc16',
    '#f97316', '#6366f1', '#14b8a6', '#f43f5e',
  ],
} as const
import { z } from 'zod'
import { parseNPR, validateAmount } from '@/lib/utils/currency'

// Account types
export const accountTypeSchema = z.enum(['cash', 'bank', 'esewa', 'khalti', 'ime_pay', 'other'])

export const transactionTypeSchema = z.enum(['income', 'expense', 'transfer'])

export const transactionCategorySchema = z.enum([
  'salary', 'business', 'freelancing', 'investment', 'gifts', 'other_income',
  'food', 'transport', 'shopping', 'rent', 'bills', 'health',
  'education', 'entertainment', 'other_expense',
  'transfer'
])

export const budgetPeriodSchema = z.enum(['weekly', 'monthly', 'yearly'])

// Custom amount validation (in paisa)
const amountSchema = z.number()
  .int('Amount must be a whole number')
  .positive('Amount must be greater than zero')
  .max(999_999_999_99, 'Amount exceeds maximum allowed value')

// Account schemas
export const createAccountSchema = z.object({
  name: z.string().min(1, 'Account name is required').max(100, 'Name too long'),
  type: accountTypeSchema,
  balance: z.string().optional().transform((val) => {
    if (!val || val === '') return 0
    const parsed = parseNPR(val)
    if (parsed === null) throw new z.ZodError([{
      code: 'custom',
      message: 'Invalid amount format',
      path: ['balance']
    }])
    return parsed
  }).pipe(amountSchema).default(0),
  currency: z.string().default('NPR'),
  icon: z.string().optional(),
  color: z.string().optional(),
  is_default: z.boolean().default(false),
  institution: z.string().max(100).optional(),
  account_number: z.string().max(20).optional(),
})

export const updateAccountSchema = createAccountSchema.partial().extend({
  id: z.string().uuid('Invalid account ID'),
})

// Transaction schemas
export const createTransactionSchema = z.object({
  account_id: z.string().uuid('Invalid account'),
  type: transactionTypeSchema,
  category: transactionCategorySchema,
  amount: z.string().transform((val) => {
    const parsed = parseNPR(val)
    if (parsed === null) throw new z.ZodError([{
      code: 'custom',
      message: 'Invalid amount format',
      path: ['amount']
    }])
    return parsed
  }).pipe(amountSchema),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  description: z.string().max(500).optional(),
  payment_method: z.string().max(50).optional(),
  notes: z.string().max(1000).optional(),
}).refine((data) => {
  // Transfer category must be used with transfer type
  if (data.type === 'transfer') {
    return data.category === 'transfer'
  }
  return data.category !== 'transfer'
}, {
  message: 'Transfer type must use transfer category',
  path: ['category'],
})

export const updateTransactionSchema = createTransactionSchema.partial().extend({
  id: z.string().uuid('Invalid transaction ID'),
})

// Transfer schema
export const transferSchema = z.object({
  from_account_id: z.string().uuid('Invalid source account'),
  to_account_id: z.string().uuid('Invalid destination account'),
  amount: z.string().transform((val) => {
    const parsed = parseNPR(val)
    if (parsed === null) throw new z.ZodError([{
      code: 'custom',
      message: 'Invalid amount format',
      path: ['amount']
    }])
    return parsed
  }).pipe(amountSchema),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  description: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
}).refine((data) => data.from_account_id !== data.to_account_id, {
  message: 'Source and destination accounts must be different',
  path: ['to_account_id'],
})

// Budget schemas
export const createBudgetSchema = z.object({
  category: transactionCategorySchema,
  amount: z.string().transform((val) => {
    const parsed = parseNPR(val)
    if (parsed === null) throw new z.ZodError([{
      code: 'custom',
      message: 'Invalid amount format',
      path: ['amount']
    }])
    return parsed
  }).pipe(amountSchema),
  period: budgetPeriodSchema.default('monthly'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
  alert_threshold: z.number().int().min(50).max(100).default(80),
}).refine((data) => {
  // Only expense categories for budgets
  const expenseCategories = [
    'food', 'transport', 'shopping', 'rent', 'bills', 'health',
    'education', 'entertainment', 'other_expense'
  ]
  return expenseCategories.includes(data.category)
}, {
  message: 'Budgets can only be set for expense categories',
  path: ['category'],
})

export const updateBudgetSchema = createBudgetSchema.partial().extend({
  id: z.string().uuid('Invalid budget ID'),
})

// Savings Goal schemas
export const createSavingsGoalSchema = z.object({
  name: z.string().min(1, 'Goal name is required').max(100, 'Name too long'),
  target_amount: z.string().transform((val) => {
    const parsed = parseNPR(val)
    if (parsed === null) throw new z.ZodError([{
      code: 'custom',
      message: 'Invalid amount format',
      path: ['target_amount']
    }])
    return parsed
  }).pipe(amountSchema),
  current_amount: z.string().transform((val) => {
    if (!val || val === '') return 0
    const parsed = parseNPR(val)
    if (parsed === null) throw new z.ZodError([{
      code: 'custom',
      message: 'Invalid amount format',
      path: ['current_amount']
    }])
    return parsed
  }).pipe(amountSchema).default(0),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
}).refine((data) => data.current_amount <= data.target_amount, {
  message: 'Current amount cannot exceed target amount',
  path: ['current_amount'],
})

export const updateSavingsGoalSchema = createSavingsGoalSchema.partial().extend({
  id: z.string().uuid('Invalid goal ID'),
})

// Profile schema
export const updateProfileSchema = z.object({
  full_name: z.string().max(100).optional(),
  avatar_url: z.string().url().optional().or(z.literal('')),
  locale: z.enum(['en', 'ne']).optional(),
  currency: z.string().default('NPR'),
  timezone: z.string().default('Asia/Kathmandu'),
  date_format: z.enum(['AD', 'BS']).optional(),
})

// Auth schemas
export const signUpSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  full_name: z.string().min(1, 'Full name is required').max(100),
})

export const signInSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
})

export const updatePasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

// Report filters schema
export const reportFiltersSchema = z.object({
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  account_ids: z.array(z.string().uuid()).optional(),
  categories: z.array(transactionCategorySchema).optional(),
  types: z.array(transactionTypeSchema).optional(),
}).refine((data) => new Date(data.start_date) <= new Date(data.end_date), {
  message: 'Start date must be before end date',
  path: ['end_date'],
})

// Type exports
export type CreateAccountInput = z.infer<typeof createAccountSchema>
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>
export type TransferInput = z.infer<typeof transferSchema>
export type CreateBudgetInput = z.infer<typeof createBudgetSchema>
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>
export type CreateSavingsGoalInput = z.infer<typeof createSavingsGoalSchema>
export type UpdateSavingsGoalInput = z.infer<typeof updateSavingsGoalSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type SignUpInput = z.infer<typeof signUpSchema>
export type SignInInput = z.infer<typeof signInSchema>
export type ReportFiltersInput = z.infer<typeof reportFiltersSchema>
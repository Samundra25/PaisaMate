-- PaisaMate Initial Database Schema
-- Run this in Supabase SQL Editor or via supabase db push

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom Types
CREATE TYPE account_type AS ENUM (
  'cash', 'bank', 'esewa', 'khalti', 'ime_pay', 'other'
);

CREATE TYPE transaction_type AS ENUM ('income', 'expense', 'transfer');

CREATE TYPE transaction_category AS ENUM (
  -- Income categories
  'salary', 'business', 'freelancing', 'investment', 'gifts', 'other_income',
  -- Expense categories
  'food', 'transport', 'shopping', 'rent', 'bills', 'health',
  'education', 'entertainment', 'other_expense',
  -- Transfer
  'transfer'
);

CREATE TYPE budget_period AS ENUM ('weekly', 'monthly', 'yearly');

-- Profiles table (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  locale TEXT DEFAULT 'en' CHECK (locale IN ('en', 'ne')),
  currency TEXT DEFAULT 'NPR',
  timezone TEXT DEFAULT 'Asia/Kathmandu',
  date_format TEXT DEFAULT 'AD' CHECK (date_format IN ('AD', 'BS')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Accounts table
CREATE TABLE public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type account_type NOT NULL,
  balance BIGINT NOT NULL DEFAULT 0,  -- Stored in minor units (paisa)
  currency TEXT NOT NULL DEFAULT 'NPR',
  icon TEXT,
  color TEXT,
  is_default BOOLEAN DEFAULT FALSE,
  institution TEXT,
  account_number TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions table
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  type transaction_type NOT NULL,
  category transaction_category NOT NULL,
  amount BIGINT NOT NULL,  -- Always positive, stored in minor units
  date DATE NOT NULL,
  description TEXT,
  reference_id UUID,  -- For transfers: links to counterpart transaction
  payment_method TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Budgets table
CREATE TABLE public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category transaction_category NOT NULL,
  amount BIGINT NOT NULL,  -- In minor units
  period budget_period NOT NULL DEFAULT 'monthly',
  start_date DATE NOT NULL,
  end_date DATE,
  alert_threshold INTEGER DEFAULT 80,  -- Percentage
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_budget_per_period
    UNIQUE (user_id, category, period, start_date)
);

-- Savings Goals table
CREATE TABLE public.savings_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target_amount BIGINT NOT NULL,  -- In minor units
  current_amount BIGINT NOT NULL DEFAULT 0,
  deadline DATE,
  icon TEXT,
  color TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_accounts_user_id ON public.accounts(user_id);
CREATE INDEX idx_accounts_user_type ON public.accounts(user_id, type);
CREATE INDEX idx_accounts_is_default ON public.accounts(user_id, is_default) WHERE is_default = TRUE;

CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_transactions_account_id ON public.transactions(account_id);
CREATE INDEX idx_transactions_date ON public.transactions(date DESC);
CREATE INDEX idx_transactions_type_date ON public.transactions(type, date DESC);
CREATE INDEX idx_transactions_category_date ON public.transactions(category, date DESC);
CREATE INDEX idx_transactions_reference ON public.transactions(reference_id);
CREATE INDEX idx_transactions_user_date ON public.transactions(user_id, date DESC);

CREATE INDEX idx_budgets_user_id ON public.budgets(user_id);
CREATE INDEX idx_budgets_period ON public.budgets(period, start_date, end_date);
CREATE INDEX idx_budgets_active ON public.budgets(user_id, start_date, end_date)
  WHERE end_date IS NULL;

CREATE INDEX idx_savings_goals_user_id ON public.savings_goals(user_id);
# PaisaMate - System Architecture

## Overview
PaisaMate is a personal finance management application built for users in Nepal, featuring modern fintech UI, secure authentication, and accurate financial calculations.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Backend | Next.js Server Actions, Supabase Edge Functions |
| Database | PostgreSQL (via Supabase) |
| Authentication | Supabase Auth (Email/Password, OAuth) |
| Real-time | Supabase Realtime |
| Charts | Recharts |
| Date Handling | date-fns, nepali-date-converter |
| PDF Export | @react-pdf/renderer |
| CSV Export | papaparse |
| Forms | React Hook Form + Zod validation |
| State Management | React Context + Server Components |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                          │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                  Next.js App Router                        │    │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌────────────────┐  │    │
│  │  │ Layout  │ │ Pages   │ │Components│ │ Server Actions │  │    │
│  │  │ (RSC)   │ │ (RSC)   │ │ (Client)│ │ (Mutations)    │  │    │
│  │  └─────────┘ └─────────┘ └─────────┘ └────────────────┘  │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              │
                    HTTPS / WebSocket
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SUPABASE PLATFORM                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │   Auth       │  │  Database    │  │  Realtime            │   │
│  │  (JWT + RLS) │  │ (PostgreSQL) │  │ (Subscriptions)      │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
│  ┌──────────────┐  ┌──────────────┐                              │
│  │  Storage     │  │  Edge Funcs  │                              │
│  │  (Files)     │  │  (Serverless)│                              │
│  └──────────────┘  └──────────────┘                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### Entity Relationship Diagram

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│   users     │       │  accounts   │       │transactions │
├─────────────┤       ├─────────────┤       ├─────────────┤
│ id (PK)     │◄──────│ id (PK)     │◄──────│ id (PK)     │
│ email       │       │ user_id (FK)│       │ user_id (FK)│
│ full_name   │       │ name        │       │ account_id  │
│ avatar_url  │       │ type        │       │ (FK)        │
│ locale      │       │ balance     │       │ type        │
│ created_at  │       │ currency    │       │ amount      │
│ updated_at  │       │ icon        │       │ category    │
└─────────────┘       │ color       │       │ date        │
                      │ is_default  │       │ description │
                      │ created_at  │       │ reference_id│
                      └─────────────┘       │ created_at  │
                              ▲             └─────────────┘
                              │
                      ┌───────┴───────┐
                      │               │
              ┌───────┴───────┐ ┌─────┴─────┐
              │  budgets      │ │ savings_  │
              │               │ │ goals     │
              ├───────────────┤ ├───────────┤
              │ id (PK)       │ │ id (PK)   │
              │ user_id (FK)  │ │ user_id   │
              │ category      │ │ (FK)      │
              │ amount        │ │ name      │
              │ period        │ │ target    │
              │ start_date    │ │ current   │
              │ end_date      │ │ deadline  │
              │ alert_threshold│ │ created_at│
              └───────────────┘ └───────────┘
```

### Table Definitions

#### `users` (extends Supabase auth.users)
```sql
-- Public profile data (synced via trigger)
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
```

#### `accounts`
```sql
CREATE TYPE account_type AS ENUM (
  'cash', 'bank', 'esewa', 'khalti', 'ime_pay', 'other'
);

CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type account_type NOT NULL,
  balance BIGINT NOT NULL DEFAULT 0,  -- Stored in minor units (paisa)
  currency TEXT NOT NULL DEFAULT 'NPR',
  icon TEXT,
  color TEXT,
  is_default BOOLEAN DEFAULT FALSE,
  institution TEXT,  -- Bank name for bank accounts
  account_number TEXT,  -- Last 4 digits
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT one_default_per_user_per_type UNIQUE (user_id, is_default) 
    WHERE is_default = TRUE
);

CREATE INDEX idx_accounts_user_id ON accounts(user_id);
```

#### `transactions`
```sql
CREATE TYPE transaction_type AS ENUM ('income', 'expense', 'transfer');
CREATE TYPE transaction_category AS ENUM (
  -- Income categories
  'salary', 'business', 'freelancing', 'investment', 'gifts', 'other_income',
  -- Expense categories
  'food', 'transport', 'shopping', 'rent', 'bills', 'health', 
  'education', 'entertainment', 'other_expense',
  -- Transfer (no category)
  'transfer'
);

CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  type transaction_type NOT NULL,
  category transaction_category NOT NULL,
  amount BIGINT NOT NULL,  -- Always positive, stored in minor units
  date DATE NOT NULL,
  description TEXT,
  reference_id UUID,  -- For transfers: links to counterpart transaction
  payment_method TEXT,  -- For expenses: cash, card, upi, etc.
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_account_id ON transactions(account_id);
CREATE INDEX idx_transactions_date ON transactions(date DESC);
CREATE INDEX idx_transactions_type_date ON transactions(type, date DESC);
CREATE INDEX idx_transactions_reference ON transactions(reference_id);
```

#### `budgets`
```sql
CREATE TYPE budget_period AS ENUM ('weekly', 'monthly', 'yearly');

CREATE TABLE budgets (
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

CREATE INDEX idx_budgets_user_id ON budgets(user_id);
CREATE INDEX idx_budgets_period ON budgets(period, start_date, end_date);
```

#### `savings_goals`
```sql
CREATE TABLE savings_goals (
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

CREATE INDEX idx_savings_goals_user_id ON savings_goals(user_id);
```

---

## Row Level Security (RLS) Policies

All tables have RLS enabled. Policies ensure users can only access their own data.

```sql
-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read/update their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Accounts: Full CRUD for own accounts
CREATE POLICY "Users can view own accounts" ON accounts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own accounts" ON accounts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own accounts" ON accounts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own accounts" ON accounts
  FOR DELETE USING (auth.uid() = user_id);

-- Transactions: Full CRUD for own transactions
CREATE POLICY "Users can view own transactions" ON transactions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions" ON transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own transactions" ON transactions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own transactions" ON transactions
  FOR DELETE USING (auth.uid() = user_id);

-- Budgets: Full CRUD for own budgets
CREATE POLICY "Users can view own budgets" ON budgets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own budgets" ON budgets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own budgets" ON budgets
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own budgets" ON budgets
  FOR DELETE USING (auth.uid() = user_id);

-- Savings Goals: Full CRUD for own goals
CREATE POLICY "Users can view own savings goals" ON savings_goals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own savings goals" ON savings_goals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own savings goals" ON savings_goals
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own savings goals" ON savings_goals
  FOR DELETE USING (auth.uid() = user_id);
```

---

## Financial Calculation Logic

### Balance Calculation Rules

1. **Income**: Increases account balance
   ```sql
   UPDATE accounts SET balance = balance + amount WHERE id = account_id;
   ```

2. **Expense**: Decreases account balance
   ```sql
   UPDATE accounts SET balance = balance - amount WHERE id = account_id;
   ```

3. **Transfer**: Decreases source, increases destination (atomic)
   ```sql
   -- Create two linked transactions
   INSERT INTO transactions (user_id, account_id, type, category, amount, date, reference_id)
   VALUES 
     (uid, from_account, 'transfer', 'transfer', amount, date, new_id),
     (uid, to_account, 'transfer', 'transfer', amount, date, new_id);
   
   -- Update balances atomically
   UPDATE accounts SET balance = balance - amount WHERE id = from_account;
   UPDATE accounts SET balance = balance + amount WHERE id = to_account;
   ```

### Transaction Editing/Deletion - Balance Recalculation

When a transaction is edited or deleted, recalculate affected account balances:

```sql
-- Recalculate account balance from all transactions
CREATE OR REPLACE FUNCTION recalculate_account_balance(acct_id UUID)
RETURNS VOID AS $$
DECLARE
  new_balance BIGINT;
BEGIN
  SELECT COALESCE(SUM(
    CASE 
      WHEN type = 'income' THEN amount
      WHEN type = 'expense' THEN -amount
      WHEN type = 'transfer' AND account_id = acct_id THEN 
        CASE 
          WHEN (SELECT account_id FROM transactions WHERE reference_id = t.reference_id AND id != t.id LIMIT 1) = acct_id 
          THEN amount ELSE -amount END
      ELSE 0
    END
  ), 0) INTO new_balance
  FROM transactions t
  WHERE t.account_id = acct_id;
  
  UPDATE accounts SET balance = new_balance, updated_at = NOW() WHERE id = acct_id;
END;
$$ LANGUAGE plpgsql;
```

### Aggregation Queries

```sql
-- Monthly summary for dashboard
SELECT 
  SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
  SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expense,
  SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END) as net_flow
FROM transactions
WHERE user_id = $1 
  AND date >= $2  -- start of month
  AND date <= $3  -- end of month
  AND type != 'transfer';

-- Category-wise expense breakdown
SELECT category, SUM(amount) as total
FROM transactions
WHERE user_id = $1 
  AND type = 'expense'
  AND date >= $2 AND date <= $3
GROUP BY category
ORDER BY total DESC;
```

---

## API Structure

### Server Actions (Next.js)

```
app/
├── actions/
│   ├── auth.ts              # Sign in, sign up, sign out, password reset
│   ├── accounts.ts          # CRUD for accounts
│   ├── transactions.ts      # CRUD for transactions + transfers
│   ├── budgets.ts           # CRUD for budgets
│   ├── savings-goals.ts     # CRUD for savings goals
│   ├── reports.ts           # Report generation + exports
│   └── profile.ts           # Profile management
```

### API Routes (for webhooks, exports)

```
app/api/
├── auth/
│   └── callback/route.ts    # OAuth callback
├── webhooks/
│   └── supabase/route.ts    # Database webhooks
├── export/
│   ├── pdf/route.ts         # PDF report generation
│   └── csv/route.ts         # CSV export
└── health/route.ts          # Health check
```

---

## Authentication Flow

```
┌─────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  User   │────▶│  Next.js    │────▶│  Supabase   │────▶│  Database   │
│  Browser│     │  Middleware │     │  Auth       │     │  (RLS)      │
└─────────┘     └─────────────┘     └─────────────┘     └─────────────┘
       ▲                                                    │
       │               JWT in Cookie                        │
       └────────────────────────────────────────────────────┘
```

1. User submits credentials → Next.js Server Action
2. Server Action calls Supabase Auth
3. Supabase returns JWT + sets auth cookie
4. Middleware validates JWT on each request
5. RLS policies enforce data isolation

---

## Nepal-Specific Implementation

### Currency Formatting
```typescript
// NPR uses paisa as minor unit (1 NPR = 100 paisa)
// Display: रु 1,23,456.78 (Indian numbering system)
function formatNPR(amountInPaisa: number): string {
  const rupees = amountInPaisa / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'NPR',
    minimumFractionDigits: 2,
  }).format(rupees);
}
```

### Bikram Sambat Date Support
- Use `nepali-date-converter` library
- Store dates in Gregorian (AD) in database
- Display/convert to BS in UI based on user preference

### Localized Content
- Translation keys for English and Nepali
- Locale stored in user profile
- Dynamic import of translation files

---

## Project Folder Structure

```
paisamate/
├── .env.local                 # Environment variables
├── .github/workflows/         # CI/CD pipelines
├── public/                    # Static assets
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── (auth)/           # Auth group (login, signup)
│   │   ├── (dashboard)/      # Protected dashboard routes
│   │   │   ├── dashboard/    # Main dashboard
│   │   │   ├── transactions/ # Transaction management
│   │   │   ├── income/       # Income management
│   │   │   ├── expenses/     # Expense management
│   │   │   ├── accounts/     # Wallet/Account management
│   │   │   ├── budgets/      # Budget management
│   │   │   ├── savings/      # Savings goals
│   │   │   ├── reports/      # Reports & analytics
│   │   │   └── settings/     # User settings
│   │   ├── actions/          # Server Actions
│   │   ├── api/              # API Routes
│   │   ├── layout.tsx        # Root layout
│   │   ├── page.tsx          # Landing page
│   │   └── globals.css       # Global styles
│   ├── components/           # React Components
│   │   ├── ui/               # Base UI components
│   │   ├── charts/           # Chart components
│   │   ├── forms/            # Form components
│   │   ├── layout/           # Layout components
│   │   └── features/         # Feature-specific components
│   ├── lib/                  # Utilities & Config
│   │   ├── supabase/         # Supabase clients
│   │   ├── utils/            # Helper functions
│   │   ├── validations/      # Zod schemas
│   │   ├── constants/        # App constants
│   │   └── hooks/            # Custom React hooks
│   ├── types/                # TypeScript types
│   │   ├── database.ts       # Generated DB types
│   │   └── index.ts          # App types
│   ├── contexts/             # React Contexts
│   │   └── AuthContext.tsx   # Authentication context
│   └── middleware.ts         # Next.js middleware
├── supabase/
│   ├── migrations/           # SQL migrations
│   ├── seed.sql              # Seed data
│   └── config.toml           # Supabase config
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
└── README.md
```

---

## Environment Configuration

```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Optional: OAuth providers
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# App config
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=PaisaMate
```

---

## Security Considerations

1. **RLS on all tables** - Database-level isolation
2. **Server Actions for mutations** - No direct DB access from client
3. **Input validation** - Zod schemas on all inputs
4. **Amount validation** - Positive integers only, reasonable limits
5. **Rate limiting** - On auth endpoints
6. **HTTPS only** - Enforced in production
7. **Secure headers** - CSP, HSTS, X-Frame-Options
8. **Audit logging** - For financial transactions

---

## Deployment Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Vercel    │────▶│  Supabase   │────▶│  PostgreSQL │
│  (Next.js)  │     │  (Auth/DB)  │     │  (Managed)  │
└─────────────┘     └─────────────┘     └─────────────┘
       │                   │
       │            ┌──────┴──────┐
       │            │  Edge Func  │
       │            │  (Optional) │
       │            └─────────────┘
       ▼
┌─────────────┐
│   CDN       │
│  (Assets)   │
└─────────────┘
```

---

## Future Scalability

1. **Multi-currency support** - Add exchange_rates table
2. **Recurring transactions** - Add recurrence_rules table
3. **Family/shared accounts** - Add account_members join table
4. **Investment tracking** - Add portfolio/holdings tables
5. **Bill reminders** - Add notifications table + cron jobs
6. **Data export/import** - Backup/restore functionality
7. **Mobile app** - React Native with same Supabase backend
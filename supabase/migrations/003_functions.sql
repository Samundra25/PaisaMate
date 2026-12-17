-- Database Functions for Financial Calculations
-- Run after 002_rls_policies.sql

-- Function to recalculate account balance from transactions
CREATE OR REPLACE FUNCTION public.recalculate_account_balance(
  p_account_id UUID,
  p_user_id UUID
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_balance BIGINT;
BEGIN
  -- Verify account belongs to user
  IF NOT EXISTS (
    SELECT 1 FROM public.accounts
    WHERE id = p_account_id AND user_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'Account not found or unauthorized';
  END IF;

  -- Calculate balance from all transactions
  SELECT COALESCE(SUM(
    CASE
      WHEN type = 'income' THEN amount
      WHEN type = 'expense' THEN -amount
      WHEN type = 'transfer' THEN
        CASE
          -- For transfers, check if this account is source or destination
          WHEN account_id = p_account_id THEN
            -- Check the counterpart transaction
            CASE
              WHEN EXISTS (
                SELECT 1 FROM public.transactions t2
                WHERE t2.reference_id = t.reference_id
                  AND t2.id != t.id
                  AND t2.account_id = p_account_id
              ) THEN amount  -- This is the destination account
              ELSE -amount  -- This is the source account
            END
          ELSE 0
        END
      ELSE 0
    END
  ), 0) INTO new_balance
  FROM public.transactions t
  WHERE t.account_id = p_account_id;

  -- Update account balance
  UPDATE public.accounts
  SET balance = new_balance, updated_at = NOW()
  WHERE id = p_account_id;
END;
$$;

-- Function to create a transfer (atomic operation)
CREATE OR REPLACE FUNCTION public.create_transfer(
  p_user_id UUID,
  p_from_account_id UUID,
  p_to_account_id UUID,
  p_amount BIGINT,
  p_date DATE,
  p_description TEXT,
  p_notes TEXT,
  p_reference_id UUID
) RETURNS TABLE(
  from_transaction public.transactions,
  to_transaction public.transactions
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  from_tx public.transactions;
  to_tx public.transactions;
BEGIN
  -- Verify both accounts belong to user
  IF NOT EXISTS (
    SELECT 1 FROM public.accounts
    WHERE id IN (p_from_account_id, p_to_account_id) AND user_id = p_user_id
    HAVING COUNT(*) = 2
  ) THEN
    RAISE EXCEPTION 'One or both accounts not found or unauthorized';
  END IF;

  -- Check sufficient balance in source account
  IF (SELECT balance FROM public.accounts WHERE id = p_from_account_id) < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance in source account';
  END IF;

  -- Create outgoing transaction (source account)
  INSERT INTO public.transactions (
    user_id, account_id, type, category, amount, date,
    description, reference_id, notes
  ) VALUES (
    p_user_id, p_from_account_id, 'transfer', 'transfer', p_amount, p_date,
    p_description, p_reference_id, p_notes
  ) RETURNING * INTO from_tx;

  -- Create incoming transaction (destination account)
  INSERT INTO public.transactions (
    user_id, account_id, type, category, amount, date,
    description, reference_id, notes
  ) VALUES (
    p_user_id, p_to_account_id, 'transfer', 'transfer', p_amount, p_date,
    p_description, p_reference_id, p_notes
  ) RETURNING * INTO to_tx;

  -- Update balances atomically
  UPDATE public.accounts
  SET balance = balance - p_amount, updated_at = NOW()
  WHERE id = p_from_account_id;

  UPDATE public.accounts
  SET balance = balance + p_amount, updated_at = NOW()
  WHERE id = p_to_account_id;

  RETURN QUERY SELECT from_tx UNION ALL SELECT to_tx;
END;
$$;

-- Function to get category breakdown
CREATE OR REPLACE FUNCTION public.get_category_breakdown(
  p_user_id UUID,
  p_type transaction_type,
  p_start_date DATE,
  p_end_date DATE
) RETURNS TABLE(
  category transaction_category,
  total BIGINT,
  percentage NUMERIC,
  count BIGINT
)
LANGUAGE plpgsql IMMUTABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  grand_total BIGINT;
BEGIN
  -- Get grand total for percentage calculation
  SELECT COALESCE(SUM(amount), 0) INTO grand_total
  FROM public.transactions
  WHERE user_id = p_user_id
    AND type = p_type
    AND date BETWEEN p_start_date AND p_end_date;

  -- Return category breakdown
  RETURN QUERY
  SELECT
    t.category,
    SUM(t.amount) as total,
    CASE WHEN grand_total > 0 THEN (SUM(t.amount)::NUMERIC / grand_total) * 100 ELSE 0 END as percentage,
    COUNT(*) as count
  FROM public.transactions t
  WHERE t.user_id = p_user_id
    AND t.type = p_type
    AND t.date BETWEEN p_start_date AND p_end_date
  GROUP BY t.category
  ORDER BY total DESC;
END;
$$;

-- Function to get monthly trends
CREATE OR REPLACE FUNCTION public.get_monthly_trends(
  p_user_id UUID,
  p_months INTEGER DEFAULT 12
) RETURNS TABLE(
  month TEXT,
  income BIGINT,
  expenses BIGINT,
  net BIGINT
)
LANGUAGE plpgsql STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH months_cte AS (
    SELECT
      to_char(d, 'Mon YYYY') as month,
      d as month_start,
      (d + interval '1 month' - interval '1 day') as month_end
    FROM generate_series(
      date_trunc('month', CURRENT_DATE) - interval '1 month' * (p_months - 1),
      date_trunc('month', CURRENT_DATE),
      interval '1 month'
    ) d
  )
  SELECT
    m.month,
    COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0) as income,
    COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) as expenses,
    COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE -t.amount END), 0) as net
  FROM months_cte m
  LEFT JOIN public.transactions t
    ON t.user_id = p_user_id
    AND t.type != 'transfer'
    AND t.date >= m.month_start
    AND t.date <= m.month_end
  GROUP BY m.month, m.month_start
  ORDER BY m.month_start;
END;
$$;

-- Function to get budget spent amount
CREATE OR REPLACE FUNCTION public.get_budget_spent(
  p_user_id UUID,
  p_category transaction_category,
  p_start_date DATE,
  p_end_date DATE
) RETURNS TABLE(total BIGINT)
LANGUAGE plpgsql STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT COALESCE(SUM(amount), 0) as total
  FROM public.transactions
  WHERE user_id = p_user_id
    AND type = 'expense'
    AND category = p_category
    AND date BETWEEN p_start_date AND COALESCE(p_end_date, CURRENT_DATE);
END;
$$;

-- Function to add amount to savings goal
CREATE OR REPLACE FUNCTION public.add_to_savings_goal(
  p_goal_id UUID,
  p_user_id UUID,
  p_amount BIGINT
) RETURNS public.savings_goals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_goal public.savings_goals;
BEGIN
  UPDATE public.savings_goals
  SET
    current_amount = current_amount + p_amount,
    updated_at = NOW()
  WHERE id = p_goal_id AND user_id = p_user_id
  RETURNING * INTO updated_goal;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Savings goal not found or unauthorized';
  END IF;

  RETURN updated_goal;
END;
$$;

-- Function to get financial report
CREATE OR REPLACE FUNCTION public.get_financial_report(
  p_user_id UUID,
  p_start_date DATE,
  p_end_date DATE,
  p_account_ids UUID[] DEFAULT NULL,
  p_categories transaction_category[] DEFAULT NULL,
  p_types transaction_type[] DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSONB;
BEGIN
  -- Build summary
  WITH summary_cte AS (
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses,
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0) as net_flow
    FROM public.transactions
    WHERE user_id = p_user_id
      AND type != 'transfer'
      AND date BETWEEN p_start_date AND p_end_date
      AND (p_account_ids IS NULL OR account_id = ANY(p_account_ids))
      AND (p_categories IS NULL OR category = ANY(p_categories))
      AND (p_types IS NULL OR type = ANY(p_types))
  ),
  -- Account balances
  accounts_cte AS (
    SELECT jsonb_agg(to_jsonb(a)) as accounts
    FROM public.accounts a
    WHERE a.user_id = p_user_id
  ),
  -- Income by category
  income_cats AS (
    SELECT jsonb_agg(jsonb_build_object(
      'category', category,
      'amount', total,
      'percentage', CASE WHEN sum_total > 0 THEN (total::NUMERIC / sum_total) * 100 ELSE 0 END,
      'count', count
    )) as income_by_category
    FROM (
      SELECT category, SUM(amount) as total, COUNT(*) as count,
        SUM(SUM(amount)) OVER () as sum_total
      FROM public.transactions
      WHERE user_id = p_user_id
        AND type = 'income'
        AND date BETWEEN p_start_date AND p_end_date
        AND (p_account_ids IS NULL OR account_id = ANY(p_account_ids))
      GROUP BY category
    ) sub
  ),
  -- Expenses by category
  expense_cats AS (
    SELECT jsonb_agg(jsonb_build_object(
      'category', category,
      'amount', total,
      'percentage', CASE WHEN sum_total > 0 THEN (total::NUMERIC / sum_total) * 100 ELSE 0 END,
      'count', count
    )) as expenses_by_category
    FROM (
      SELECT category, SUM(amount) as total, COUNT(*) as count,
        SUM(SUM(amount)) OVER () as sum_total
      FROM public.transactions
      WHERE user_id = p_user_id
        AND type = 'expense'
        AND date BETWEEN p_start_date AND p_end_date
        AND (p_account_ids IS NULL OR account_id = ANY(p_account_ids))
      GROUP BY category
    ) sub
  ),
  -- Monthly trends
  trends_cte AS (
    SELECT jsonb_agg(jsonb_build_object(
      'month', month,
      'income', income,
      'expenses', expenses,
      'net', net
    )) as monthly_trends
    FROM public.get_monthly_trends(p_user_id, 12)
  ),
  -- Top expenses
  top_expenses AS (
    SELECT jsonb_agg(to_jsonb(t)) as top_expenses
    FROM (
      SELECT * FROM public.transactions
      WHERE user_id = p_user_id
        AND type = 'expense'
        AND date BETWEEN p_start_date AND p_end_date
        AND (p_account_ids IS NULL OR account_id = ANY(p_account_ids))
      ORDER BY amount DESC
      LIMIT 10
    ) t
  )
  SELECT jsonb_build_object(
    'summary', to_jsonb(s),
    'income_by_category', COALESCE(i.income_by_category, '[]'::jsonb),
    'expenses_by_category', COALESCE(e.expenses_by_category, '[]'::jsonb),
    'monthly_trends', COALESCE(tr.monthly_trends, '[]'::jsonb),
    'account_balances', COALESCE(a.accounts, '[]'::jsonb),
    'top_expenses', COALESCE(te.top_expenses, '[]'::jsonb)
  ) INTO result
  FROM summary_cte s
  CROSS JOIN accounts_cte a
  CROSS JOIN income_cats i
  CROSS JOIN expense_cats e
  CROSS JOIN trends_cte tr
  CROSS JOIN top_expenses te;

  RETURN result;
END;
$$;

-- Trigger to auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Apply updated_at triggers
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_accounts_updated_at
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_savings_goals_updated_at
  BEFORE UPDATE ON public.savings_goals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
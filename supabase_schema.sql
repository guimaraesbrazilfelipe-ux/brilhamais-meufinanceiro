-- ==============================================================================
-- BRILHACASH - ESQUEMA DE BANCO DE DADOS (SUPABASE / POSTGRESQL)
-- ==============================================================================
-- Este script cria a estrutura mínima e completa para persistir todos os dados
-- do BrilhaCash com suporte a múltiplos usuários e Row Level Security (RLS).
-- ==============================================================================

-- 0. Extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. TABELA: user_settings
-- Configurações de salário, preferências e onboarding do usuário (1:1 com auth.users)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_settings (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    salary_amount NUMERIC(12,2) DEFAULT 0 CHECK (salary_amount >= 0),
    gross_amount NUMERIC(12,2) DEFAULT 0 CHECK (gross_amount >= 0),
    benefits_amount NUMERIC(12,2) DEFAULT 0 CHECK (benefits_amount >= 0),
    start_date DATE,
    pay_day SMALLINT DEFAULT 5 CHECK (pay_day BETWEEN 1 AND 31),
    auto_deposit BOOLEAN DEFAULT TRUE,
    has_13th BOOLEAN DEFAULT FALSE,
    thirteenth_amount NUMERIC(12,2) DEFAULT 0 CHECK (thirteenth_amount >= 0),
    privacy_mode BOOLEAN DEFAULT FALSE,
    tutorial_completed BOOLEAN DEFAULT FALSE,
    language TEXT DEFAULT 'auto',
    currency TEXT DEFAULT 'auto',
    notification_prefs JSONB DEFAULT '{}'::jsonb,
    dashboard_layout JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'auto';
ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'auto';
ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS notification_prefs JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS dashboard_layout JSONB DEFAULT '{}'::jsonb;

-- ------------------------------------------------------------------------------
-- 2. TABELA: transactions
-- Lançamentos financeiros avulsos (receitas extras e despesas cotidianas)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('receita', 'despesa')),
    description TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    category TEXT NOT NULL,
    date DATE NOT NULL,
    split_type TEXT NOT NULL DEFAULT 'individual' CHECK (split_type IN ('individual', 'shared_50', 'partner')),
    wallet TEXT NOT NULL DEFAULT 'conta',
    installment_group_id TEXT,
    installment_index SMALLINT,
    installment_total SMALLINT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS split_type TEXT NOT NULL DEFAULT 'individual';
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS wallet TEXT NOT NULL DEFAULT 'conta';
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS installment_group_id TEXT;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS installment_index SMALLINT;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS installment_total SMALLINT;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'transactions_split_type_check'
    ) THEN
        ALTER TABLE public.transactions
            ADD CONSTRAINT transactions_split_type_check CHECK (split_type IN ('individual', 'shared_50', 'partner'));
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON public.transactions(user_id, date DESC);

-- ------------------------------------------------------------------------------
-- 3. TABELA: recurring_bills
-- Cadastro de contas fixas e assinaturas recorrentes
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recurring_bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    start_date DATE NOT NULL,
    due_day SMALLINT NOT NULL CHECK (due_day BETWEEN 1 AND 31),
    subscription_time TIME DEFAULT '09:00:00',
    frequency TEXT NOT NULL DEFAULT 'monthly',
    category TEXT NOT NULL,
    is_variable BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recurring_bills_user ON public.recurring_bills(user_id);

-- ------------------------------------------------------------------------------
-- 4. TABELA: recurring_bill_records
-- Histórico mensal de pagamentos e valores específicos de contas variáveis
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recurring_bill_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recurring_bill_id UUID NOT NULL REFERENCES public.recurring_bills(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    month_year CHAR(7) NOT NULL, -- Formato 'YYYY-MM'
    amount NUMERIC(12,2) CHECK (amount IS NULL OR amount > 0),
    is_paid BOOLEAN NOT NULL DEFAULT FALSE,
    paid_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_bill_month UNIQUE (recurring_bill_id, month_year)
);

CREATE INDEX IF NOT EXISTS idx_recurring_records_user_month ON public.recurring_bill_records(user_id, month_year);

-- ------------------------------------------------------------------------------
-- 5. TABELA: monthly_plans
-- Planejamento mensal: limite de gastos, metas de economia e salários específicos
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.monthly_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    month_year CHAR(7) NOT NULL, -- Formato 'YYYY-MM'
    salary_override NUMERIC(12,2) CHECK (salary_override IS NULL OR salary_override >= 0),
    budget_limit NUMERIC(12,2) CHECK (budget_limit IS NULL OR budget_limit >= 0),
    savings_goal NUMERIC(12,2) CHECK (savings_goal IS NULL OR savings_goal >= 0),
    category_budgets JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_user_month_plan UNIQUE (user_id, month_year)
);

ALTER TABLE public.monthly_plans ADD COLUMN IF NOT EXISTS category_budgets JSONB DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_monthly_plans_user_month ON public.monthly_plans(user_id, month_year);

-- ------------------------------------------------------------------------------
-- 5b. TABELA: custom_goals
-- Metas financeiras personalizadas do usuário (reserva, viagem, compras, etc.)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.custom_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    icon TEXT DEFAULT '🎯',
    purpose TEXT,
    target_amount NUMERIC(12,2) NOT NULL CHECK (target_amount > 0),
    current_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
    target_date DATE,
    notified_milestones JSONB DEFAULT '{"half":false,"near":false,"complete":false,"deadline":false}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_custom_goals_user ON public.custom_goals(user_id);

-- ------------------------------------------------------------------------------
-- 6. TABELA: activity_logs
-- Trilha de auditoria e rastreabilidade de ações do usuário
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON public.activity_logs(user_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 7. HABILITAR ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------------------------
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_bill_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 8. POLÍTICAS DE ACESSO ISOLADO POR USUÁRIO (RLS POLICIES)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "user_settings_policy" ON public.user_settings;
CREATE POLICY "user_settings_policy" ON public.user_settings
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "transactions_policy" ON public.transactions;
CREATE POLICY "transactions_policy" ON public.transactions
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "recurring_bills_policy" ON public.recurring_bills;
CREATE POLICY "recurring_bills_policy" ON public.recurring_bills
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "recurring_bill_records_policy" ON public.recurring_bill_records;
CREATE POLICY "recurring_bill_records_policy" ON public.recurring_bill_records
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.recurring_bills b
            WHERE b.id = recurring_bill_id AND b.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "monthly_plans_policy" ON public.monthly_plans;
CREATE POLICY "monthly_plans_policy" ON public.monthly_plans
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "custom_goals_policy" ON public.custom_goals;
CREATE POLICY "custom_goals_policy" ON public.custom_goals
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Política de integridade da trilha de auditoria (apenas SELECT e INSERT, impedindo adulteração de histórico pelo cliente)
DROP POLICY IF EXISTS "activity_logs_policy" ON public.activity_logs;
DROP POLICY IF EXISTS "activity_logs_select" ON public.activity_logs;
DROP POLICY IF EXISTS "activity_logs_insert" ON public.activity_logs;

CREATE POLICY "activity_logs_select" ON public.activity_logs
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "activity_logs_insert" ON public.activity_logs
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 9. AUTOEXCLUSÃO DEFINITIVA DE CONTA (LGPD Art. 18, VI)
-- Permite que o próprio usuário autenticado exclua sua conta (CASCADE apaga dados)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;
    DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;

-- ------------------------------------------------------------------------------
-- 10. PROTEÇÃO CONTRA ABUSO DE TAMANHO (CHECK CONSTRAINTS ANTI-DOS)
-- ------------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_tx_lengths') THEN
        ALTER TABLE public.transactions ADD CONSTRAINT chk_tx_lengths
            CHECK (char_length(description) <= 120 AND char_length(category) <= 60 AND char_length(wallet) <= 30 AND (notes IS NULL OR char_length(notes) <= 500));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_bills_lengths') THEN
        ALTER TABLE public.recurring_bills ADD CONSTRAINT chk_bills_lengths
            CHECK (char_length(name) <= 120 AND char_length(category) <= 60 AND char_length(frequency) <= 30);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_goals_lengths') THEN
        ALTER TABLE public.custom_goals ADD CONSTRAINT chk_goals_lengths
            CHECK (char_length(title) <= 120 AND (purpose IS NULL OR char_length(purpose) <= 80) AND (icon IS NULL OR char_length(icon) <= 16));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_logs_lengths') THEN
        ALTER TABLE public.activity_logs ADD CONSTRAINT chk_logs_lengths
            CHECK (char_length(action) <= 80 AND char_length(category) <= 40 AND (description IS NULL OR char_length(description) <= 400) AND octet_length(details::text) <= 8192);
    END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 11. TABELA: subscriptions (Controle de Licenças / Kiwify)
-- Somente leitura para o próprio usuário autenticado; escrita apenas via Webhook (service_role)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
    email TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'refunded', 'canceled')),
    plan_name TEXT NOT NULL DEFAULT 'BrilhaCash Premium',
    kiwify_order_id TEXT,
    kiwify_subscription_id TEXT,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status ON public.subscriptions(user_id, status);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subscriptions_select_own" ON public.subscriptions;
CREATE POLICY "subscriptions_select_own" ON public.subscriptions
    FOR SELECT
    USING (
        auth.uid() = user_id
        OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );

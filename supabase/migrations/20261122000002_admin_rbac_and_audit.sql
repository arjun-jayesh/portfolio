-- =========================================================================
-- Migration: 20261122000002_admin_rbac_and_audit.sql
-- Description: RBAC, Audit Logging, and DPDP Compliance Schema
-- =========================================================================

-- 1. Admin Users & Roles
CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'sales')),
    mfa_secret TEXT,
    failed_attempts INT DEFAULT 0,
    locked_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Immutable Operational Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. DPDP Act User Consent Logs
CREATE TABLE IF NOT EXISTS public.consent_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_address TEXT,
    consent_type TEXT NOT NULL, -- e.g. 'analytics', 'contact', 'telemetry'
    granted BOOLEAN NOT NULL DEFAULT TRUE,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- 4. DPDP Erasure & Portability Requests
CREATE TABLE IF NOT EXISTS public.dpdp_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    request_type TEXT NOT NULL CHECK (request_type IN ('export', 'delete')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'fulfilled', 'rejected')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    fulfilled_at TIMESTAMPTZ
);

-- 5. Extend Leads with CRM fields
ALTER TABLE public.service_leads ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES public.admin_users(id) ON DELETE SET NULL;
ALTER TABLE public.service_leads ADD COLUMN IF NOT EXISTS internal_notes JSONB DEFAULT '[]'::jsonb;

ALTER TABLE public.ideas ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES public.admin_users(id) ON DELETE SET NULL;
ALTER TABLE public.ideas ADD COLUMN IF NOT EXISTS internal_notes JSONB DEFAULT '[]'::jsonb;

-- 6. Extend Payments with reconciliation fields
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS refund_status TEXT DEFAULT 'none' CHECK (refund_status IN ('none', 'requested', 'processed'));
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS refund_amount INT DEFAULT 0;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS webhook_idempotency_key TEXT UNIQUE;

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_id ON public.audit_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_dpdp_requests_status ON public.dpdp_requests(status);

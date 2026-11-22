-- =========================================================================
-- Migration: 20261122000003_row_level_security.sql
-- Description: Strict Row Level Security (RLS) enforcement on all tables
-- =========================================================================

-- Helper trigger for automatic updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$;

-- ─── 1. site_config (Zero Public Access) ───
ALTER TABLE public.site_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Deny all anon access to site_config" ON public.site_config;
CREATE POLICY "Deny all anon access to site_config"
  ON public.site_config
  FOR ALL
  TO anon
  USING (false);

-- ─── 2. admin_users (Zero Public Access) ───
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Deny all anon access to admin_users" ON public.admin_users;
CREATE POLICY "Deny all anon access to admin_users"
  ON public.admin_users
  FOR ALL
  TO anon
  USING (false);

-- ─── 3. audit_logs (Zero Public Access) ───
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Deny all anon access to audit_logs" ON public.audit_logs;
CREATE POLICY "Deny all anon access to audit_logs"
  ON public.audit_logs
  FOR ALL
  TO anon
  USING (false);

-- ─── 4. payments (Zero Public Access - Managed Server-Side) ───
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Deny all anon access to payments" ON public.payments;
CREATE POLICY "Deny all anon access to payments"
  ON public.payments
  FOR ALL
  TO anon
  USING (false);

-- ─── 5. redirects (Zero Public Access - Managed Server-Side Middleware) ───
ALTER TABLE public.redirects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Deny all anon access to redirects" ON public.redirects;
CREATE POLICY "Deny all anon access to redirects"
  ON public.redirects
  FOR ALL
  TO anon
  USING (false);

-- ─── 6. ideas (Anon INSERT only) ───
ALTER TABLE public.ideas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon insert on ideas" ON public.ideas;
CREATE POLICY "Allow anon insert on ideas"
  ON public.ideas
  FOR INSERT
  TO anon
  WITH CHECK (true);

DROP POLICY IF EXISTS "Deny anon select on ideas" ON public.ideas;
CREATE POLICY "Deny anon select on ideas"
  ON public.ideas
  FOR SELECT
  TO anon
  USING (false);

-- ─── 7. service_leads (Anon INSERT only) ───
ALTER TABLE public.service_leads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon insert on service_leads" ON public.service_leads;
CREATE POLICY "Allow anon insert on service_leads"
  ON public.service_leads
  FOR INSERT
  TO anon
  WITH CHECK (true);

DROP POLICY IF EXISTS "Deny anon select on service_leads" ON public.service_leads;
CREATE POLICY "Deny anon select on service_leads"
  ON public.service_leads
  FOR SELECT
  TO anon
  USING (false);

-- ─── 8. consent_logs & dpdp_requests (Anon INSERT only) ───
ALTER TABLE public.consent_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon insert on consent_logs" ON public.consent_logs;
CREATE POLICY "Allow anon insert on consent_logs"
  ON public.consent_logs
  FOR INSERT
  TO anon
  WITH CHECK (true);

ALTER TABLE public.dpdp_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon insert on dpdp_requests" ON public.dpdp_requests;
CREATE POLICY "Allow anon insert on dpdp_requests"
  ON public.dpdp_requests
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- ─── 9. posts (Anon SELECT only) ───
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon select on posts" ON public.posts;
CREATE POLICY "Allow anon select on posts"
  ON public.posts
  FOR SELECT
  TO anon
  USING (status = 'published');

-- ─── 10. products (Anon SELECT only) ───
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon select on products" ON public.products;
CREATE POLICY "Allow anon select on products"
  ON public.products
  FOR SELECT
  TO anon
  USING (status = 'active');

-- ─── 11. industry_models (Anon SELECT only) ───
ALTER TABLE public.industry_models ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon select on industry_models" ON public.industry_models;
CREATE POLICY "Allow anon select on industry_models"
  ON public.industry_models
  FOR SELECT
  TO anon
  USING (true);

-- ─── 12. works (Anon SELECT only) ───
ALTER TABLE public.works ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon select on works" ON public.works;
CREATE POLICY "Allow anon select on works"
  ON public.works
  FOR SELECT
  TO anon
  USING (true);

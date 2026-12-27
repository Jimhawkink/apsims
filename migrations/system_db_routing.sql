-- ============================================================================
-- APSIMS Dynamic Supabase Project Routing & Zero-Loss Switcher Schema
-- Safe to run on your ROOT (Bootstrap) Supabase project AND target projects.
-- Public discovery exposes ONLY URL + Anon Key (never service_role secrets).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.school_system_db_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  project_name text NOT NULL DEFAULT 'Primary APSIMS Database',
  environment_label text NOT NULL DEFAULT 'Production',
  supabase_url text NOT NULL,
  supabase_anon_key text NOT NULL,
  is_default boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1,
  switched_by text DEFAULT 'System',
  switched_at timestamp with time zone DEFAULT now(),
  notes text DEFAULT '',
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamp with time zone DEFAULT now()
);

-- Encrypted server-only secret vault (NEVER readable by anon/authenticated clients)
CREATE TABLE IF NOT EXISTS public.school_system_db_secrets (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  encrypted_service_role_key text DEFAULT '',
  previous_encrypted_service_role_key text DEFAULT '',
  updated_by text DEFAULT 'System',
  updated_at timestamp with time zone DEFAULT now()
);

-- Encrypted Super-Admin Credential & Environment Variable Vault (server/service_role ONLY)
CREATE TABLE IF NOT EXISTS public.school_system_env_vault (
  env_key text PRIMARY KEY,
  category text NOT NULL DEFAULT 'general',
  is_secret boolean NOT NULL DEFAULT true,
  encrypted_value text NOT NULL DEFAULT '',
  plain_value text DEFAULT '',
  masked_hint text DEFAULT '',
  vercel_synced boolean NOT NULL DEFAULT false,
  vercel_synced_at timestamp with time zone,
  updated_by text DEFAULT 'Super Admin',
  updated_at timestamp with time zone DEFAULT now()
);

-- Audit log for every backup, migration parity check, and database switch
CREATE TABLE IF NOT EXISTS public.school_system_db_audit (
  id bigserial PRIMARY KEY,
  action_type text NOT NULL, -- 'SWITCH' | 'ROLLBACK' | 'MIGRATE' | 'BACKUP' | 'RESTORE' | 'TEST'
  actor text NOT NULL,
  source_url text,
  target_url text,
  tables_processed integer DEFAULT 0,
  rows_verified bigint DEFAULT 0,
  status text NOT NULL DEFAULT 'success',
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.school_system_db_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_system_db_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_system_env_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_system_db_audit ENABLE ROW LEVEL SECURITY;

-- Public read-only access ONLY to non-secret connection coordinates (URL + Anon Key)
DROP POLICY IF EXISTS "Public read active DB discovery" ON public.school_system_db_config;
CREATE POLICY "Public read active DB discovery"
  ON public.school_system_db_config
  FOR SELECT
  TO anon, authenticated
  USING (id = 1);

-- Service role full control on all routing & vault tables
DROP POLICY IF EXISTS "Service role manage DB config" ON public.school_system_db_config;
CREATE POLICY "Service role manage DB config"
  ON public.school_system_db_config
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role manage DB secrets" ON public.school_system_db_secrets;
CREATE POLICY "Service role manage DB secrets"
  ON public.school_system_db_secrets
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role manage ENV vault" ON public.school_system_env_vault;
CREATE POLICY "Service role manage ENV vault"
  ON public.school_system_env_vault
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role manage DB audit" ON public.school_system_db_audit;
CREATE POLICY "Service role manage DB audit"
  ON public.school_system_db_audit
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Explicitly lock out anon/authenticated from secrets, env vault & audit tables
REVOKE ALL ON public.school_system_db_secrets FROM anon, authenticated;
REVOKE ALL ON public.school_system_env_vault FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.school_system_db_config FROM anon, authenticated;
GRANT SELECT ON public.school_system_db_config TO anon, authenticated;

-- Helper function to reset PostgreSQL SERIAL/BIGSERIAL sequences after zero-loss ID-preserving migration
CREATE OR REPLACE FUNCTION public.apsims_sync_table_sequence(p_table text, p_column text DEFAULT 'id')
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_seq text;
  v_max bigint;
BEGIN
  v_seq := pg_get_serial_sequence(format('public.%I', p_table), p_column);
  IF v_seq IS NULL THEN
    RETURN 'no_sequence';
  END IF;
  EXECUTE format('SELECT COALESCE(MAX(%I), 0) FROM public.%I', p_column, p_table) INTO v_max;
  IF v_max > 0 THEN
    EXECUTE format('SELECT setval(%L, %s, true)', v_seq, v_max);
  ELSE
    EXECUTE format('SELECT setval(%L, 1, false)', v_seq);
  END IF;
  RETURN format('synced_to_%s', v_max);
EXCEPTION WHEN OTHERS THEN
  RETURN SQLERRM;
END;
$$;

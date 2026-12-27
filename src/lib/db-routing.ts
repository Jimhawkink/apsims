import { createClient, SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

/**
 * Dynamic Server-Side Supabase Project Router
 * ---------------------------------------------------------------------------
 * Allows a Super Admin to switch APSIMS (both Web App and Mobile APK) to a
 * different Supabase project safely at runtime without rebuilding or losing data.
 *
 * Resolution Priority (Server):
 *  1. In-memory warm cache (short TTL so switches propagate quickly across warm lambdas)
 *  2. Local Node override file (.apsims-db-config.json) when running on writable filesystem
 *  3. Bootstrap table `public.school_system_db_config` (plus `school_system_db_secrets`)
 *     stored in the Root (env-configured) Supabase database
 *  4. Default Environment Variables (`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
 */

export interface DbHistoryEntry {
  projectName: string;
  environmentLabel: string;
  url: string;
  anonKey: string;
  switchedBy: string;
  switchedAt: string;
  notes?: string;
}

export interface PublicDbConfig {
  projectName: string;
  environmentLabel: string;
  url: string;
  anonKey: string;
  isDefault: boolean;
  version: number;
  switchedBy: string;
  switchedAt: string;
  notes: string;
  history: DbHistoryEntry[];
  source: 'bootstrap-db' | 'local-override' | 'env-default';
}

export interface InternalDbConfig extends PublicDbConfig {
  serviceRoleKey: string;
}

export interface DbSwitchInput {
  projectName: string;
  environmentLabel?: string;
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
  switchedBy: string;
  notes?: string;
  isDefault?: boolean;
  rootServiceRoleKeyOverride?: string;
}

const LOCAL_CONFIG_PATH = path.join(process.cwd(), '.apsims-db-config.json');
const LOCAL_SECRET_PATH = path.join(process.cwd(), '.apsims-db-secrets.enc');
const CACHE_TTL_MS = 10_000;

interface CacheEntry {
  config: InternalDbConfig;
  fetchedAt: number;
}

const globalForDb = globalThis as unknown as {
  __apsimsDbConfigCache?: CacheEntry;
  __apsimsServerClients?: Map<string, SupabaseClient<any, 'public', any>>;
};

if (!globalForDb.__apsimsServerClients) {
  globalForDb.__apsimsServerClients = new Map();
}

export function getRootEnvConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, anonKey, serviceRoleKey };
}

export function normalizeSupabaseUrl(url: string): string {
  return (url || '').trim().replace(/\/+$/, '');
}

export function validateSupabaseCredentials(url: string, anonKey: string): string | null {
  const cleanUrl = normalizeSupabaseUrl(url);
  const cleanAnon = (anonKey || '').trim();
  if (!cleanUrl) return 'Supabase Project URL is required';
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cleanUrl) && !/^https?:\/\/.+/i.test(cleanUrl)) {
    return 'Supabase Project URL must start with https:// (e.g. https://xxxx.supabase.co)';
  }
  if (!cleanAnon || cleanAnon.length < 20) {
    return 'Valid Supabase Anon / Publishable Key is required';
  }
  return null;
}

function getEncryptionKey(): Buffer {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'apsims-vault-fallback-key-2026-change-in-prod';
  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptSecret(plainText: string): string {
  if (!plainText) return '';
  try {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('hex')}.${tag.toString('hex')}.${encrypted.toString('hex')}`;
  } catch {
    return '';
  }
}

export function decryptSecret(cipherText: string): string {
  if (!cipherText || !cipherText.includes('.')) return '';
  try {
    const [ivHex, tagHex, dataHex] = cipherText.split('.');
    if (!ivHex || !tagHex || !dataHex) return '';
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

function buildDefaultConfig(): InternalDbConfig {
  const env = getRootEnvConfig();
  let projectRef = 'Primary';
  try {
    if (env.url) {
      projectRef = new URL(env.url).hostname.split('.')[0] || 'Primary';
    }
  } catch {
    projectRef = 'Primary';
  }
  return {
    projectName: `APSIMS Primary (${projectRef})`,
    environmentLabel: 'Production',
    url: env.url,
    anonKey: env.anonKey,
    serviceRoleKey: env.serviceRoleKey,
    isDefault: true,
    version: 1,
    switchedBy: 'Environment Default',
    switchedAt: new Date(0).toISOString(),
    notes: 'Using deployment environment variables',
    history: [],
    source: 'env-default',
  };
}

function readLocalOverride(): InternalDbConfig | null {
  try {
    if (!fs.existsSync(LOCAL_CONFIG_PATH)) return null;
    const raw = fs.readFileSync(LOCAL_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed?.url || !parsed?.anonKey) return null;
    let serviceRoleKey = '';
    if (fs.existsSync(LOCAL_SECRET_PATH)) {
      const encRaw = fs.readFileSync(LOCAL_SECRET_PATH, 'utf8').trim();
      serviceRoleKey = decryptSecret(encRaw);
    }
    const env = getRootEnvConfig();
    if (!serviceRoleKey && normalizeSupabaseUrl(parsed.url) === env.url) {
      serviceRoleKey = env.serviceRoleKey;
    }
    return {
      projectName: parsed.projectName || 'Custom Supabase Project',
      environmentLabel: parsed.environmentLabel || 'Production',
      url: normalizeSupabaseUrl(parsed.url),
      anonKey: String(parsed.anonKey).trim(),
      serviceRoleKey,
      isDefault: Boolean(parsed.isDefault),
      version: Number(parsed.version) || 1,
      switchedBy: parsed.switchedBy || 'Super Admin',
      switchedAt: parsed.switchedAt || new Date().toISOString(),
      notes: parsed.notes || '',
      history: Array.isArray(parsed.history) ? parsed.history : [],
      source: 'local-override',
    };
  } catch {
    return null;
  }
}

export function clearDbRoutingCache() {
  globalForDb.__apsimsDbConfigCache = undefined;
}

export function getRootSupabaseClient(preferServiceRole = true): SupabaseClient<any, 'public', any> | null {
  const env = getRootEnvConfig();
  if (!env.url || (!env.anonKey && !env.serviceRoleKey)) return null;
  const key = preferServiceRole && env.serviceRoleKey ? env.serviceRoleKey : env.anonKey;
  const cacheKey = `root:${env.url}:${key.slice(-12)}`;
  const cached = globalForDb.__apsimsServerClients?.get(cacheKey);
  if (cached) return cached;
  const client = createClient<any>(env.url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  globalForDb.__apsimsServerClients?.set(cacheKey, client);
  return client;
}

export async function getActiveDbConfig(forceRefresh = false): Promise<InternalDbConfig> {
  const now = Date.now();
  if (!forceRefresh && globalForDb.__apsimsDbConfigCache && now - globalForDb.__apsimsDbConfigCache.fetchedAt < CACHE_TTL_MS) {
    return globalForDb.__apsimsDbConfigCache.config;
  }

  const fallback = buildDefaultConfig();
  const env = getRootEnvConfig();

  // 1. Check Bootstrap DB table on root Supabase (works across all Vercel lambdas & mobile APK sync)
  try {
    const rootClient = getRootSupabaseClient(Boolean(env.serviceRoleKey));
    if (rootClient) {
      const { data, error } = await rootClient
        .from('school_system_db_config')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (!error && data?.supabase_url && data?.supabase_anon_key) {
        let resolvedServiceKey = '';
        const cleanTargetUrl = normalizeSupabaseUrl(data.supabase_url);

        if (env.serviceRoleKey) {
          try {
            const { data: sec } = await rootClient
              .from('school_system_db_secrets')
              .select('encrypted_service_role_key')
              .eq('id', 1)
              .maybeSingle();
            if (sec?.encrypted_service_role_key) {
              resolvedServiceKey = decryptSecret(sec.encrypted_service_role_key);
            }
          } catch {
            // Optional secrets table may not exist yet
          }
        }

        if (!resolvedServiceKey && cleanTargetUrl === env.url) {
          resolvedServiceKey = env.serviceRoleKey;
        }
        if (!resolvedServiceKey) {
          const local = readLocalOverride();
          if (local && local.url === cleanTargetUrl && local.serviceRoleKey) {
            resolvedServiceKey = local.serviceRoleKey;
          }
        }

        const resolved: InternalDbConfig = {
          projectName: data.project_name || 'Active Supabase Project',
          environmentLabel: data.environment_label || 'Production',
          url: cleanTargetUrl,
          anonKey: String(data.supabase_anon_key).trim(),
          serviceRoleKey: resolvedServiceKey,
          isDefault: Boolean(data.is_default),
          version: Number(data.version) || 1,
          switchedBy: data.switched_by || 'Super Admin',
          switchedAt: data.switched_at || new Date().toISOString(),
          notes: data.notes || '',
          history: Array.isArray(data.history) ? data.history : [],
          source: 'bootstrap-db',
        };

        globalForDb.__apsimsDbConfigCache = { config: resolved, fetchedAt: now };
        return resolved;
      }
    }
  } catch {
    // Fallback cleanly to local override or env default
  }

  // 2. Check local writable override file (local Node dev / self-hosted Windows/Linux)
  const local = readLocalOverride();
  if (local) {
    globalForDb.__apsimsDbConfigCache = { config: local, fetchedAt: now };
    return local;
  }

  // 3. Fallback to environment variables
  globalForDb.__apsimsDbConfigCache = { config: fallback, fetchedAt: now };
  return fallback;
}

export function sanitizePublicDbConfig(cfg: InternalDbConfig): PublicDbConfig {
  return {
    projectName: cfg.projectName,
    environmentLabel: cfg.environmentLabel,
    url: cfg.url,
    anonKey: cfg.anonKey,
    isDefault: cfg.isDefault,
    version: cfg.version,
    switchedBy: cfg.switchedBy,
    switchedAt: cfg.switchedAt,
    notes: cfg.notes,
    history: cfg.history.slice(0, 12),
    source: cfg.source,
  };
}

/**
 * Create a fresh or pooled Supabase client pointed at the currently active database.
 * NEVER uses static compile-time URLs when a database switch is active.
 */
export async function getActiveServerSupabase(
  preferServiceRole = false
): Promise<SupabaseClient<any, 'public', any>> {
  const cfg = await getActiveDbConfig();
  const key = preferServiceRole && cfg.serviceRoleKey ? cfg.serviceRoleKey : cfg.anonKey;
  if (!cfg.url || !key) {
    throw new Error('No active Supabase URL or key configured');
  }
  const cacheKey = `active:${cfg.url}:${key.slice(-12)}:${preferServiceRole ? 'srv' : 'anon'}`;
  const cached = globalForDb.__apsimsServerClients?.get(cacheKey);
  if (cached) return cached;

  const client = createClient<any>(cfg.url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  globalForDb.__apsimsServerClients?.set(cacheKey, client);
  return client;
}

/**
 * Persist a database switch into:
 *  - Root bootstrap DB (`school_system_db_config` + `school_system_db_secrets`)
 *  - Local `.apsims-db-config.json` + encrypted `.apsims-db-secrets.enc` (if writable)
 *  - `.env.local` (if writable locally so restarts keep env aligned)
 */
export async function persistActiveDbSwitch(input: DbSwitchInput): Promise<{
  ok: boolean;
  config: PublicDbConfig;
  persistedToBootstrapDb: boolean;
  persistedToLocalFile: boolean;
  persistedToEnvLocal: boolean;
  warnings: string[];
}> {
  const validationErr = validateSupabaseCredentials(input.url, input.anonKey);
  if (validationErr) {
    throw new Error(validationErr);
  }

  const cleanUrl = normalizeSupabaseUrl(input.url);
  const cleanAnon = input.anonKey.trim();
  const cleanService = (input.serviceRoleKey || '').trim();
  const current = await getActiveDbConfig(true);
  const nowIso = new Date().toISOString();
  const nextVersion = (current.version || 0) + 1;

  const previousEntry: DbHistoryEntry | null =
    current.url && current.anonKey && current.url !== cleanUrl
      ? {
          projectName: current.projectName,
          environmentLabel: current.environmentLabel,
          url: current.url,
          anonKey: current.anonKey,
          switchedBy: current.switchedBy,
          switchedAt: current.switchedAt || nowIso,
          notes: current.notes,
        }
      : null;

  const updatedHistory: DbHistoryEntry[] = [
    ...(previousEntry ? [previousEntry] : []),
    ...(current.history || []).filter((h) => h.url !== cleanUrl),
  ].slice(0, 12);

  const warnings: string[] = [];
  let persistedToBootstrapDb = false;
  let persistedToLocalFile = false;
  let persistedToEnvLocal = false;

  const env = getRootEnvConfig();
  const rootWriteKey = (input.rootServiceRoleKeyOverride || env.serviceRoleKey || '').trim();

  // 1. Write to Root Bootstrap DB so serverless Vercel & APK read the new project immediately
  if (env.url && (rootWriteKey || env.anonKey)) {
    try {
      const rootWriteClient = createClient<any>(env.url, rootWriteKey || env.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const { error: cfgErr } = await rootWriteClient
        .from('school_system_db_config')
        .upsert(
          {
            id: 1,
            project_name: input.projectName.trim() || 'Switched Supabase Project',
            environment_label: (input.environmentLabel || 'Production').trim(),
            supabase_url: cleanUrl,
            supabase_anon_key: cleanAnon,
            is_default: Boolean(input.isDefault),
            version: nextVersion,
            switched_by: input.switchedBy,
            switched_at: nowIso,
            notes: input.notes || '',
            history: updatedHistory,
            updated_at: nowIso,
          },
          { onConflict: 'id' }
        );

      if (cfgErr) {
        warnings.push(`Bootstrap DB config table write warning: ${cfgErr.message}`);
      } else {
        persistedToBootstrapDb = true;
      }

      if (persistedToBootstrapDb && cleanService && rootWriteKey) {
        const encrypted = encryptSecret(cleanService);
        if (encrypted) {
          await rootWriteClient.from('school_system_db_secrets').upsert(
            {
              id: 1,
              encrypted_service_role_key: encrypted,
              updated_by: input.switchedBy,
              updated_at: nowIso,
            },
            { onConflict: 'id' }
          );
        }
      }

      await rootWriteClient.from('school_system_db_audit').insert({
        action_type: input.isDefault ? 'ROLLBACK' : 'SWITCH',
        actor: input.switchedBy,
        source_url: current.url,
        target_url: cleanUrl,
        status: persistedToBootstrapDb ? 'success' : 'warning',
        details: {
          projectName: input.projectName,
          version: nextVersion,
          notes: input.notes || '',
        },
      });
    } catch (err: any) {
      warnings.push(`Bootstrap DB write skipped: ${err?.message || 'Unknown error'}`);
    }
  }

  // 2. Write local override files (succeeds on localhost/VPS, safely skipped on read-only Vercel)
  try {
    const payload = {
      projectName: input.projectName.trim() || 'Switched Supabase Project',
      environmentLabel: (input.environmentLabel || 'Production').trim(),
      url: cleanUrl,
      anonKey: cleanAnon,
      isDefault: Boolean(input.isDefault),
      version: nextVersion,
      switchedBy: input.switchedBy,
      switchedAt: nowIso,
      notes: input.notes || '',
      history: updatedHistory,
    };
    fs.writeFileSync(LOCAL_CONFIG_PATH, JSON.stringify(payload, null, 2), 'utf8');
    if (cleanService) {
      fs.writeFileSync(LOCAL_SECRET_PATH, encryptSecret(cleanService), 'utf8');
    }
    persistedToLocalFile = true;
  } catch {
    // Expected on read-only Vercel serverless filesystem
  }

  // 3. Also update .env.local in place if it exists and filesystem is writable
  try {
    const envLocalPath = path.join(process.cwd(), '.env.local');
    if (fs.existsSync(envLocalPath)) {
      let envText = fs.readFileSync(envLocalPath, 'utf8');
      const upsertLine = (src: string, key: string, val: string) => {
        if (!val) return src;
        const re = new RegExp(`^${key}=.*$`, 'm');
        if (re.test(src)) return src.replace(re, `${key}=${val}`);
        return `${src.trimEnd()}\n${key}=${val}\n`;
      };
      // Only rewrite runtime public defaults when explicitly requested via env.local
      envText = upsertLine(envText, 'NEXT_PUBLIC_SUPABASE_URL', cleanUrl);
      envText = upsertLine(envText, 'NEXT_PUBLIC_SUPABASE_ANON_KEY', cleanAnon);
      if (cleanService) {
        envText = upsertLine(envText, 'SUPABASE_SERVICE_ROLE_KEY', cleanService);
      }
      fs.writeFileSync(envLocalPath, envText, 'utf8');
      persistedToEnvLocal = true;
    }
  } catch {
    // Expected on read-only filesystem
  }

  const nextInternal: InternalDbConfig = {
    projectName: input.projectName.trim() || 'Switched Supabase Project',
    environmentLabel: (input.environmentLabel || 'Production').trim(),
    url: cleanUrl,
    anonKey: cleanAnon,
    serviceRoleKey: cleanService || (cleanUrl === env.url ? env.serviceRoleKey : ''),
    isDefault: Boolean(input.isDefault),
    version: nextVersion,
    switchedBy: input.switchedBy,
    switchedAt: nowIso,
    notes: input.notes || '',
    history: updatedHistory,
    source: persistedToBootstrapDb ? 'bootstrap-db' : persistedToLocalFile ? 'local-override' : 'env-default',
  };

  globalForDb.__apsimsDbConfigCache = {
    config: nextInternal,
    fetchedAt: Date.now(),
  };

  if (!persistedToBootstrapDb && !persistedToLocalFile) {
    warnings.push(
      'Running on read-only filesystem and bootstrap table could not be written. Run migrations/system_db_routing.sql on your root Supabase project and set SUPABASE_SERVICE_ROLE_KEY (or supply Root Service Role Key) for global multi-device persistence.'
    );
  }

  return {
    ok: persistedToBootstrapDb || persistedToLocalFile,
    config: sanitizePublicDbConfig(nextInternal),
    persistedToBootstrapDb,
    persistedToLocalFile,
    persistedToEnvLocal,
    warnings,
  };
}

/** Allowed Super Admin roles (single source of truth across APIs; excludes principal/bursar/teacher) */
export const SUPER_ADMIN_ROLES = ['admin', 'super-admin', 'superadmin', 'super_admin', 'super admin'] as const;

export function isSuperAdminRole(role?: string | null): boolean {
  if (!role) return false;
  const norm = String(role).toLowerCase().replace(/[\s_-]+/g, '').trim();
  return norm === 'admin' || norm === 'superadmin';
}

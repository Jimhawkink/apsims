import fs from 'fs';
import path from 'path';
import {
  decryptSecret,
  encryptSecret,
  getActiveDbConfig,
  getRootEnvConfig,
  getRootSupabaseClient,
} from './db-routing';

/**
 * Super-Admin Environment Variables & Credentials Vault
 * ----------------------------------------------------------------------------
 * Zero plaintext exposure for secret keys:
 *  - Only Super Admin API routes call this module.
 *  - GET inspection returns ONLY { isSet, maskedHint, length, source, category }.
 *  - Raw secrets NEVER leave the server.
 *  - Supports Vercel REST API sync (/v10/projects/{id}/env?upsert=true)
 *    using an encrypted server-side vault or transient Super-Admin token.
 */

export type EnvCategoryId =
  | 'supabase'
  | 'security'
  | 'ai'
  | 'mpesa'
  | 'kcb_jenga'
  | 'comms'
  | 'email'
  | 'vercel';

export interface EnvVarSpec {
  key: string;
  label: string;
  category: EnvCategoryId;
  isSecret: boolean;
  isPublicClient?: boolean; // True for NEXT_PUBLIC_* vars that Vercel stores as plain/encrypted non-sensitive
  placeholder: string;
  description: string;
}

export interface EnvCategoryMeta {
  id: EnvCategoryId;
  label: string;
  subtitle: string;
}

export const ENV_CATEGORIES: readonly EnvCategoryMeta[] = [
  { id: 'supabase', label: 'Supabase Database & Auth', subtitle: 'Primary & switched Supabase project credentials' },
  { id: 'security', label: 'Security, Sessions & App URLs', subtitle: 'HMAC session secrets, OTP signing & domain routing' },
  { id: 'ai', label: 'AI & Exam Intelligence', subtitle: 'OpenAI & Anthropic keys for question generation & analytics' },
  { id: 'mpesa', label: 'M-Pesa Daraja Gateway', subtitle: 'Safaricom C2B, STK Push, consumer secret & passkey' },
  { id: 'kcb_jenga', label: 'KCB Buni & Equity Jenga', subtitle: 'Bank STK Push, API secrets, till & callback configuration' },
  { id: 'comms', label: "Africa's Talking SMS & WhatsApp", subtitle: 'Bulk SMS sender IDs & Meta WhatsApp Cloud credentials' },
  { id: 'email', label: 'Email, Resend & SMTP', subtitle: 'Automated receipts, report cards & parent reminders' },
  { id: 'vercel', label: 'Vercel Live Env Sync', subtitle: 'Project ID, Team ID & encrypted deployment token' },
];

export const APSIMS_ENV_CATALOG: readonly EnvVarSpec[] = [
  // Supabase
  { key: 'NEXT_PUBLIC_SUPABASE_URL', label: 'Supabase Project URL', category: 'supabase', isSecret: false, isPublicClient: true, placeholder: 'https://xxxx.supabase.co', description: 'Active Supabase API base URL' },
  { key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', label: 'Supabase Anon Key', category: 'supabase', isSecret: false, isPublicClient: true, placeholder: 'eyJhbGciOiJIUzI1NiIs...', description: 'Public Supabase anon/publishable key' },
  { key: 'SUPABASE_SERVICE_ROLE_KEY', label: 'Supabase Service Role Key', category: 'supabase', isSecret: true, placeholder: 'eyJhbGciOiJIUzI1NiIs...', description: 'Privileged server key (NEVER exposed to browser)' },
  { key: 'DEFAULT_TENANT_ID', label: 'Default Tenant ID', category: 'supabase', isSecret: false, placeholder: 'default', description: 'Optional multi-tenant identifier fallback' },

  // Security & App
  { key: 'SESSION_SECRET', label: 'Session Signing Secret (HMAC-256)', category: 'security', isSecret: true, placeholder: '64-char random hex secret', description: 'Signs web login cookies & vault encryption keys' },
  { key: 'OTP_SECRET', label: 'Admission OTP Secret', category: 'security', isSecret: true, placeholder: 'Random OTP signing key', description: 'Signs admission & reset OTP verification codes' },
  { key: 'NEXT_PUBLIC_APP_NAME', label: 'Application Display Name', category: 'security', isSecret: false, isPublicClient: true, placeholder: 'APSIMS Ultra', description: 'Public web title & header branding' },
  { key: 'NEXT_PUBLIC_APP_URL', label: 'Primary App URL', category: 'security', isSecret: false, isPublicClient: true, placeholder: 'https://apsims.vercel.app', description: 'Used for APK discovery, callbacks & canonical links' },
  { key: 'NEXT_PUBLIC_BASE_URL', label: 'Alternate Base URL', category: 'security', isSecret: false, isPublicClient: true, placeholder: 'https://apsims.vercel.app', description: 'Payment & link generation base URL' },

  // AI
  { key: 'OPENAI_API_KEY', label: 'OpenAI API Key', category: 'ai', isSecret: true, placeholder: 'sk-proj-...', description: 'Powers AI question generation, comments & Swahili SMS' },
  { key: 'ANTHROPIC_API_KEY', label: 'Anthropic Claude API Key', category: 'ai', isSecret: true, placeholder: 'sk-ant-...', description: 'Powers academic reports & fallback AI generation' },

  // M-Pesa
  { key: 'MPESA_ENV', label: 'M-Pesa Environment', category: 'mpesa', isSecret: false, placeholder: 'production', description: 'production or sandbox' },
  { key: 'MPESA_ACCOUNT_TYPE', label: 'M-Pesa Account Type', category: 'mpesa', isSecret: false, placeholder: 'Paybill', description: 'Paybill or TillNumber' },
  { key: 'MPESA_SHORTCODE', label: 'M-Pesa Paybill / Shortcode', category: 'mpesa', isSecret: false, placeholder: '174379', description: 'Business shortcode for STK & C2B' },
  { key: 'MPESA_TILL_NUMBER', label: 'M-Pesa Till Number', category: 'mpesa', isSecret: false, placeholder: '123456', description: 'Optional Buy Goods till number' },
  { key: 'MPESA_CONSUMER_KEY', label: 'M-Pesa Consumer Key', category: 'mpesa', isSecret: true, placeholder: 'Daraja consumer key', description: 'Safaricom Daraja OAuth consumer key' },
  { key: 'MPESA_CONSUMER_SECRET', label: 'M-Pesa Consumer Secret', category: 'mpesa', isSecret: true, placeholder: 'Daraja consumer secret', description: 'Safaricom Daraja OAuth consumer secret' },
  { key: 'MPESA_PASSKEY', label: 'M-Pesa Lipa Na M-Pesa Passkey', category: 'mpesa', isSecret: true, placeholder: 'Daraja STK passkey', description: 'Secret STK push password generator key' },
  { key: 'MPESA_CALLBACK_URL', label: 'M-Pesa Callback URL', category: 'mpesa', isSecret: false, placeholder: 'https://apsims.vercel.app/api/mpesa/callback', description: 'Public HTTPS callback URL' },

  // KCB & Jenga
  { key: 'KCB_ENV', label: 'KCB Buni Environment', category: 'kcb_jenga', isSecret: false, placeholder: 'production', description: 'production or sandbox' },
  { key: 'KCB_CONSUMER_KEY', label: 'KCB Consumer Key', category: 'kcb_jenga', isSecret: true, placeholder: 'KCB Buni key', description: 'KCB OAuth client key' },
  { key: 'KCB_CONSUMER_SECRET', label: 'KCB Consumer Secret', category: 'kcb_jenga', isSecret: true, placeholder: 'KCB Buni secret', description: 'KCB OAuth client secret' },
  { key: 'KCB_API_KEY', label: 'KCB API Key', category: 'kcb_jenga', isSecret: true, placeholder: 'Optional KCB API key', description: 'Legacy/alt KCB Buni API key' },
  { key: 'KCB_API_SECRET', label: 'KCB API Secret', category: 'kcb_jenga', isSecret: true, placeholder: 'Optional KCB API secret', description: 'Legacy/alt KCB Buni API secret' },
  { key: 'KCB_PASS_KEY', label: 'KCB STK Passkey', category: 'kcb_jenga', isSecret: true, placeholder: 'KCB passkey', description: 'KCB STK request signing key' },
  { key: 'KCB_MERCHANT_ID', label: 'KCB Merchant / Till ID', category: 'kcb_jenga', isSecret: false, placeholder: '800xxxx', description: 'KCB Merchant Code / Till' },
  { key: 'KCB_ACCOUNT_NUMBER', label: 'KCB School Account No.', category: 'kcb_jenga', isSecret: false, placeholder: '110xxxxxxx', description: 'Target settlement account number' },
  { key: 'KCB_ROUTE_CODE', label: 'KCB Route Code', category: 'kcb_jenga', isSecret: false, placeholder: '207', description: 'Buni payout route code' },
  { key: 'KCB_TOKEN_URL', label: 'KCB OAuth Token URL', category: 'kcb_jenga', isSecret: false, placeholder: 'https://uat.buni.kcbgroup.com/token', description: 'KCB Buni token endpoint' },
  { key: 'KCB_STK_URL', label: 'KCB STK Endpoint URL', category: 'kcb_jenga', isSecret: false, placeholder: 'https://uat.buni.kcbgroup.com/...', description: 'KCB Buni STK push endpoint' },
  { key: 'KCB_CALLBACK_URL', label: 'KCB Callback URL', category: 'kcb_jenga', isSecret: false, placeholder: 'https://apsims.vercel.app/api/payments/kcb-callback', description: 'Webhook URL for KCB payments' },
  { key: 'JENGA_ENV', label: 'Equity Jenga Environment', category: 'kcb_jenga', isSecret: false, placeholder: 'production', description: 'production or sandbox' },
  { key: 'JENGA_CLIENT_ID', label: 'Jenga Client ID', category: 'kcb_jenga', isSecret: true, placeholder: 'Jenga merchant code/client id', description: 'Equity Jenga API client ID' },
  { key: 'JENGA_CLIENT_SECRET', label: 'Jenga Client Secret', category: 'kcb_jenga', isSecret: true, placeholder: 'Jenga API secret', description: 'Equity Jenga API secret' },
  { key: 'JENGA_PARTNER_ID', label: 'Jenga Partner / Consumer Key', category: 'kcb_jenga', isSecret: true, placeholder: 'Jenga partner id', description: 'Equity Jenga partner API identifier' },

  // Comms
  { key: 'AT_USERNAME', label: "Africa's Talking Username", category: 'comms', isSecret: false, placeholder: 'sandbox or live username', description: "Africa's Talking app username" },
  { key: 'AT_API_KEY', label: "Africa's Talking API Key", category: 'comms', isSecret: true, placeholder: 'atsk_...', description: "Africa's Talking bulk SMS secret key" },
  { key: 'AT_SENDER_ID', label: "Africa's Talking Sender ID", category: 'comms', isSecret: false, placeholder: 'APSIMS', description: 'Registered Alphanumeric Sender ID' },
  { key: 'WHATSAPP_PHONE_NUMBER_ID', label: 'WhatsApp Phone Number ID', category: 'comms', isSecret: false, placeholder: '104xxxxxxxx', description: 'Meta WhatsApp Business Phone ID' },
  { key: 'WHATSAPP_PHONE_ID', label: 'WhatsApp Phone ID (Fallback)', category: 'comms', isSecret: false, placeholder: '104xxxxxxxx', description: 'Optional alias phone ID' },
  { key: 'WHATSAPP_ACCESS_TOKEN', label: 'WhatsApp Cloud Access Token', category: 'comms', isSecret: true, placeholder: 'EAAG...', description: 'Meta WhatsApp permanent system token' },
  { key: 'WHATSAPP_TOKEN', label: 'WhatsApp Token (Fallback)', category: 'comms', isSecret: true, placeholder: 'EAAG...', description: 'Optional fallback WhatsApp token' },
  { key: 'WHATSAPP_APP_SECRET', label: 'WhatsApp App Secret', category: 'comms', isSecret: true, placeholder: 'Meta app secret', description: 'Webhook X-Hub-Signature validation secret' },
  { key: 'WHATSAPP_VERIFY_TOKEN', label: 'WhatsApp Webhook Verify Token', category: 'comms', isSecret: true, placeholder: 'Custom verify token', description: 'Webhook handshake token' },

  // Email
  { key: 'RESEND_API_KEY', label: 'Resend API Key', category: 'email', isSecret: true, placeholder: 're_...', description: 'Primary transactional email delivery key' },
  { key: 'RESEND_DOMAIN', label: 'Resend Verified Domain', category: 'email', isSecret: false, placeholder: 'mail.school.ac.ke', description: 'Verified sender domain on Resend' },
  { key: 'SMTP_HOST', label: 'SMTP Server Host', category: 'email', isSecret: false, placeholder: 'smtp.gmail.com', description: 'Fallback SMTP hostname' },
  { key: 'SMTP_PORT', label: 'SMTP Server Port', category: 'email', isSecret: false, placeholder: '465', description: 'SMTP TLS/SSL port (465 or 587)' },
  { key: 'SMTP_USER', label: 'SMTP Username', category: 'email', isSecret: false, placeholder: 'alerts@school.ac.ke', description: 'SMTP login email / username' },
  { key: 'SMTP_PASS', label: 'SMTP Password / App Password', category: 'email', isSecret: true, placeholder: 'App-specific password', description: 'Secret SMTP authentication password' },
  { key: 'SMTP_FROM_EMAIL', label: 'Default From Email', category: 'email', isSecret: false, placeholder: 'noreply@school.ac.ke', description: 'Outbound sender email address' },
  { key: 'SMTP_FROM_NAME', label: 'Default From Name', category: 'email', isSecret: false, placeholder: 'APSIMS School Portal', description: 'Outbound sender display name' },

  // Vercel sync meta
  { key: 'VERCEL_PROJECT_ID', label: 'Vercel Project ID or Name', category: 'vercel', isSecret: false, placeholder: 'apsims or prj_xxxx', description: 'Target Vercel project identifier for live env push' },
  { key: 'VERCEL_TEAM_ID', label: 'Vercel Team / Scope ID (Optional)', category: 'vercel', isSecret: false, placeholder: 'team_xxxx (leave blank for Hobby)', description: 'Only needed for Vercel Pro/Team projects' },
  { key: 'VERCEL_TOKEN', label: 'Vercel Personal Access Token', category: 'vercel', isSecret: true, placeholder: 'vcp_... / Vercel bearer token', description: 'Stored AES-256-GCM encrypted in vault ONLY (never synced back to browser)' },
];

const SPEC_MAP = new Map<string, EnvVarSpec>(APSIMS_ENV_CATALOG.map((s) => [s.key, s]));
const LOCAL_VAULT_PATH = path.join(process.cwd(), '.apsims-env-vault.enc.json');

export function maskSecretValue(raw: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  if (clean.length <= 6) return '••••••';
  return `••••••${clean.slice(-4)}`;
}

interface StoredVaultRecord {
  env_key: string;
  encrypted_value: string;
  plain_value: string;
  masked_hint: string;
  vercel_synced?: boolean;
  vercel_synced_at?: string | null;
  updated_by?: string;
  updated_at?: string;
}

function readLocalVaultMap(): Record<string, StoredVaultRecord> {
  try {
    if (!fs.existsSync(LOCAL_VAULT_PATH)) return {};
    return JSON.parse(fs.readFileSync(LOCAL_VAULT_PATH, 'utf8')) || {};
  } catch {
    return {};
  }
}

function writeLocalVaultMap(map: Record<string, StoredVaultRecord>): boolean {
  try {
    fs.writeFileSync(LOCAL_VAULT_PATH, JSON.stringify(map, null, 2), 'utf8');
    return true;
  } catch {
    return false;
  }
}

async function readBootstrapVaultRows(): Promise<Record<string, StoredVaultRecord>> {
  const out: Record<string, StoredVaultRecord> = {};
  try {
    const env = getRootEnvConfig();
    if (!env.serviceRoleKey) return out;
    const root = getRootSupabaseClient(true);
    if (!root) return out;
    const { data, error } = await root
      .from('school_system_env_vault')
      .select('env_key, encrypted_value, plain_value, masked_hint, vercel_synced, vercel_synced_at, updated_by, updated_at');
    if (error || !Array.isArray(data)) return out;
    for (const row of data) {
      if (row?.env_key) out[row.env_key] = row;
    }
  } catch {
    // Vault table may not be initialized yet
  }
  return out;
}

export interface SafeEnvStatusRow {
  key: string;
  label: string;
  category: EnvCategoryId;
  isSecret: boolean;
  isPublicClient: boolean;
  placeholder: string;
  description: string;
  configured: boolean;
  /** ONLY populated for non-secret keys (e.g. URLs, Sender IDs); empty string for secrets */
  safeValue: string;
  /** Masked preview like '••••••abcd' for secrets or short preview */
  maskedHint: string;
  length: number;
  source: 'vault+env' | 'vault' | 'env' | 'unset';
  vercelSynced: boolean;
  vercelSyncedAt: string | null;
  updatedBy: string;
  updatedAt: string | null;
}

/**
 * Returns strictly SAFE status view of all APSIMS env variables.
 * NEVER exposes raw secret values to client UI or JSON payload.
 */
export async function getMaskedEnvInventory(): Promise<SafeEnvStatusRow[]> {
  const [dbVault, activeDb] = await Promise.all([
    readBootstrapVaultRows(),
    getActiveDbConfig().catch(() => null),
  ]);
  const localVault = readLocalVaultMap();

  return APSIMS_ENV_CATALOG.map((spec) => {
    const dbRow = dbVault[spec.key];
    const localRow = localVault[spec.key];
    const vaultRow = dbRow || localRow;

    let envVal = (process.env[spec.key] || '').trim();
    // Reflect active switched DB for the 3 Supabase keys cleanly
    if (activeDb) {
      if (spec.key === 'NEXT_PUBLIC_SUPABASE_URL' && activeDb.url) envVal = activeDb.url;
      if (spec.key === 'NEXT_PUBLIC_SUPABASE_ANON_KEY' && activeDb.anonKey) envVal = activeDb.anonKey;
      if (spec.key === 'SUPABASE_SERVICE_ROLE_KEY' && activeDb.serviceRoleKey) envVal = activeDb.serviceRoleKey;
    }

    let vaultPlain = '';
    if (vaultRow) {
      if (spec.isSecret && vaultRow.encrypted_value) {
        vaultPlain = decryptSecret(vaultRow.encrypted_value);
      } else if (!spec.isSecret) {
        vaultPlain = (vaultRow.plain_value || '').trim();
      }
    }

    const effective = vaultPlain || envVal;
    const configured = Boolean(effective);

    let source: SafeEnvStatusRow['source'] = 'unset';
    if (vaultPlain && envVal) source = 'vault+env';
    else if (vaultPlain) source = 'vault';
    else if (envVal) source = 'env';

    const maskedHint = configured
      ? spec.isSecret
        ? (vaultRow?.masked_hint || maskSecretValue(effective))
        : effective.length > 48
        ? `${effective.slice(0, 22)}...${effective.slice(-8)}`
        : effective
      : '';

    return {
      key: spec.key,
      label: spec.label,
      category: spec.category,
      isSecret: spec.isSecret,
      isPublicClient: Boolean(spec.isPublicClient),
      placeholder: spec.placeholder,
      description: spec.description,
      configured,
      safeValue: spec.isSecret ? '' : effective,
      maskedHint,
      length: effective.length,
      source,
      vercelSynced: Boolean(vaultRow?.vercel_synced),
      vercelSyncedAt: vaultRow?.vercel_synced_at || null,
      updatedBy: vaultRow?.updated_by || (envVal ? 'Vercel / .env' : ''),
      updatedAt: vaultRow?.updated_at || null,
    };
  });
}

/**
 * Server-only helper to resolve a secret credential at runtime (vault -> local vault -> process.env)
 */
export async function resolveServerCredential(key: string): Promise<string> {
  const spec = SPEC_MAP.get(key);
  const localVault = readLocalVaultMap();
  const dbVault = await readBootstrapVaultRows();
  const row = dbVault[key] || localVault[key];
  if (row) {
    if (spec?.isSecret !== false && row.encrypted_value) {
      const dec = decryptSecret(row.encrypted_value);
      if (dec) return dec;
    }
    if (row.plain_value) return row.plain_value;
  }
  return (process.env[key] || '').trim();
}

export async function saveEnvUpdates(
  updates: Record<string, string>,
  actor: string,
  options?: {
    syncToVercel?: boolean;
    vercelTokenOverride?: string;
    vercelProjectId?: string;
    vercelTeamId?: string;
    vercelTargets?: Array<'production' | 'preview' | 'development'>;
    writeLocalEnv?: boolean;
    clearKeys?: string[];
  }
): Promise<{
  savedKeys: string[];
  clearedKeys: string[];
  persistedToVaultDb: boolean;
  persistedToLocalVault: boolean;
  persistedToEnvLocal: boolean;
  vercelSync: {
    attempted: boolean;
    ok: boolean;
    syncedCount: number;
    failed: Array<{ key: string; error: string }>;
    message: string;
  };
}> {
  const nowIso = new Date().toISOString();
  const localVault = readLocalVaultMap();
  const clearSet = new Set(options?.clearKeys || []);
  const savedKeys: string[] = [];
  const clearedKeys: string[] = [];
  const rowsToDb: any[] = [];
  const plaintextForSync: Record<string, string> = {};

  for (const key of clearSet) {
    if (!SPEC_MAP.has(key)) continue;
    delete localVault[key];
    clearedKeys.push(key);
  }

  for (const [key, rawVal] of Object.entries(updates || {})) {
    const spec = SPEC_MAP.get(key);
    if (!spec) continue;
    const val = (rawVal ?? '').trim();
    if (!val) continue; // Blank means keep existing secret untouched

    savedKeys.push(key);
    plaintextForSync[key] = val;

    const record: StoredVaultRecord = {
      env_key: key,
      encrypted_value: spec.isSecret ? encryptSecret(val) : '',
      plain_value: spec.isSecret ? '' : val,
      masked_hint: spec.isSecret ? maskSecretValue(val) : val.slice(0, 40),
      vercel_synced: false,
      vercel_synced_at: null,
      updated_by: actor,
      updated_at: nowIso,
    };

    localVault[key] = record;
    rowsToDb.push({
      env_key: key,
      category: spec.category,
      is_secret: spec.isSecret,
      encrypted_value: record.encrypted_value,
      plain_value: record.plain_value,
      masked_hint: record.masked_hint,
      updated_by: actor,
      updated_at: nowIso,
    });
  }

  const persistedToLocalVault = writeLocalVaultMap(localVault);

  // Persist to Bootstrap DB encrypted vault when service_role is available
  let persistedToVaultDb = false;
  const env = getRootEnvConfig();
  const rootClient = env.serviceRoleKey ? getRootSupabaseClient(true) : null;
  if (rootClient) {
    try {
      if (clearedKeys.length > 0) {
        await rootClient.from('school_system_env_vault').delete().in('env_key', clearedKeys);
      }
      if (rowsToDb.length > 0) {
        const { error } = await rootClient
          .from('school_system_env_vault')
          .upsert(rowsToDb, { onConflict: 'env_key' });
        if (!error) persistedToVaultDb = true;
      } else if (clearedKeys.length > 0) {
        persistedToVaultDb = true;
      }
    } catch {
      persistedToVaultDb = false;
    }
  }

  // Optionally update local .env.local if writable
  let persistedToEnvLocal = false;
  if (options?.writeLocalEnv !== false) {
    try {
      const envLocalPath = path.join(process.cwd(), '.env.local');
      if (fs.existsSync(envLocalPath) && Object.keys(plaintextForSync).length > 0) {
        let envText = fs.readFileSync(envLocalPath, 'utf8');
        for (const [k, v] of Object.entries(plaintextForSync)) {
          if (k === 'VERCEL_TOKEN') continue; // Never write personal Vercel token to repo .env.local
          const safeVal = v.includes('\n') ? `"${v.replace(/\n/g, '\\n')}"` : v;
          const re = new RegExp(`^${k}=.*$`, 'm');
          if (re.test(envText)) envText = envText.replace(re, `${k}=${safeVal}`);
          else envText = `${envText.trimEnd()}\n${k}=${safeVal}\n`;
        }
        fs.writeFileSync(envLocalPath, envText, 'utf8');
        persistedToEnvLocal = true;
      }
    } catch {
      persistedToEnvLocal = false;
    }
  }

  // Optional Vercel REST API Live Env Push
  const vercelSync = {
    attempted: false,
    ok: false,
    syncedCount: 0,
    failed: [] as Array<{ key: string; error: string }>,
    message: 'Vercel push not requested',
  };

  if (options?.syncToVercel) {
    vercelSync.attempted = true;
    const token = (options.vercelTokenOverride || (await resolveServerCredential('VERCEL_TOKEN')) || '').trim();
    const projectId = (options.vercelProjectId || (await resolveServerCredential('VERCEL_PROJECT_ID')) || 'apsims').trim();
    const teamId = (options.vercelTeamId || (await resolveServerCredential('VERCEL_TEAM_ID')) || '').trim();
    const targets = options.vercelTargets?.length ? options.vercelTargets : ['production', 'preview'];

    if (!token) {
      vercelSync.message = 'Vercel Personal Access Token is required to sync environment variables to Vercel.';
    } else if (!projectId) {
      vercelSync.message = 'Vercel Project ID or Name is required.';
    } else {
      const qs = new URLSearchParams({ upsert: 'true' });
      if (teamId) qs.set('teamId', teamId);
      const endpoint = `https://api.vercel.com/v10/projects/${encodeURIComponent(projectId)}/env?${qs.toString()}`;

      const entriesToPush = Object.entries(plaintextForSync).filter(
        ([k]) => k !== 'VERCEL_TOKEN' && k !== 'VERCEL_PROJECT_ID' && k !== 'VERCEL_TEAM_ID'
      );

      for (const [k, v] of entriesToPush) {
        const spec = SPEC_MAP.get(k);
        const envType = spec?.isPublicClient ? 'plain' : 'encrypted';
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              key: k,
              value: v,
              target: targets,
              type: envType,
              comment: `Updated via APSIMS Super Admin Vault by ${actor}`,
            }),
          });

          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            vercelSync.failed.push({
              key: k,
              error: errJson?.error?.message || `HTTP ${res.status}`,
            });
          } else {
            vercelSync.syncedCount += 1;
            if (localVault[k]) {
              localVault[k].vercel_synced = true;
              localVault[k].vercel_synced_at = nowIso;
            }
            if (rootClient) {
              await rootClient
                .from('school_system_env_vault')
                .update({ vercel_synced: true, vercel_synced_at: nowIso })
                .eq('env_key', k);
            }
          }
        } catch (err: any) {
          vercelSync.failed.push({ key: k, error: err?.message || 'Network error' });
        }
      }

      writeLocalVaultMap(localVault);
      vercelSync.ok = vercelSync.failed.length === 0 && vercelSync.syncedCount > 0;
      vercelSync.message =
        entriesToPush.length === 0
          ? 'No updated keys to push (only Vercel meta keys changed).'
          : vercelSync.failed.length === 0
          ? `Successfully synced ${vercelSync.syncedCount} environment variable(s) to Vercel (${targets.join(', ')}). Trigger a redeploy for compile-time NEXT_PUBLIC_* changes to bake.`
          : `Synced ${vercelSync.syncedCount} key(s), ${vercelSync.failed.length} failed.`;
    }
  }

  return {
    savedKeys,
    clearedKeys,
    persistedToVaultDb,
    persistedToLocalVault,
    persistedToEnvLocal,
    vercelSync,
  };
}

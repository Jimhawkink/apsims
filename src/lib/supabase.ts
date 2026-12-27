import { createClient, SupabaseClient } from '@supabase/supabase-js';

// ── Build-safe no-op client ──────────────────────────────────────────────────
function createNoopProxy(): any {
  const noop: any = new Proxy(
    () => Promise.resolve({ data: null, error: null }),
    {
      get: (_t, _p) => noop,
      apply: (_t, _th, args) => {
        const last = args[args.length - 1];
        if (typeof last === 'function') last(null, null);
        return {
          ...noop,
          then: (res: any) => Promise.resolve({ data: null, error: null }).then(res),
          select: () => noop,
          insert: () => noop,
          update: () => noop,
          delete: () => noop,
          eq:     () => noop,
          neq:    () => noop,
          single: () => Promise.resolve({ data: null, error: null }),
          order:  () => noop,
          limit:  () => noop,
          data:   null,
          error:  null,
        };
      },
    }
  );
  return noop;
}

// ══════════════════════════════════════════════════════════════════════════════
// School section override — used by primary-specific pages only.
// Shared pages (students, fees, attendance, etc.) do NOT filter by section
// at the DB level. They work for ALL users as-is.
//
// Primary differentiation happens at:
//  1. Sidebar menu (layout.tsx filterMenuGroups)
//  2. Primary-specific pages (/dashboard/primary/*)
//  3. Settings page (school_details section='primary' row)
// ══════════════════════════════════════════════════════════════════════════════
let _sectionOverride: 'primary' | 'secondary' | 'both' | null = null;

export function setSchoolSectionOverride(section: 'primary' | 'secondary' | 'both') {
  _sectionOverride = section;
}

export function clearSchoolSectionOverride() {
  _sectionOverride = null;
}

export function getSchoolSection(): 'primary' | 'secondary' | 'both' {
  if (_sectionOverride !== null) return _sectionOverride;
  if (typeof window === 'undefined') return 'both';
  try {
    const stored = localStorage.getItem('school_user');
    if (!stored) return 'both';
    const user = JSON.parse(stored);
    const s = user?.school_section;
    if (s === 'primary')   return 'primary';
    if (s === 'secondary') return 'secondary';
    return 'both';
  } catch {
    return 'both';
  }
}

const DEFAULT_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const DEFAULT_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const RUNTIME_DB_STORAGE_KEY = 'apsims_active_db_config';

export interface ClientRuntimeDbConfig {
  url: string;
  anonKey: string;
  projectName?: string;
  version?: number;
  switchedAt?: string;
}

let activeUrl = DEFAULT_SUPABASE_URL;
let activeAnonKey = DEFAULT_SUPABASE_ANON_KEY;
let _supabase: SupabaseClient<any, 'public', any> | null = null;
let _bootstrappedPromise: Promise<ClientRuntimeDbConfig | null> | null = null;

function readBrowserStoredDbConfig(): ClientRuntimeDbConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(RUNTIME_DB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.url && parsed?.anonKey) {
      return {
        url: String(parsed.url).trim().replace(/\/+$/, ''),
        anonKey: String(parsed.anonKey).trim(),
        projectName: parsed.projectName,
        version: Number(parsed.version) || 1,
        switchedAt: parsed.switchedAt,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function getRuntimeSupabaseConfig(): ClientRuntimeDbConfig {
  if (typeof window !== 'undefined') {
    const stored = readBrowserStoredDbConfig();
    if (stored?.url && stored?.anonKey && (stored.url !== activeUrl || stored.anonKey !== activeAnonKey)) {
      activeUrl = stored.url;
      activeAnonKey = stored.anonKey;
      _supabase = null;
    }
  }
  return {
    url: activeUrl || DEFAULT_SUPABASE_URL,
    anonKey: activeAnonKey || DEFAULT_SUPABASE_ANON_KEY,
  };
}

export function setRuntimeSupabaseConfig(
  cfg: ClientRuntimeDbConfig | null,
  persist = true
): void {
  const nextUrl = (cfg?.url || DEFAULT_SUPABASE_URL).trim().replace(/\/+$/, '');
  const nextKey = (cfg?.anonKey || DEFAULT_SUPABASE_ANON_KEY).trim();
  const changed = nextUrl !== activeUrl || nextKey !== activeAnonKey;
  activeUrl = nextUrl;
  activeAnonKey = nextKey;
  if (changed) {
    _supabase = null;
  }
  if (typeof window !== 'undefined' && persist) {
    try {
      if (!cfg || (nextUrl === DEFAULT_SUPABASE_URL.replace(/\/+$/, '') && nextKey === DEFAULT_SUPABASE_ANON_KEY)) {
        window.localStorage.removeItem(RUNTIME_DB_STORAGE_KEY);
      } else {
        window.localStorage.setItem(
          RUNTIME_DB_STORAGE_KEY,
          JSON.stringify({
            url: nextUrl,
            anonKey: nextKey,
            projectName: cfg.projectName || 'Switched Supabase Project',
            version: cfg.version || 1,
            switchedAt: cfg.switchedAt || new Date().toISOString(),
          })
        );
      }
    } catch {
      // Ignore storage quota errors
    }
  }
}

export async function bootstrapClientSupabaseFromServer(force = false): Promise<ClientRuntimeDbConfig | null> {
  if (typeof window === 'undefined') return null;
  if (!force && _bootstrappedPromise) return _bootstrappedPromise;
  _bootstrappedPromise = (async () => {
    try {
      const res = await fetch('/api/system/db-config', { cache: 'no-store' });
      if (!res.ok) return getRuntimeSupabaseConfig();
      const json = await res.json();
      if (json?.url && json?.anonKey) {
        const nextCfg: ClientRuntimeDbConfig = {
          url: String(json.url).trim().replace(/\/+$/, ''),
          anonKey: String(json.anonKey).trim(),
          projectName: json.projectName,
          version: Number(json.version) || 1,
          switchedAt: json.switchedAt,
        };
        setRuntimeSupabaseConfig(nextCfg, true);
        return nextCfg;
      }
    } catch {
      // Network offline or API unavailable - continue with stored/default client
    }
    return getRuntimeSupabaseConfig();
  })();
  return _bootstrappedPromise;
}

// ── Dynamic Proxy Supabase client ────────────────────────────────────────────
// Supports Super-Admin live switching between Supabase projects seamlessly!
// ────────────────────────────────────────────────────────────────────────────
export const supabase = new Proxy({} as SupabaseClient<any, 'public', any>, {
  get(_, prop) {
    const cfg = getRuntimeSupabaseConfig();
    if (!cfg.url || !cfg.anonKey) return createNoopProxy();
    if (!_supabase) {
      _supabase = createClient<any>(cfg.url, cfg.anonKey);
    }
    const val = (_supabase as any)[prop as string];
    return typeof val === 'function' ? val.bind(_supabase) : val;
  },
});

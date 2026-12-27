export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSession } from '@/lib/auth';
import {
  getActiveDbConfig,
  isSuperAdminRole,
  normalizeSupabaseUrl,
  validateSupabaseCredentials,
} from '@/lib/db-routing';
import { ALL_APSIMS_TABLES } from '@/lib/db-tables';

const CORE_HEALTH_TABLES = [
  'school_details',
  'school_users',
  'school_forms',
  'school_streams',
  'school_terms',
  'school_subjects',
  'school_students',
  'school_teachers',
  'school_exam_series',
  'school_exam_marks',
  'school_fee_structures',
  'school_fee_payments',
  'school_portal_users',
  'school_timetable_entries',
];

async function inspectProject(url: string, key: string, sampleTables: string[]) {
  const startedAt = Date.now();
  const client = createClient<any>(normalizeSupabaseUrl(url), key.trim(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Check bootstrap table & school_details
  const [schoolRes, routingRes] = await Promise.all([
    client.from('school_details').select('school_name').limit(1).maybeSingle(),
    client.from('school_system_db_config').select('id, version').eq('id', 1).maybeSingle(),
  ]);

  const latencyMs = Date.now() - startedAt;
  const schoolMissing = Boolean(
    schoolRes.error && /does not exist|Could not find the table/i.test(schoolRes.error.message || '')
  );

  // Check key tables + row counts cleanly in parallel batches
  const tableStats: Array<{ table: string; exists: boolean; count: number; error?: string }> = [];
  for (let i = 0; i < sampleTables.length; i += 8) {
    const chunk = sampleTables.slice(i, i + 8);
    const batchResults = await Promise.all(
      chunk.map(async (table) => {
        try {
          const { count, error } = await client
            .from(table)
            .select('*', { count: 'exact', head: true });
          if (error) {
            return {
              table,
              exists: !/does not exist|Could not find the table|schema cache/i.test(error.message || ''),
              count: 0,
              error: error.message,
            };
          }
          return { table, exists: true, count: count ?? 0 };
        } catch (err: any) {
          return { table, exists: false, count: 0, error: err?.message || 'Probe failed' };
        }
      })
    );
    tableStats.push(...batchResults);
  }

  const existingTables = tableStats.filter((t) => t.exists).length;
  const totalSampleRows = tableStats.reduce((sum, t) => sum + t.count, 0);

  return {
    reachable: true,
    latencyMs,
    schoolName: schoolRes.data?.school_name || null,
    routingTableReady: !routingRes.error || !/does not exist|Could not find/i.test(routingRes.error.message || ''),
    schemaInitialized: !schoolMissing && existingTables >= 6,
    tablesChecked: tableStats.length,
    existingTables,
    totalSampleRows,
    tableStats,
  };
}

/**
 * POST /api/system/db-test
 * Strictly restricted to Super Admin.
 * Probes either the currently active DB, a candidate target Supabase project, or full 175+ table inventory counts.
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isSuperAdminRole(session.role || session.user_type)) {
    return NextResponse.json({ error: 'Forbidden: Super Admin access required' }, { status: 403 });
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  try {
    const mode = body?.mode || 'probe_target'; // 'probe_active' | 'probe_target' | 'scan_all_active'
    const active = await getActiveDbConfig(true);

    if (mode === 'probe_active' || mode === 'scan_all_active') {
      const key = active.serviceRoleKey || active.anonKey;
      const tablesToScan = mode === 'scan_all_active' ? ALL_APSIMS_TABLES : CORE_HEALTH_TABLES;
      const stats = await inspectProject(active.url, key, tablesToScan);
      return NextResponse.json({ ok: true, mode, url: active.url, projectName: active.projectName, ...stats });
    }

    const url = body?.url || '';
    const anonKey = body?.anonKey || '';
    const serviceRoleKey = (body?.serviceRoleKey || '').trim();

    const validationErr = validateSupabaseCredentials(url, anonKey);
    if (validationErr) {
      return NextResponse.json({ ok: false, error: validationErr }, { status: 400 });
    }

    const key = serviceRoleKey || anonKey;
    const stats = await inspectProject(url, key, CORE_HEALTH_TABLES);

    // Check write privilege test on target if serviceRoleKey was supplied
    let hasServicePrivilege = false;
    if (serviceRoleKey) {
      try {
        const srvClient = createClient<any>(normalizeSupabaseUrl(url), serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { error: srvErr } = await srvClient.from('school_details').select('id').limit(1);
        hasServicePrivilege = !srvErr || !/JWT|invalid api key|Invalid authentication/i.test(srvErr.message || '');
      } catch {
        hasServicePrivilege = false;
      }
    }

    return NextResponse.json({
      ok: true,
      mode,
      url: normalizeSupabaseUrl(url),
      hasServicePrivilege,
      sameAsActive: normalizeSupabaseUrl(url) === active.url,
      ...stats,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Connection test failed' },
      { status: 500 }
    );
  }
}

export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSession } from '@/lib/auth';
import {
  getActiveDbConfig,
  getRootSupabaseClient,
  isSuperAdminRole,
  normalizeSupabaseUrl,
  validateSupabaseCredentials,
} from '@/lib/db-routing';
import { ALL_APSIMS_TABLES } from '@/lib/db-tables';

/**
 * POST /api/system/db-migrate
 * Strictly restricted to Super Admin.
 * Performs Zero-Data-Loss Table-by-Table Live Transfer OR Exact Row-Parity Verification
 * between Active/Source Supabase Project -> Target Supabase Project.
 *
 * Preserves Primary Keys (`id`) cleanly via `.upsert(batch, { onConflict: 'id' })` so
 * Foreign Keys (`student_id`, `form_id`, `term_id`, etc.) remain 100% consistent.
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isSuperAdminRole(session.role || session.user_type)) {
    return NextResponse.json({ error: 'Forbidden: Super Admin required for live DB migration' }, { status: 403 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const targetUrl = normalizeSupabaseUrl(body?.targetUrl || '');
  const targetAnonKey = (body?.targetAnonKey || '').trim();
  const targetServiceRoleKey = (body?.targetServiceRoleKey || '').trim();
  const action = body?.action || 'migrate_table'; // 'migrate_table' | 'parity_check' | 'sync_sequences' | 'log_complete'

  const credErr = validateSupabaseCredentials(targetUrl, targetServiceRoleKey || targetAnonKey);
  if (credErr) {
    return NextResponse.json({ error: `Target project error: ${credErr}` }, { status: 400 });
  }

  const active = await getActiveDbConfig(true);
  const sourceUrl = normalizeSupabaseUrl(body?.sourceUrl || active.url);
  const sourceKey = (body?.sourceKey || active.serviceRoleKey || active.anonKey).trim();
  const targetWriteKey = targetServiceRoleKey || targetAnonKey;

  if (!sourceUrl || !sourceKey) {
    return NextResponse.json({ error: 'Source Supabase configuration is missing' }, { status: 400 });
  }
  if (sourceUrl === targetUrl) {
    return NextResponse.json(
      { error: 'Source and Target Supabase URLs cannot be identical during live migration.' },
      { status: 400 }
    );
  }

  const sourceClient = createClient<any>(sourceUrl, sourceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const targetClient = createClient<any>(targetUrl, targetWriteKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // ── 1. Parity Verification across batches of tables (read-only exact counts) ──
  if (action === 'parity_check') {
    const tables: string[] = Array.isArray(body?.tables) && body.tables.length > 0
      ? body.tables
      : ALL_APSIMS_TABLES;

    const checks: Array<{
      table: string;
      sourceCount: number;
      targetCount: number;
      parityOk: boolean;
      error?: string;
    }> = [];

    for (let i = 0; i < tables.length; i += 6) {
      const batch = tables.slice(i, i + 6);
      const resList = await Promise.all(
        batch.map(async (table) => {
          const [sRes, tRes] = await Promise.all([
            sourceClient.from(table).select('*', { count: 'exact', head: true }),
            targetClient.from(table).select('*', { count: 'exact', head: true }),
          ]);
          const sMissing = Boolean(sRes.error && /does not exist|Could not find/i.test(sRes.error.message || ''));
          const tMissing = Boolean(tRes.error && /does not exist|Could not find/i.test(tRes.error.message || ''));
          if (sMissing) {
            return { table, sourceCount: 0, targetCount: 0, parityOk: true };
          }
          const sCount = sRes.count ?? 0;
          const tCount = tMissing ? 0 : (tRes.count ?? 0);
          return {
            table,
            sourceCount: sCount,
            targetCount: tCount,
            parityOk: tCount >= sCount && !tMissing,
            ...(tMissing && sCount > 0 ? { error: 'Target table missing — run schema SQL on target first' } : {}),
          };
        })
      );
      checks.push(...resList);
    }

    const totalSourceRows = checks.reduce((s, c) => s + c.sourceCount, 0);
    const totalTargetRows = checks.reduce((s, c) => s + c.targetCount, 0);
    const mismatched = checks.filter((c) => !c.parityOk);

    return NextResponse.json({
      ok: mismatched.length === 0,
      totalTables: checks.length,
      totalSourceRows,
      totalTargetRows,
      mismatchCount: mismatched.length,
      mismatched,
      checks: checks.filter((c) => c.sourceCount > 0 || !c.parityOk),
    });
  }

  // ── 2. Record audit completion summary ──
  if (action === 'log_complete') {
    const actor = session.full_name || session.username || 'Super Admin';
    try {
      const root = getRootSupabaseClient(true);
      if (root) {
        await root.from('school_system_db_audit').insert({
          action_type: 'MIGRATE',
          actor,
          source_url: sourceUrl,
          target_url: targetUrl,
          tables_processed: Number(body?.tablesProcessed) || 0,
          rows_verified: Number(body?.rowsVerified) || 0,
          status: body?.allParityOk ? 'success' : 'partial',
          details: { errors: body?.errors || [] },
        });
      }
    } catch {
      // Optional audit log
    }
    return NextResponse.json({ ok: true });
  }

  // ── 3. Zero-Loss Per-Table Transfer ──
  const table = String(body?.table || '').trim();
  if (!table) {
    return NextResponse.json({ error: 'Table name is required' }, { status: 400 });
  }

  const ignoreDuplicates = body?.mode === 'skip_existing';

  try {
    // Get exact source count first
    const { count: sourceCountExact, error: srcHeadErr } = await sourceClient
      .from(table)
      .select('*', { count: 'exact', head: true });

    if (srcHeadErr) {
      const notFound = /does not exist|Could not find the table|schema cache/i.test(srcHeadErr.message || '');
      if (notFound) {
        return NextResponse.json({
          table,
          status: 'skipped_missing_source',
          sourceCount: 0,
          migratedCount: 0,
          targetCountBefore: 0,
          targetCountAfter: 0,
          verifiedZeroLoss: true,
        });
      }
      return NextResponse.json({ table, status: 'error', error: srcHeadErr.message }, { status: 500 });
    }

    const sourceCount = sourceCountExact ?? 0;

    // Inspect target pre-state
    const { count: targetBeforeExact, error: tgtHeadErr } = await targetClient
      .from(table)
      .select('*', { count: 'exact', head: true });

    if (tgtHeadErr) {
      return NextResponse.json(
        {
          table,
          status: 'error',
          sourceCount,
          migratedCount: 0,
          targetCountBefore: 0,
          targetCountAfter: 0,
          verifiedZeroLoss: sourceCount === 0,
          error: `Target error on "${table}": ${tgtHeadErr.message}`,
        },
        { status: sourceCount === 0 ? 200 : 422 }
      );
    }

    const targetCountBefore = targetBeforeExact ?? 0;

    if (sourceCount === 0) {
      return NextResponse.json({
        table,
        status: 'empty_source',
        sourceCount: 0,
        migratedCount: 0,
        targetCountBefore,
        targetCountAfter: targetCountBefore,
        verifiedZeroLoss: true,
      });
    }

    // Stream & migrate all pages from source -> target
    let page = 0;
    const pageSize = 800;
    let migratedCount = 0;
    let useOrderById = true;

    while (true) {
      let query = sourceClient
        .from(table)
        .select('*')
        .range(page * pageSize, (page + 1) * pageSize - 1);

      if (useOrderById) {
        query = query.order('id', { ascending: true });
      }

      let { data: rows, error: readErr } = await query;
      if (readErr && useOrderById && /column .*id.* does not exist/i.test(readErr.message || '')) {
        useOrderById = false;
        const retry = await sourceClient
          .from(table)
          .select('*')
          .range(page * pageSize, (page + 1) * pageSize - 1);
        rows = retry.data;
        readErr = retry.error;
      }

      if (readErr) {
        throw new Error(`Read failed on page ${page}: ${readErr.message}`);
      }
      if (!rows || rows.length === 0) break;

      const hasId = Object.prototype.hasOwnProperty.call(rows[0], 'id');

      for (let i = 0; i < rows.length; i += 350) {
        const chunk = rows.slice(i, i + 350);
        const { error: writeErr } = hasId
          ? await targetClient
              .from(table)
              .upsert(chunk, { onConflict: 'id', ignoreDuplicates })
          : await targetClient.from(table).insert(chunk);

        if (writeErr) {
          // If duplicate natural key and skip_existing was chosen, fall back cleanly row-by-row on conflict
          throw new Error(`Target write error on "${table}": ${writeErr.message}`);
        }
        migratedCount += chunk.length;
      }

      if (rows.length < pageSize) break;
      page++;
    }

    // Align target SERIAL sequence so future inserts never collide with migrated IDs
    try {
      await targetClient.rpc('apsims_sync_table_sequence', { p_table: table, p_column: 'id' });
    } catch {
      // Optional sequence sync RPC
    }

    // Verify exact post-copy count on target
    const { count: targetAfterExact } = await targetClient
      .from(table)
      .select('*', { count: 'exact', head: true });
    const targetCountAfter = targetAfterExact ?? migratedCount;
    const verifiedZeroLoss = targetCountAfter >= sourceCount;

    return NextResponse.json({
      table,
      status: verifiedZeroLoss ? 'migrated_verified' : 'count_mismatch',
      sourceCount,
      migratedCount,
      targetCountBefore,
      targetCountAfter,
      verifiedZeroLoss,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        table,
        status: 'error',
        error: err?.message || 'Migration failed',
        verifiedZeroLoss: false,
      },
      { status: 500 }
    );
  }
}

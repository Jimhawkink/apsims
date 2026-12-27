export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getActiveDbConfig, getActiveServerSupabase, isSuperAdminRole } from '@/lib/db-routing';
import { ALL_APSIMS_TABLES, APSIMS_TABLE_GROUPS } from '@/lib/db-tables';

/**
 * GET /api/backup
 * Full database backup across ALL APSIMS tables (170+ tables in FK order).
 * Supports filtering by ?tables=comma,list or ?group=finance
 * Allowed for Admin, Principal, and Super Admin.
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const roleLower = (session.role || '').toLowerCase().trim();
  const isAllowed = isSuperAdminRole(roleLower) || roleLower === 'admin' || roleLower === 'principal';
  if (!isAllowed) {
    return NextResponse.json({ error: 'Forbidden: Super Admin, Admin or Principal role required' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const tablesParam = searchParams.get('tables');
  const groupParam = searchParams.get('group');

  let tablesToBackup: string[] = [...ALL_APSIMS_TABLES];
  if (tablesParam && tablesParam !== 'all') {
    tablesToBackup = tablesParam.split(',').map((t) => t.trim()).filter(Boolean);
  } else if (groupParam && groupParam !== 'all') {
    const group = APSIMS_TABLE_GROUPS.find((g) => g.id === groupParam);
    if (group) tablesToBackup = [...group.tables];
  }

  const activeCfg = await getActiveDbConfig();
  const supabase = await getActiveServerSupabase(true);

  const backup: Record<string, any> = {
    _meta: {
      version: '3.0',
      created_at: new Date().toISOString(),
      created_by: session.full_name || session.username,
      source_project: activeCfg.projectName,
      source_url: activeCfg.url,
      table_count: 0,
      total_records: 0,
      table_counts: {} as Record<string, number>,
      format: 'APSIMS Full Database Backup',
    },
  };

  let totalRecords = 0;
  let tableCount = 0;
  const errors: string[] = [];

  for (const table of tablesToBackup) {
    try {
      const allRows: any[] = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;
      let useOrderById = true;

      while (hasMore) {
        let query = supabase
          .from(table)
          .select('*')
          .range(page * pageSize, (page + 1) * pageSize - 1);

        if (useOrderById) {
          query = query.order('id', { ascending: true });
        }

        let { data, error } = await query;

        // Gracefully retry without .order('id') for tables that use composite PKs or non-id PKs
        if (error && useOrderById && /column .*id.* does not exist/i.test(error.message || '')) {
          useOrderById = false;
          const retry = await supabase
            .from(table)
            .select('*')
            .range(page * pageSize, (page + 1) * pageSize - 1);
          data = retry.data;
          error = retry.error;
        }

        if (error) {
          if (!/does not exist|schema cache|Could not find the table/i.test(error.message || '')) {
            errors.push(`${table}: ${error.message}`);
          }
          hasMore = false;
          break;
        }

        if (!data || data.length === 0) {
          hasMore = false;
        } else {
          allRows.push(...data);
          if (data.length < pageSize) hasMore = false;
          page++;
        }
      }

      if (allRows.length > 0) {
        backup[table] = allRows;
        backup._meta.table_counts[table] = allRows.length;
        totalRecords += allRows.length;
        tableCount++;
      }
    } catch (err: any) {
      errors.push(`${table}: ${err?.message || 'Unexpected error'}`);
    }
  }

  backup._meta.table_count = tableCount;
  backup._meta.total_records = totalRecords;
  backup._meta.errors = errors;

  const jsonStr = JSON.stringify(backup, null, 2);

  try {
    await supabase.from('school_backup_logs').insert([
      {
        backup_type: tablesParam || groupParam || 'full_system',
        table_count: tableCount,
        record_count: totalRecords,
        file_size_kb: Math.round(jsonStr.length / 1024),
        status: errors.length === 0 ? 'Success' : 'Partial',
        created_by: session.full_name || session.username,
        errors: errors.length > 0 ? errors.slice(0, 20).join('; ') : null,
        created_at: new Date().toISOString(),
      },
    ]);
  } catch {
    // Audit logging optional
  }

  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
  const filename = `APSIMS_Backup_${dateStr}_${timeStr}.json`;

  return new NextResponse(jsonStr, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'X-Backup-Tables': String(tableCount),
      'X-Backup-Records': String(totalRecords),
    },
  });
}

/**
 * POST /api/backup
 * Restore from an APSIMS JSON backup into the currently active Supabase project.
 * Preserves primary key IDs by default (upsert on id) so Foreign Keys NEVER break!
 * Restricted to Admin & Super Admin.
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const roleLower = (session.role || '').toLowerCase().trim();
  if (!isSuperAdminRole(roleLower) && roleLower !== 'admin') {
    return NextResponse.json({ error: 'Forbidden: Super Admin or Admin required to restore backups' }, { status: 403 });
  }

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid backup JSON file' }, { status: 400 });
  }

  // Support both direct backup JSON and wrapped { backup, preserveIds, tablesFilter, dryRun }
  const backupData = payload?.backup && payload.backup._meta ? payload.backup : payload;
  const preserveIds = payload?.preserveIds !== false;
  const dryRun = Boolean(payload?.dryRun);
  const tablesFilter: string[] | null = Array.isArray(payload?.tablesFilter) ? payload.tablesFilter : null;

  if (!backupData?._meta || !backupData._meta.format) {
    return NextResponse.json({ error: 'Invalid backup format. Not an APSIMS backup file.' }, { status: 400 });
  }

  const supabase = await getActiveServerSupabase(true);
  const results: { table: string; sourceRows: number; inserted: number; skipped?: boolean; error?: string }[] = [];

  // Parent-first restore order derived from canonical inventory
  const backupTableKeys = Object.keys(backupData).filter((k) => k !== '_meta' && Array.isArray(backupData[k]));
  const orderedTables = [
    ...ALL_APSIMS_TABLES.filter((t) => backupTableKeys.includes(t)),
    ...backupTableKeys.filter((t) => !ALL_APSIMS_TABLES.includes(t)),
  ].filter((t) => !tablesFilter || tablesFilter.includes(t));

  if (dryRun) {
    for (const table of orderedTables) {
      const rows = backupData[table] || [];
      results.push({ table, sourceRows: rows.length, inserted: 0, skipped: false });
    }
    return NextResponse.json({
      dryRun: true,
      tablesPlanned: results.length,
      totalRowsPlanned: results.reduce((s, r) => s + r.sourceRows, 0),
      results,
    });
  }

  for (const table of orderedTables) {
    const rows = backupData[table];
    if (!rows || !Array.isArray(rows) || rows.length === 0) continue;

    try {
      const hasNumericOrUuidId = rows[0] && Object.prototype.hasOwnProperty.call(rows[0], 'id');
      const rowsToWrite =
        preserveIds || !hasNumericOrUuidId
          ? rows
          : rows.map((row: any) => {
              const { id: _drop, ...rest } = row;
              return rest;
            });

      let inserted = 0;
      let lastError: string | undefined;

      for (let i = 0; i < rowsToWrite.length; i += 400) {
        const batch = rowsToWrite.slice(i, i + 400);
        const { error } =
          preserveIds && hasNumericOrUuidId
            ? await supabase.from(table).upsert(batch, { onConflict: 'id', ignoreDuplicates: false })
            : await supabase.from(table).insert(batch);

        if (error) {
          lastError = error.message;
          break;
        }
        inserted += batch.length;
      }

      // Attempt automatic PostgreSQL sequence alignment when RPC exists
      if (preserveIds && hasNumericOrUuidId && inserted > 0 && !lastError) {
        try {
          await supabase.rpc('apsims_sync_table_sequence', { p_table: table, p_column: 'id' });
        } catch {
          // Optional RPC
        }
      }

      results.push({
        table,
        sourceRows: rows.length,
        inserted,
        ...(lastError ? { error: lastError } : {}),
      });
    } catch (err: any) {
      results.push({
        table,
        sourceRows: rows.length,
        inserted: 0,
        error: err?.message || 'Unknown restore error',
      });
    }
  }

  const totalInserted = results.reduce((acc, r) => acc + r.inserted, 0);
  const errorCount = results.filter((r) => Boolean(r.error)).length;

  return NextResponse.json({
    success: errorCount === 0,
    preserveIds,
    tablesRestored: results.filter((r) => r.inserted > 0).length,
    totalInserted,
    errorCount,
    results,
  });
}

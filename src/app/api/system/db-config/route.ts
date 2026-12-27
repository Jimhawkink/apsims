export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getSession } from '@/lib/auth';
import {
  getActiveDbConfig,
  getRootEnvConfig,
  getRootSupabaseClient,
  isSuperAdminRole,
  persistActiveDbSwitch,
  sanitizePublicDbConfig,
} from '@/lib/db-routing';

/**
 * GET /api/system/db-config
 * Public-safe runtime discovery endpoint read by both Web App & Android APK.
 * Returns ONLY public coordinates (URL, Anon Key, Project Name, Version).
 * NEVER exposes service_role keys, Vault credentials, or internal secrets.
 */
export async function GET(req: NextRequest) {
  try {
    const cfg = await getActiveDbConfig(true);
    const includeAudit = req.nextUrl.searchParams.get('includeAudit') === '1';
    const includeSql = req.nextUrl.searchParams.get('includeSql') === '1';

    let auditTrail: any[] = [];
    let bootstrapSql: string | undefined;
    if (includeAudit || includeSql) {
      const session = await getSession();
      if (session && isSuperAdminRole(session.role)) {
        if (includeAudit) {
          const root = getRootSupabaseClient(true);
          if (root) {
            const { data } = await root
              .from('school_system_db_audit')
              .select('id, action_type, actor, source_url, target_url, tables_processed, rows_verified, status, details, created_at')
              .order('created_at', { ascending: false })
              .limit(40);
            auditTrail = data || [];
          }
        }
        if (includeSql) {
          try {
            bootstrapSql = fs.readFileSync(
              path.join(process.cwd(), 'migrations', 'system_db_routing.sql'),
              'utf8'
            );
          } catch {
            bootstrapSql = '';
          }
        }
      }
    }

    const rootEnv = getRootEnvConfig();
    return NextResponse.json(
      {
        ...sanitizePublicDbConfig(cfg),
        hasServerServiceKey: Boolean(cfg.serviceRoleKey),
        rootDefaultUrl: rootEnv.url,
        ...(includeAudit ? { auditTrail } : {}),
        ...(includeSql && bootstrapSql !== undefined ? { bootstrapSql } : {}),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to read database routing configuration' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/system/db-config
 * Strictly restricted to Super Admin.
 * Switches APSIMS Web + Mobile APK to a target Supabase project (or rolls back to default).
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized: Sign in required' }, { status: 401 });
  }
  if (!isSuperAdminRole(session.role || session.user_type)) {
    return NextResponse.json(
      { error: 'Forbidden: Only Super Admin can switch or configure the system database.' },
      { status: 403 }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const actor = session.full_name || session.username || 'Super Admin';

  // Support 1-click Rollback to Root Environment Defaults
  if (body?.action === 'rollback_default') {
    const rootEnv = getRootEnvConfig();
    if (!rootEnv.url || !rootEnv.anonKey) {
      return NextResponse.json(
        { error: 'Default environment Supabase variables are not set on this server.' },
        { status: 400 }
      );
    }
    const result = await persistActiveDbSwitch({
      projectName: 'APSIMS Primary (Default Env)',
      environmentLabel: 'Production',
      url: rootEnv.url,
      anonKey: rootEnv.anonKey,
      serviceRoleKey: rootEnv.serviceRoleKey,
      switchedBy: actor,
      notes: body?.notes || 'Rolled back to default deployment environment Supabase project',
      isDefault: true,
      rootServiceRoleKeyOverride: body?.rootServiceRoleKey,
    });
    return NextResponse.json(result);
  }

  try {
    const result = await persistActiveDbSwitch({
      projectName: body?.projectName || 'Custom Supabase Project',
      environmentLabel: body?.environmentLabel || 'Production',
      url: body?.url || '',
      anonKey: body?.anonKey || '',
      serviceRoleKey: body?.serviceRoleKey || '',
      switchedBy: actor,
      notes: body?.notes || '',
      isDefault: Boolean(body?.isDefault),
      rootServiceRoleKeyOverride: body?.rootServiceRoleKey || '',
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to update Supabase database config' },
      { status: 400 }
    );
  }
}

export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSession } from '@/lib/auth';
import {
  getActiveDbConfig,
  getRootSupabaseClient,
  isSuperAdminRole,
} from '@/lib/db-routing';
import {
  ENV_CATEGORIES,
  getMaskedEnvInventory,
  resolveServerCredential,
  saveEnvUpdates,
} from '@/lib/env-vault';

/**
 * GET /api/system/env-vault
 * Strictly restricted to Super Admin.
 * Returns SAFE metadata + masked previews ONLY. Never exposes raw secret values.
 * Optional ?vercel=1 checks remote Vercel project env key names (stripping values!).
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isSuperAdminRole(session.role || session.user_type)) {
    return NextResponse.json(
      { error: 'Forbidden: Only Super Admin can access Credential & Environment Vault.' },
      { status: 403 }
    );
  }

  try {
    const [items, vercelToken, vercelProjectId, vercelTeamId] = await Promise.all([
      getMaskedEnvInventory(),
      resolveServerCredential('VERCEL_TOKEN'),
      resolveServerCredential('VERCEL_PROJECT_ID'),
      resolveServerCredential('VERCEL_TEAM_ID'),
    ]);

    let vercelProjectInfo: any = null;
    if (req.nextUrl.searchParams.get('vercel') === '1' && vercelToken && (vercelProjectId || 'apsims')) {
      const pid = vercelProjectId || 'apsims';
      const qs = new URLSearchParams();
      if (vercelTeamId) qs.set('teamId', vercelTeamId);
      const qStr = qs.toString() ? `?${qs.toString()}` : '';

      try {
        const [projRes, envRes] = await Promise.all([
          fetch(`https://api.vercel.com/v9/projects/${encodeURIComponent(pid)}${qStr}`, {
            headers: { Authorization: `Bearer ${vercelToken}` },
          }),
          fetch(`https://api.vercel.com/v10/projects/${encodeURIComponent(pid)}/env${qStr}`, {
            headers: { Authorization: `Bearer ${vercelToken}` },
          }),
        ]);

        const projData = projRes.ok ? await projRes.json() : null;
        const envData = envRes.ok ? await envRes.json() : null;
        const remoteEnvs = Array.isArray(envData?.envs)
          ? envData.envs.map((e: any) => ({
              key: e.key,
              type: e.type,
              target: e.target || [],
              updatedAt: e.updatedAt ? new Date(e.updatedAt).toISOString() : null,
            }))
          : [];

        vercelProjectInfo = {
          connected: projRes.ok,
          projectName: projData?.name || pid,
          framework: projData?.framework || 'nextjs',
          latestDeploymentUrl: projData?.targets?.production?.url || null,
          remoteEnvCount: remoteEnvs.length,
          remoteEnvs,
          error: projRes.ok ? null : `HTTP ${projRes.status}`,
        };
      } catch (err: any) {
        vercelProjectInfo = {
          connected: false,
          error: err?.message || 'Failed to contact Vercel API',
        };
      }
    }

    return NextResponse.json(
      {
        categories: ENV_CATEGORIES,
        items,
        vercelTokenConfigured: Boolean(vercelToken),
        vercelProjectId: vercelProjectId || 'apsims',
        vercelTeamId: vercelTeamId || '',
        ...(vercelProjectInfo ? { vercelProjectInfo } : {}),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to inspect credential vault' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/system/env-vault
 * Strictly restricted to Super Admin.
 * Actions:
 *  - 'save_envs': Update encrypted credentials + optional Vercel sync
 *  - 'sync_active_db_to_vercel': Push active switched Supabase URL/Anon/Service keys directly to Vercel
 *  - 'trigger_redeploy': Trigger a fresh Vercel Production deployment from latest git main / production deployment
 *  - 'generate_secret': Return newly generated 64-char SESSION_SECRET directly saved into vault (returns masked preview only unless one-time export)
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isSuperAdminRole(session.role || session.user_type)) {
    return NextResponse.json(
      { error: 'Forbidden: Only Super Admin can modify environment credentials or Vercel configuration.' },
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
  const action = body?.action || 'save_envs';

  try {
    if (action === 'rotate_session_secret') {
      const freshSecret = crypto.randomBytes(32).toString('hex');
      const res = await saveEnvUpdates(
        { SESSION_SECRET: freshSecret },
        actor,
        {
          syncToVercel: Boolean(body?.syncToVercel),
          vercelTokenOverride: body?.vercelToken,
          vercelProjectId: body?.vercelProjectId,
          vercelTeamId: body?.vercelTeamId,
          vercelTargets: body?.vercelTargets,
        }
      );
      return NextResponse.json({ ok: true, action, ...res, maskedHint: `••••••${freshSecret.slice(-4)}` });
    }

    if (action === 'sync_active_db_to_vercel') {
      const active = await getActiveDbConfig(true);
      const serviceKey =
        (body?.serviceRoleKey || '').trim() ||
        active.serviceRoleKey ||
        (await resolveServerCredential('SUPABASE_SERVICE_ROLE_KEY'));

      const updates: Record<string, string> = {
        NEXT_PUBLIC_SUPABASE_URL: active.url,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: active.anonKey,
      };
      if (serviceKey) {
        updates.SUPABASE_SERVICE_ROLE_KEY = serviceKey;
      }

      const res = await saveEnvUpdates(updates, actor, {
        syncToVercel: true,
        vercelTokenOverride: body?.vercelToken,
        vercelProjectId: body?.vercelProjectId,
        vercelTeamId: body?.vercelTeamId,
        vercelTargets: body?.vercelTargets || ['production', 'preview'],
      });

      return NextResponse.json({ ok: res.vercelSync.ok, action, ...res });
    }

    if (action === 'trigger_redeploy') {
      const token = (body?.vercelToken || (await resolveServerCredential('VERCEL_TOKEN')) || '').trim();
      const projectId = (body?.vercelProjectId || (await resolveServerCredential('VERCEL_PROJECT_ID')) || 'apsims').trim();
      const teamId = (body?.vercelTeamId || (await resolveServerCredential('VERCEL_TEAM_ID')) || '').trim();

      if (!token) {
        return NextResponse.json(
          { error: 'Vercel Personal Access Token is required to trigger a deployment.' },
          { status: 400 }
        );
      }

      const qs = new URLSearchParams();
      if (teamId) qs.set('teamId', teamId);
      const qStr = qs.toString() ? `?${qs.toString()}` : '';

      // Lookup latest deployment to redeploy cleanly with updated encrypted env vars
      const listRes = await fetch(
        `https://api.vercel.com/v6/deployments?projectId=${encodeURIComponent(projectId)}&target=production&limit=1${teamId ? `&teamId=${encodeURIComponent(teamId)}` : ''}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const listJson = await listRes.json().catch(() => ({}));
      const latest = Array.isArray(listJson?.deployments) ? listJson.deployments[0] : null;

      if (!latest?.uid) {
        return NextResponse.json(
          { error: 'Could not locate an existing production deployment on Vercel to clone & redeploy.' },
          { status: 404 }
        );
      }

      const deployRes = await fetch(`https://api.vercel.com/v13/deployments${qStr}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: projectId,
          deploymentId: latest.uid,
          target: 'production',
        }),
      });
      const deployJson = await deployRes.json().catch(() => ({}));
      if (!deployRes.ok) {
        return NextResponse.json(
          { error: deployJson?.error?.message || `Vercel redeploy failed (HTTP ${deployRes.status})` },
          { status: deployRes.status }
        );
      }

      try {
        const root = getRootSupabaseClient(true);
        if (root) {
          await root.from('school_system_db_audit').insert({
            action_type: 'VERCEL_REDEPLOY',
            actor,
            status: 'success',
            details: { projectId, deploymentUrl: deployJson.url },
          });
        }
      } catch {
        // Optional audit
      }

      return NextResponse.json({
        ok: true,
        action,
        deploymentId: deployJson.id,
        url: deployJson.url,
        readyState: deployJson.readyState || 'QUEUED',
      });
    }

    // Default: save updated env credentials cleanly
    const result = await saveEnvUpdates(body?.updates || {}, actor, {
      syncToVercel: Boolean(body?.syncToVercel),
      vercelTokenOverride: body?.vercelToken,
      vercelProjectId: body?.vercelProjectId,
      vercelTeamId: body?.vercelTeamId,
      vercelTargets: body?.vercelTargets,
      writeLocalEnv: body?.writeLocalEnv !== false,
      clearKeys: Array.isArray(body?.clearKeys) ? body.clearKeys : [],
    });

    const items = await getMaskedEnvInventory();
    return NextResponse.json({
      ok: true,
      action,
      ...result,
      items,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to update credential vault' },
      { status: 500 }
    );
  }
}

import { supabase } from '../lib/supabase';
import { MonthlyUsageState, STARTER_MONTHLY_PDF_LIMIT, WARNING_REMAINING_THRESHOLD } from '../storage/usageTracker';
import {
  AppSettings,
  DownloadRecord,
  EngineId,
  GeneratedPuzzle,
  PaperSize,
  SavedCreation,
} from '../types/puzzle';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  plan: string;
  monthlyPdfLimit: number;
  createdAt: string;
}

export interface ServerUsageResult {
  usage: MonthlyUsageState;
  emailVerified: boolean;
}

export interface ConsumeCreditResult {
  success: boolean;
  error?: 'UNAUTHENTICATED' | 'EMAIL_NOT_VERIFIED' | 'MONTHLY_LIMIT_REACHED' | 'INVALID_EXPORT_TYPE' | 'INVALID_PAPER_SIZE' | 'RPC_ERROR';
  message?: string;
  duplicate?: boolean;
  logId?: string;
  usage?: MonthlyUsageState;
}

function getClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

export function buildUsageState(
  monthKey: string,
  usedCount: number,
  limit: number = STARTER_MONTHLY_PDF_LIMIT
): MonthlyUsageState {
  const safeLimit = Math.max(1, limit);
  const safeCount = Math.max(0, usedCount);
  const remaining = Math.max(0, safeLimit - safeCount);
  return {
    monthKey,
    count: safeCount,
    limit: safeLimit,
    remaining,
    isApproachingLimit: remaining > 0 && remaining <= WARNING_REMAINING_THRESHOLD,
    isLimitReached: remaining === 0,
  };
}

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  const client = getClient();
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, email, plan, monthly_pdf_limit, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    fullName: data.full_name || '',
    email: data.email || '',
    plan: data.plan || 'starter',
    monthlyPdfLimit: data.monthly_pdf_limit ?? STARTER_MONTHLY_PDF_LIMIT,
    createdAt: data.created_at,
  };
}

export async function updateUserProfileName(userId: string, fullName: string): Promise<void> {
  const client = getClient();
  const trimmed = fullName.trim();
  const { error } = await client
    .from('profiles')
    .update({ full_name: trimmed })
    .eq('id', userId);

  if (error) throw error;

  await client.auth.updateUser({
    data: { full_name: trimmed },
  });
}

export async function fetchServerMonthlyUsage(): Promise<ServerUsageResult> {
  const client = getClient();
  const { data, error } = await client.rpc('get_or_init_monthly_usage');
  if (error) throw error;

  const payload = data as {
    success?: boolean;
    error?: string;
    month_key?: string;
    used_count?: number;
    monthly_limit?: number;
    email_verified?: boolean;
  };

  if (!payload?.success) {
    throw new Error(payload?.error || 'Unable to load monthly usage.');
  }

  const now = new Date();
  const fallbackMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  return {
    usage: buildUsageState(
      payload.month_key || fallbackMonth,
      payload.used_count ?? 0,
      payload.monthly_limit ?? STARTER_MONTHLY_PDF_LIMIT
    ),
    emailVerified: Boolean(payload.email_verified),
  };
}

export async function consumeServerPdfCredit(params: {
  requestId: string;
  puzzleId: string;
  title: string;
  missionCode: string;
  engine: EngineId;
  exportType: 'worksheet' | 'answer_key';
  paperSize: PaperSize;
}): Promise<ConsumeCreditResult> {
  const client = getClient();
  const { data, error } = await client.rpc('consume_pdf_export_credit', {
    p_request_id: params.requestId,
    p_puzzle_id: params.puzzleId,
    p_title: params.title,
    p_mission_code: params.missionCode,
    p_engine: params.engine,
    p_export_type: params.exportType,
    p_paper_size: params.paperSize,
  });

  if (error) {
    return {
      success: false,
      error: 'RPC_ERROR',
      message: error.message,
    };
  }

  const payload = data as {
    success?: boolean;
    error?: ConsumeCreditResult['error'];
    message?: string;
    duplicate?: boolean;
    log_id?: string;
    month_key?: string;
    used_count?: number;
    monthly_limit?: number;
  };

  const usage =
    payload.month_key && typeof payload.used_count === 'number'
      ? buildUsageState(
          payload.month_key,
          payload.used_count,
          payload.monthly_limit ?? STARTER_MONTHLY_PDF_LIMIT
        )
      : undefined;

  return {
    success: Boolean(payload.success),
    error: payload.error,
    message: payload.message,
    duplicate: payload.duplicate,
    logId: payload.log_id,
    usage,
  };
}

export async function fetchServerExportHistory(userId: string): Promise<DownloadRecord[]> {
  const client = getClient();
  const { data, error } = await client
    .from('pdf_export_logs')
    .select('id, puzzle_id, title, mission_code, engine, export_type, paper_size, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    puzzleId: row.puzzle_id,
    title: row.title,
    missionCode: row.mission_code,
    engine: row.engine as EngineId,
    exportType: row.export_type as 'worksheet' | 'answer_key',
    paperSize: row.paper_size as PaperSize,
    downloadedAt: row.created_at,
  }));
}

export async function fetchServerCreations(userId: string): Promise<SavedCreation[]> {
  const client = getClient();
  const { data, error } = await client
    .from('saved_creations')
    .select('puzzle_id, title, mission_code, engine, difficulty, paper_size, puzzle_data, created_at, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.puzzle_id,
    title: row.title,
    missionCode: row.mission_code,
    engine: row.engine as EngineId,
    difficulty: row.difficulty as SavedCreation['difficulty'],
    paperSize: row.paper_size as PaperSize,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    puzzle: row.puzzle_data as GeneratedPuzzle,
  }));
}

export async function upsertServerCreation(
  userId: string,
  puzzle: GeneratedPuzzle,
  paperSize: PaperSize
): Promise<SavedCreation> {
  const client = getClient();
  const now = new Date().toISOString();
  const { data, error } = await client
    .from('saved_creations')
    .upsert(
      {
        user_id: userId,
        puzzle_id: puzzle.id,
        title: puzzle.title,
        mission_code: puzzle.missionCode,
        engine: puzzle.engine,
        difficulty: puzzle.difficulty,
        paper_size: paperSize,
        puzzle_data: puzzle,
        updated_at: now,
      },
      { onConflict: 'user_id,puzzle_id' }
    )
    .select('puzzle_id, title, mission_code, engine, difficulty, paper_size, puzzle_data, created_at, updated_at')
    .single();

  if (error) throw error;

  return {
    id: data.puzzle_id,
    title: data.title,
    missionCode: data.mission_code,
    engine: data.engine as EngineId,
    difficulty: data.difficulty as SavedCreation['difficulty'],
    paperSize: data.paper_size as PaperSize,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    puzzle: data.puzzle_data as GeneratedPuzzle,
  };
}

export async function renameServerCreation(
  userId: string,
  puzzleId: string,
  newTitle: string
): Promise<void> {
  const client = getClient();
  const trimmed = newTitle.trim();
  if (!trimmed) return;

  const { data: existing, error: fetchErr } = await client
    .from('saved_creations')
    .select('puzzle_data')
    .eq('user_id', userId)
    .eq('puzzle_id', puzzleId)
    .single();

  if (fetchErr) throw fetchErr;

  const updatedPuzzle = {
    ...(existing.puzzle_data as GeneratedPuzzle),
    title: trimmed,
  };

  const { error } = await client
    .from('saved_creations')
    .update({
      title: trimmed,
      puzzle_data: updatedPuzzle,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('puzzle_id', puzzleId);

  if (error) throw error;
}

export async function deleteServerCreation(userId: string, puzzleId: string): Promise<void> {
  const client = getClient();
  const { error } = await client
    .from('saved_creations')
    .delete()
    .eq('user_id', userId)
    .eq('puzzle_id', puzzleId);

  if (error) throw error;
}

export async function migrateLocalCreationsToServer(
  userId: string,
  localCreations: SavedCreation[]
): Promise<number> {
  if (localCreations.length === 0) return 0;
  const client = getClient();

  const rows = localCreations.map((c) => ({
    user_id: userId,
    puzzle_id: c.id,
    title: c.title,
    mission_code: c.missionCode,
    engine: c.engine,
    difficulty: c.difficulty,
    paper_size: c.paperSize,
    puzzle_data: c.puzzle,
    created_at: c.createdAt || new Date().toISOString(),
    updated_at: c.updatedAt || new Date().toISOString(),
  }));

  const { error } = await client
    .from('saved_creations')
    .upsert(rows, { onConflict: 'user_id,puzzle_id', ignoreDuplicates: true });

  if (error) throw error;
  return rows.length;
}

export async function fetchServerSettings(userId: string): Promise<AppSettings | null> {
  const client = getClient();
  const { data, error } = await client
    .from('user_settings')
    .select('default_paper_size, default_difficulty, organization_name, include_mission_header')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    defaultPaperSize: data.default_paper_size as AppSettings['defaultPaperSize'],
    defaultDifficulty: data.default_difficulty as AppSettings['defaultDifficulty'],
    organizationName: data.organization_name || '',
    includeMissionHeader: Boolean(data.include_mission_header),
  };
}

export async function upsertServerSettings(userId: string, settings: AppSettings): Promise<void> {
  const client = getClient();
  const { error } = await client.from('user_settings').upsert(
    {
      user_id: userId,
      default_paper_size: settings.defaultPaperSize,
      default_difficulty: settings.defaultDifficulty,
      organization_name: settings.organizationName,
      include_mission_header: settings.includeMissionHeader,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) throw error;
}

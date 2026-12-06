import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { AppSettings, SoundtrackItem, Work } from '../types/theater';

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

export interface FavoriteSongSnapshot {
  workId: string;
  workTitle: string;
  song: SoundtrackItem;
}

export interface CloudUserDataRow {
  user_id: string;
  works: Work[];
  favorite_songs: FavoriteSongSnapshot[];
  settings: Partial<AppSettings>;
  updated_at: string;
}

export interface ConnectionTestResult {
  ok: boolean;
  configured: boolean;
  message: string;
  details?: string;
}

export const THEATER_USER_DATA_SQL = `create table if not exists public.theater_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  works jsonb not null default '[]'::jsonb,
  favorite_songs jsonb not null default '[]'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.theater_user_data enable row level security;

create policy "Users can manage own theater data"
  on public.theater_user_data
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);`;

function normalizeSupabaseUrl(rawUrl: string | undefined): string {
  if (!rawUrl) return '';
  return rawUrl
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawSupabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
export const supabaseAnonKey = (rawSupabaseAnonKey ?? '').trim();
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function extractFavoriteSongs(works: Work[]): FavoriteSongSnapshot[] {
  const list: FavoriteSongSnapshot[] = [];
  for (const w of works) {
    for (const s of w.soundtracks) {
      if (s.isFavorite) {
        list.push({
          workId: w.id,
          workTitle: w.title,
          song: s,
        });
      }
    }
  }
  return list;
}

export async function fetchCloudUserData(userId: string): Promise<CloudUserDataRow | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('theater_user_data')
    .select('user_id, works, favorite_songs, settings, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  return data as CloudUserDataRow | null;
}

export async function upsertCloudUserData(
  userId: string,
  works: Work[],
  settings: AppSettings
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabaseが設定されていません。');
  }
  const updatedAt = new Date().toISOString();
  const payload: CloudUserDataRow = {
    user_id: userId,
    works,
    favorite_songs: extractFavoriteSongs(works),
    settings,
    updated_at: updatedAt,
  };

  const { error } = await supabase
    .from('theater_user_data')
    .upsert(payload, { onConflict: 'user_id' });

  if (error) {
    throw error;
  }
  return updatedAt;
}

export function subscribeToCloudUserData(
  userId: string,
  onRemoteUpdate: (row: CloudUserDataRow) => void
): RealtimeChannel | null {
  if (!supabase) return null;
  return supabase
    .channel(`theater_user_data:${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'theater_user_data',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const nextRow = payload.new as CloudUserDataRow | undefined;
        if (nextRow && nextRow.user_id === userId) {
          onRemoteUpdate(nextRow);
        }
      }
    )
    .subscribe();
}

export async function testSupabaseConnection(): Promise<ConnectionTestResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      configured: false,
      message: '環境変数（VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY）が未設定です。',
      details:
        'プロジェクトルートの .env ファイルを設定して開発サーバーを再起動してください。未設定のままでもローカルモードで全機能が使えます。',
    };
  }

  try {
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr) {
      return {
        ok: false,
        configured: true,
        message: 'Supabase認証サーバーへの接続に失敗しました。',
        details: sessionErr.message,
      };
    }

    // Probe table reachability (HEAD-like lightweight query)
    const { error: tableErr } = await supabase
      .from('theater_user_data')
      .select('user_id')
      .limit(1);

    if (tableErr) {
      const missingTable =
        tableErr.code === '42P01' ||
        tableErr.message.toLowerCase().includes('could not find the table') ||
        tableErr.message.toLowerCase().includes('does not exist');

      if (missingTable) {
        return {
          ok: false,
          configured: true,
          message: 'Supabase接続OK（ただし theater_user_data テーブルが未作成です）',
          details: '下のSQLをSupabaseのSQL Editorで実行するとクラウド同期が有効になります。',
        };
      }

      return {
        ok: true,
        configured: true,
        message: 'Supabaseへの接続を確認しました（RLS保護中）',
        details: sessionData.session?.user
          ? `ログイン中: ${sessionData.session.user.email}`
          : 'ログインするとクラウド同期が開始されます。',
      };
    }

    return {
      ok: true,
      configured: true,
      message: 'Supabaseおよび theater_user_data テーブルへの接続に成功しました！',
      details: sessionData.session?.user
        ? `ログイン中: ${sessionData.session.user.email}`
        : '現在は未ログイン（ローカルモード）です。ログインすると自動同期されます。',
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      message: 'ネットワークまたはSupabase接続エラーが発生しました。',
      details: err instanceof Error ? err.message : String(err),
    };
  }
}

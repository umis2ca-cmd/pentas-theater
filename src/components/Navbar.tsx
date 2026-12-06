import {
  Clapperboard,
  Cloud,
  CloudAlert,
  CloudOff,
  Film,
  Loader2,
  Music,
  Palette,
  Plus,
  Settings,
} from 'lucide-react';
import type { CloudSyncStatus } from '../services/supabase';
import type { AppPage, ThemeId } from '../types/theater';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onOpenAddWork: () => void;
  favoriteSongCount: number;
  theme: ThemeId;
  onCycleTheme: () => void;
  userEmail: string | null;
  syncStatus: CloudSyncStatus;
  onOpenAuth: () => void;
}

const THEME_LABELS: Record<ThemeId, string> = {
  sakura: 'サクラピンク',
  midnight: 'ミッドナイト',
  latte: 'カフェラテ',
};

export function Navbar({
  currentPage,
  onNavigate,
  onOpenAddWork,
  favoriteSongCount,
  theme,
  onCycleTheme,
  userEmail,
  syncStatus,
  onOpenAuth,
}: NavbarProps) {
  return (
    <>
      {/* Top Glass Header */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div className="mx-auto max-w-6xl glass-panel-strong rounded-2xl px-4 py-2.5 sm:px-5 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm transition-transform group-hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, var(--accent), #fb7185)',
                color: '#ffffff',
              }}
            >
              <Clapperboard className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-base sm:text-lg leading-tight tracking-wide">
                Pentas Theater
              </div>
              <div className="text-[10px] sm:text-[11px] tracking-wider opacity-70">
                ペンタス・シアター
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'home' || currentPage === 'detail'
                  ? 'shadow-sm'
                  : 'hover:bg-white/25 opacity-80 hover:opacity-100'
              }`}
              style={
                currentPage === 'home' || currentPage === 'detail'
                  ? {
                      background: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                      border: '1px solid var(--accent-border)',
                    }
                  : undefined
              }
            >
              <Film className="w-4 h-4" />
              シアター棚
            </button>

            <button
              type="button"
              onClick={() => onNavigate('favorites')}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'favorites'
                  ? 'shadow-sm'
                  : 'hover:bg-white/25 opacity-80 hover:opacity-100'
              }`}
              style={
                currentPage === 'favorites'
                  ? {
                      background: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                      border: '1px solid var(--accent-border)',
                    }
                  : undefined
              }
            >
              <Music className="w-4 h-4" />
              My Favorite Song
              {favoriteSongCount > 0 && (
                <span
                  className="text-[11px] px-1.5 py-0.5 rounded-full font-semibold"
                  style={{
                    background: 'var(--accent)',
                    color: '#fff',
                  }}
                >
                  {favoriteSongCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'settings'
                  ? 'shadow-sm'
                  : 'hover:bg-white/25 opacity-80 hover:opacity-100'
              }`}
              style={
                currentPage === 'settings'
                  ? {
                      background: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                      border: '1px solid var(--accent-border)',
                    }
                  : undefined
              }
            >
              <Settings className="w-4 h-4" />
              マイシアター設定
            </button>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (userEmail ? onNavigate('settings') : onOpenAuth())}
              title={
                userEmail
                  ? `クラウド同期中 (${userEmail})`
                  : 'ローカルモード（クリックでログイン＆クラウド同期）'
              }
              className="px-2.5 py-2 rounded-xl glass-panel-subtle text-xs font-medium flex items-center gap-1.5 hover:scale-[1.02] transition cursor-pointer"
            >
              {syncStatus === 'syncing' ? (
                <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent)' }} />
              ) : syncStatus === 'synced' ? (
                <Cloud className="w-4 h-4 text-emerald-500" />
              ) : syncStatus === 'error' ? (
                <CloudAlert className="w-4 h-4 text-rose-500" />
              ) : (
                <CloudOff className="w-4 h-4 opacity-65" />
              )}
              <span className="hidden lg:inline">
                {syncStatus === 'syncing'
                  ? '同期中...'
                  : syncStatus === 'synced'
                    ? 'クラウド同期'
                    : syncStatus === 'error'
                      ? '同期エラー'
                      : 'ログイン'}
              </span>
            </button>

            <button
              type="button"
              onClick={onCycleTheme}
              title={`テーマ切り替え（現在: ${THEME_LABELS[theme]}）`}
              className="p-2 sm:px-3 sm:py-2 rounded-xl glass-panel-subtle text-xs font-medium flex items-center gap-1.5 hover:scale-[1.02] transition cursor-pointer"
            >
              <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <span className="hidden xl:inline">{THEME_LABELS[theme]}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAddWork}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-white shadow-md hover:opacity-95 active:scale-[0.98] transition flex items-center gap-1.5 cursor-pointer"
              style={{
                background: 'linear-gradient(135deg, var(--accent), #fb7185)',
              }}
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">作品を登録</span>
              <span className="sm:hidden">登録</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-panel-strong border-t px-2 pt-1.5 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-around">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-[11px] font-medium transition cursor-pointer"
            style={
              currentPage === 'home' || currentPage === 'detail'
                ? { color: 'var(--accent)', background: 'var(--accent-soft)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            <Film className="w-5 h-5" />
            <span>シアター棚</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('favorites')}
            className="relative flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-[11px] font-medium transition cursor-pointer"
            style={
              currentPage === 'favorites'
                ? { color: 'var(--accent)', background: 'var(--accent-soft)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            <Music className="w-5 h-5" />
            <span>推し曲帳</span>
            {favoriteSongCount > 0 && (
              <span
                className="absolute top-1 right-2.5 text-[9px] min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center text-white font-bold"
                style={{ background: 'var(--accent)' }}
              >
                {favoriteSongCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-[11px] font-medium transition cursor-pointer"
            style={
              currentPage === 'settings'
                ? { color: 'var(--accent)', background: 'var(--accent-soft)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            <Settings className="w-5 h-5" />
            <span>設定</span>
          </button>
        </div>
      </nav>
    </>
  );
}

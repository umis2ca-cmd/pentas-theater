import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AuthModal } from './components/AuthModal';
import { FavoriteSongsView } from './components/FavoriteSongsView';
import { HomeView } from './components/HomeView';
import { MovieCardModal } from './components/MovieCardModal';
import { Navbar } from './components/Navbar';
import { SettingsView } from './components/SettingsView';
import { WorkDetailView } from './components/WorkDetailView';
import { WorkFormModal } from './components/WorkFormModal';
import { DEFAULT_SETTINGS, INITIAL_SAMPLE_WORKS } from './data/sampleData';
import { theaterStorage } from './services/storage';
import {
  fetchCloudUserData,
  subscribeToCloudUserData,
  supabase,
  upsertCloudUserData,
  type CloudSyncStatus,
  type CloudUserDataRow,
} from './services/supabase';
import type { AppPage, AppSettings, SunoMeta, ThemeId, Work } from './types/theater';
import { todayIsoDate } from './utils/musicLinks';

const THEME_ORDER: ThemeId[] = ['sakura', 'midnight', 'latte'];
const DEBOUNCE_SYNC_MS = 900;

function mergeCloudSettings(remoteSettings?: Partial<AppSettings>): AppSettings {
  if (!remoteSettings) return DEFAULT_SETTINGS;
  return {
    theme: remoteSettings.theme ?? DEFAULT_SETTINGS.theme,
    tmdbApiKey: remoteSettings.tmdbApiKey ?? '',
    geminiApiKey: remoteSettings.geminiApiKey ?? '',
    services:
      Array.isArray(remoteSettings.services) && remoteSettings.services.length > 0
        ? remoteSettings.services
        : DEFAULT_SETTINGS.services,
  };
}

export function App() {
  const [works, setWorks] = useState<Work[]>(() => theaterStorage.loadWorks());
  const [settings, setSettings] = useState<AppSettings>(() => theaterStorage.loadSettings());

  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);

  // Modals
  const [showWorkForm, setShowWorkForm] = useState(false);
  const [editingWork, setEditingWork] = useState<Work | undefined>(undefined);
  const [showMovieCard, setShowMovieCard] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Supabase Auth & Sync State
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [syncError, setSyncError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState('');

  // Refs to prevent sync loops and track latest local/remote state
  const worksRef = useRef(works);
  const settingsRef = useRef(settings);
  const cloudReadyRef = useRef(false);
  const skipNextAutoSaveRef = useRef(false);
  const lastSyncedAtRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  worksRef.current = works;
  settingsRef.current = settings;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3800);
  }, []);

  // Persist to localStorage cache always
  useEffect(() => {
    theaterStorage.saveWorks(works);
  }, [works]);

  useEffect(() => {
    theaterStorage.saveSettings(settings);
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings]);

  // Apply remote cloud snapshot safely without triggering a bounce-back upsert
  const applyRemoteRow = useCallback((row: CloudUserDataRow) => {
    skipNextAutoSaveRef.current = true;
    if (Array.isArray(row.works)) {
      setWorks(row.works);
    }
    if (row.settings) {
      setSettings(mergeCloudSettings(row.settings));
    }
    lastSyncedAtRef.current = row.updated_at;
    setLastSyncedAt(row.updated_at);
    setSyncStatus('synced');
    setSyncError('');
  }, []);

  // Pull latest cloud data (used on login, focus/visibilitychange, and manual sync)
  const syncFromCloud = useCallback(
    async (targetUser: User, options: { allowInitialMigration?: boolean; silent?: boolean } = {}) => {
      const { allowInitialMigration = false, silent = false } = options;
      if (!silent) {
        setSyncStatus('syncing');
      }
      setSyncError('');

      try {
        const remote = await fetchCloudUserData(targetUser.id);
        const localWorks = worksRef.current;
        const localSettings = settingsRef.current;

        // First-login smart migration: if cloud is empty and local has data, upload local data
        const cloudIsEmpty = !remote || !Array.isArray(remote.works) || remote.works.length === 0;
        if (allowInitialMigration && cloudIsEmpty && localWorks.length > 0) {
          const uploadedAt = await upsertCloudUserData(targetUser.id, localWorks, localSettings);
          lastSyncedAtRef.current = uploadedAt;
          setLastSyncedAt(uploadedAt);
          setSyncStatus('synced');
          cloudReadyRef.current = true;
          showToast('ローカルデータをクラウドへ初回移行しました！');
          return;
        }

        if (remote) {
          // On focus refresh, only overwrite if remote is strictly newer than our last synced timestamp
          const isNewer =
            !lastSyncedAtRef.current ||
            new Date(remote.updated_at).getTime() > new Date(lastSyncedAtRef.current).getTime();

          if (allowInitialMigration || isNewer) {
            applyRemoteRow(remote);
          } else {
            setSyncStatus('synced');
          }
        } else {
          setSyncStatus('synced');
        }
        cloudReadyRef.current = true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'クラウド同期に失敗しました。';
        setSyncError(msg);
        setSyncStatus('error');
        cloudReadyRef.current = true;
      }
    },
    [applyRemoteRow, showToast]
  );

  // Listen to Supabase Auth session
  useEffect(() => {
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      if (!sessionUser) {
        setSyncStatus('local');
        cloudReadyRef.current = false;
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (!nextUser) {
        cloudReadyRef.current = false;
        lastSyncedAtRef.current = null;
        setLastSyncedAt(null);
        setSyncStatus('local');
        setSyncError('');
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // When logged in: perform initial fetch/migration + Realtime subscription + window focus refresh
  useEffect(() => {
    if (!user) return;

    cloudReadyRef.current = false;
    void syncFromCloud(user, { allowInitialMigration: true });

    const channel = subscribeToCloudUserData(user.id, (remoteRow) => {
      const isNewer =
        !lastSyncedAtRef.current ||
        new Date(remoteRow.updated_at).getTime() > new Date(lastSyncedAtRef.current).getTime();
      if (isNewer) {
        applyRemoteRow(remoteRow);
      }
    });

    const handleFocusRefresh = () => {
      if (document.visibilityState === 'hidden') return;
      if (debounceTimerRef.current !== null) return; // avoid clobbering active local edit
      void syncFromCloud(user, { allowInitialMigration: false, silent: true });
    };

    window.addEventListener('focus', handleFocusRefresh);
    document.addEventListener('visibilitychange', handleFocusRefresh);

    return () => {
      window.removeEventListener('focus', handleFocusRefresh);
      document.removeEventListener('visibilitychange', handleFocusRefresh);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [user, syncFromCloud, applyRemoteRow]);

  // Debounced auto-save to Supabase whenever works or settings change while logged in
  useEffect(() => {
    if (!user || !cloudReadyRef.current) return;

    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    setSyncStatus('syncing');
    debounceTimerRef.current = window.setTimeout(async () => {
      debounceTimerRef.current = null;
      try {
        const updatedAt = await upsertCloudUserData(
          user.id,
          worksRef.current,
          settingsRef.current
        );
        lastSyncedAtRef.current = updatedAt;
        setLastSyncedAt(updatedAt);
        setSyncStatus('synced');
        setSyncError('');
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'クラウド保存に失敗しました。');
        setSyncStatus('error');
      }
    }, DEBOUNCE_SYNC_MS);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [works, settings, user]);

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    showToast('ログアウトしました（ローカルモードに切り替えました）');
  };

  const handleManualSync = async () => {
    if (!user) return;
    setSyncStatus('syncing');
    setSyncError('');
    try {
      const updatedAt = await upsertCloudUserData(user.id, worksRef.current, settingsRef.current);
      lastSyncedAtRef.current = updatedAt;
      setLastSyncedAt(updatedAt);
      setSyncStatus('synced');
      showToast('クラウドと最新データを同期しました！');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : '同期に失敗しました。');
      setSyncStatus('error');
    }
  };

  const selectedWork = useMemo(
    () => works.find((w) => w.id === selectedWorkId) ?? null,
    [works, selectedWorkId]
  );

  const favoriteSongCount = useMemo(
    () => works.reduce((sum, w) => sum + w.soundtracks.filter((s) => s.isFavorite).length, 0),
    [works]
  );

  const handleSelectWork = (workId: string) => {
    setSelectedWorkId(workId);
    setCurrentPage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveWork = (saved: Work) => {
    setWorks((prev) => {
      const exists = prev.some((w) => w.id === saved.id);
      if (exists) {
        return prev.map((w) => (w.id === saved.id ? saved : w));
      }
      return [saved, ...prev];
    });
    setShowWorkForm(false);
    setEditingWork(undefined);
    setSelectedWorkId(saved.id);
    setCurrentPage('detail');
  };

  const handleUpdateWork = (updated: Work) => {
    setWorks((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
  };

  const handleDeleteWork = (workId: string) => {
    setWorks((prev) => prev.filter((w) => w.id !== workId));
    setSelectedWorkId(null);
    setCurrentPage('home');
  };

  const handleUpdateSongSuno = (workId: string, songId: string, suno: SunoMeta) => {
    setWorks((prev) =>
      prev.map((w) =>
        w.id === workId
          ? {
              ...w,
              updatedAt: new Date().toISOString(),
              soundtracks: w.soundtracks.map((s) =>
                s.id === songId ? { ...s, suno } : s
              ),
            }
          : w
      )
    );
  };

  const handleToggleFavoriteSong = (workId: string, songId: string) => {
    setWorks((prev) =>
      prev.map((w) =>
        w.id === workId
          ? {
              ...w,
              updatedAt: new Date().toISOString(),
              soundtracks: w.soundtracks.map((s) =>
                s.id === songId ? { ...s, isFavorite: !s.isFavorite } : s
              ),
            }
          : w
      )
    );
  };

  const handleCycleTheme = () => {
    const idx = THEME_ORDER.indexOf(settings.theme);
    const nextTheme = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    setSettings((prev) => ({ ...prev, theme: nextTheme }));
  };

  const handleExportJson = () => {
    const backup = theaterStorage.createBackup(works, settings);
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pentas-theater-backup-${todayIsoDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (jsonText: string) => {
    const parsed = theaterStorage.parseBackup(jsonText);
    setWorks(parsed.works);
    setSettings(parsed.settings);
    setCurrentPage('home');
    setSelectedWorkId(null);
  };

  const handleResetSampleData = () => {
    setWorks(INITIAL_SAMPLE_WORKS);
    setSettings(DEFAULT_SETTINGS);
    setSelectedWorkId(null);
    setCurrentPage('home');
  };

  return (
    <div className="app-bg overflow-x-hidden">
      {/* Ambient decorative bokeh orbs for Glass UI depth */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl"
          style={{ background: 'var(--bg-orb-1)' }}
        />
        <div
          className="absolute top-1/3 -right-24 w-96 h-96 rounded-full blur-3xl"
          style={{ background: 'var(--bg-orb-2)' }}
        />
        <div
          className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full blur-3xl"
          style={{ background: 'var(--bg-orb-3)' }}
        />
      </div>

      {/* Floating Sync Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 glass-panel-strong rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-xl border">
          {toastMessage}
        </div>
      )}

      <div className="relative z-10 min-h-screen flex flex-col">
        <Navbar
          currentPage={currentPage}
          onNavigate={(page) => {
            setCurrentPage(page);
            if (page !== 'detail') setSelectedWorkId(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenAddWork={() => {
            setEditingWork(undefined);
            setShowWorkForm(true);
          }}
          favoriteSongCount={favoriteSongCount}
          theme={settings.theme}
          onCycleTheme={handleCycleTheme}
          userEmail={user?.email ?? null}
          syncStatus={syncStatus}
          onOpenAuth={() => setShowAuthModal(true)}
        />

        <main className="flex-1">
          {currentPage === 'home' && (
            <HomeView
              works={works}
              services={settings.services}
              onSelectWork={handleSelectWork}
              onOpenAddWork={() => {
                setEditingWork(undefined);
                setShowWorkForm(true);
              }}
            />
          )}

          {currentPage === 'detail' && selectedWork && (
            <WorkDetailView
              work={selectedWork}
              services={settings.services}
              geminiApiKey={settings.geminiApiKey}
              onBack={() => setCurrentPage('home')}
              onUpdateWork={handleUpdateWork}
              onEditWork={() => {
                setEditingWork(selectedWork);
                setShowWorkForm(true);
              }}
              onDeleteWork={handleDeleteWork}
              onOpenMovieCard={() => setShowMovieCard(true)}
            />
          )}

          {currentPage === 'favorites' && (
            <FavoriteSongsView
              works={works}
              onUpdateSongSuno={handleUpdateSongSuno}
              onToggleFavoriteSong={handleToggleFavoriteSong}
              onSelectWork={handleSelectWork}
            />
          )}

          {currentPage === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={setSettings}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onResetSampleData={handleResetSampleData}
              userEmail={user?.email ?? null}
              syncStatus={syncStatus}
              syncError={syncError}
              lastSyncedAt={lastSyncedAt}
              onOpenAuth={() => setShowAuthModal(true)}
              onSignOut={handleSignOut}
              onManualSync={handleManualSync}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Work Modal */}
      {showWorkForm && (
        <WorkFormModal
          initialWork={editingWork}
          tmdbApiKey={settings.tmdbApiKey}
          services={settings.services}
          onSave={handleSaveWork}
          onClose={() => {
            setShowWorkForm(false);
            setEditingWork(undefined);
          }}
        />
      )}

      {/* Movie Card Generator Modal */}
      {showMovieCard && selectedWork && (
        <MovieCardModal
          work={selectedWork}
          onClose={() => setShowMovieCard(false)}
        />
      )}

      {/* Supabase Auth Modal */}
      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={() => showToast('ログインしました！クラウド同期を開始します')}
        />
      )}
    </div>
  );
}

export default App;

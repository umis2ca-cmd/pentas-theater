import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Cloud,
  CloudAlert,
  CloudOff,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Tv,
  Upload,
  Wifi,
} from 'lucide-react';
import { generateId } from '../services/storage';
import {
  isSupabaseConfigured,
  supabaseUrl,
  testSupabaseConnection,
  THEATER_USER_DATA_SQL,
  type CloudSyncStatus,
  type ConnectionTestResult,
} from '../services/supabase';
import type { AppSettings, ThemeId } from '../types/theater';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
  onResetSampleData: () => void;
  userEmail: string | null;
  syncStatus: CloudSyncStatus;
  syncError: string;
  lastSyncedAt: string | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onManualSync: () => void;
}

const THEME_OPTIONS: Array<{
  id: ThemeId;
  name: string;
  desc: string;
  preview: string;
  accent: string;
}> = [
  {
    id: 'sakura',
    name: 'サクラピンク（デフォルト）',
    desc: '淡い桜とクリームの明るいガラスUI',
    preview: 'linear-gradient(135deg, #fff1f5, #fce7f3, #fef3e8)',
    accent: '#ec4899',
  },
  {
    id: 'midnight',
    name: 'ミッドナイトシアター',
    desc: '映画館の余韻に浸るダークガラスUI',
    preview: 'linear-gradient(135deg, #0b0e1a, #1e1428, #0f172a)',
    accent: '#f472b6',
  },
  {
    id: 'latte',
    name: 'カフェラテ',
    desc: '珈琲とキャラメルの落ち着いた温もりUI',
    preview: 'linear-gradient(135deg, #fdf8f2, #f5e6d3, #efe0cc)',
    accent: '#b45309',
  },
];

export function SettingsView({
  settings,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onResetSampleData,
  userEmail,
  syncStatus,
  syncError,
  lastSyncedAt,
  onOpenAuth,
  onSignOut,
  onManualSync,
}: SettingsViewProps) {
  const [showTmdbKey, setShowTmdbKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [customServiceName, setCustomServiceName] = useState('');
  const [customServiceColor, setCustomServiceColor] = useState('#ec4899');
  const [statusMessage, setStatusMessage] = useState('');
  const [testingConn, setTestingConn] = useState(false);
  const [connResult, setConnResult] = useState<ConnectionTestResult | null>(null);
  const [showSqlGuide, setShowSqlGuide] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleTestConnection = async () => {
    setTestingConn(true);
    try {
      const res = await testSupabaseConnection();
      setConnResult(res);
    } finally {
      setTestingConn(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(THEATER_USER_DATA_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // ignore
    }
  };

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 3200);
  };

  const toggleService = (id: string) => {
    onUpdateSettings({
      ...settings,
      services: settings.services.map((s) =>
        s.id === id ? { ...s, subscribed: !s.subscribed } : s
      ),
    });
  };

  const addCustomService = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customServiceName.trim();
    if (!trimmed) return;
    if (settings.services.some((s) => s.name === trimmed)) {
      flashStatus('同じ名前のサービスがすでに存在します。');
      return;
    }
    onUpdateSettings({
      ...settings,
      services: [
        ...settings.services,
        {
          id: generateId('srv'),
          name: trimmed,
          color: customServiceColor,
          textColor: '#ffffff',
          subscribed: true,
          isCustom: true,
        },
      ],
    });
    setCustomServiceName('');
    flashStatus(`「${trimmed}」を追加しました。`);
  };

  const removeCustomService = (id: string) => {
    onUpdateSettings({
      ...settings,
      services: settings.services.filter((s) => s.id !== id),
    });
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      onImportJson(text);
      flashStatus('JSONバックアップをインポートしました！');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'インポートに失敗しました。');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-3 sm:px-6 pt-5 pb-28 md:pb-14 space-y-5">
      {/* Header */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold">マイシアター設定</h1>
        <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          クラウド同期、テーマ、契約中の配信サブスク、外部APIキー、データバックアップを管理できます。
        </p>
        {statusMessage && (
          <div className="mt-3 px-3.5 py-2 rounded-xl mood-pill text-xs font-semibold inline-block">
            {statusMessage}
          </div>
        )}
      </section>

      {/* Supabase Cloud Sync & Account */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg flex items-center gap-2">
              <Cloud className="w-5 h-5" style={{ color: 'var(--accent)' }} />
              Supabase クラウド同期＆アカウント
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              ログインすると作品データ・推し曲・設定を PC と Android スマホ間で自動リアルタイム同期します。
            </p>
          </div>

          <span
            className="px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
            style={
              syncStatus === 'synced'
                ? { background: 'rgba(16, 185, 129, 0.16)', color: '#059669' }
                : syncStatus === 'syncing'
                  ? { background: 'var(--accent-soft)', color: 'var(--accent-text)' }
                  : syncStatus === 'error'
                    ? { background: 'rgba(244, 63, 94, 0.16)', color: '#e11d48' }
                    : { background: 'var(--glass-bg-subtle)', color: 'var(--text-secondary)' }
            }
          >
            {syncStatus === 'syncing' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : syncStatus === 'synced' ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : syncStatus === 'error' ? (
              <CloudAlert className="w-3.5 h-3.5" />
            ) : (
              <CloudOff className="w-3.5 h-3.5" />
            )}
            {syncStatus === 'syncing'
              ? '同期中...'
              : syncStatus === 'synced'
                ? 'クラウド同期済み'
                : syncStatus === 'error'
                  ? '同期エラー'
                  : 'ローカルモード'}
          </span>
        </div>

        {/* Status Info Box */}
        <div className="glass-panel-subtle rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <div className="opacity-70 mb-0.5">ログイン状態</div>
            <div className="font-semibold">
              {userEmail ? userEmail : '未ログイン（この端末のlocalStorageのみ保存）'}
            </div>
          </div>
          <div>
            <div className="opacity-70 mb-0.5">Supabase環境変数 / 接続先</div>
            <div className="font-mono-ticket truncate">
              {isSupabaseConfigured ? supabaseUrl : '未設定（.env未構成）'}
            </div>
          </div>
          {lastSyncedAt && (
            <div className="sm:col-span-2 pt-2 border-t flex items-center justify-between" style={{ borderColor: 'var(--divider)' }}>
              <span className="opacity-70">最終クラウド同期</span>
              <span className="font-mono-ticket font-semibold">
                {new Date(lastSyncedAt).toLocaleString('ja-JP')}
              </span>
            </div>
          )}
        </div>

        {syncError && (
          <div className="rounded-2xl p-3 text-xs bg-rose-500/15 border border-rose-400/35 text-rose-700">
            同期エラー: {syncError}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {userEmail ? (
            <>
              <button
                type="button"
                onClick={onManualSync}
                disabled={syncStatus === 'syncing'}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
              >
                <RefreshCw className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                今すぐ同期
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2 rounded-xl glass-panel-subtle text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                ログアウト（ローカルへ切替）
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-sm flex items-center gap-1.5 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
            >
              <LogIn className="w-4 h-4" />
              ログイン / 新規登録
            </button>
          )}

          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testingConn}
            className="px-4 py-2 rounded-xl glass-panel-subtle text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {testingConn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wifi className="w-4 h-4" />
            )}
            接続テスト
          </button>

          <button
            type="button"
            onClick={() => setShowSqlGuide((v) => !v)}
            className="ml-auto text-xs underline opacity-75 hover:opacity-100 cursor-pointer"
          >
            {showSqlGuide ? 'テーブル作成SQLを閉じる' : 'テーブル作成SQLを表示'}
          </button>
        </div>

        {/* Connection Test Result */}
        {connResult && (
          <div
            className={`rounded-2xl p-3.5 text-xs space-y-1 border ${
              connResult.ok
                ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-700'
                : 'bg-amber-500/12 border-amber-400/35 text-amber-800'
            }`}
          >
            <div className="font-bold">{connResult.message}</div>
            {connResult.details && <div className="opacity-90">{connResult.details}</div>}
          </div>
        )}

        {/* Collapsible SQL Guide */}
        {showSqlGuide && (
          <div className="glass-panel-subtle rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">
                Supabase SQL Editor 用テーブル作成SQL（theater_user_data）
              </span>
              <button
                type="button"
                onClick={handleCopySql}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                {copiedSql ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    コピー済！
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    SQLをコピー
                  </>
                )}
              </button>
            </div>
            <pre className="text-[11px] font-mono-ticket overflow-x-auto p-3 rounded-xl bg-black/80 text-pink-100 leading-relaxed">
              {THEATER_USER_DATA_SQL}
            </pre>
          </div>
        )}
      </section>

      {/* Theme Switcher */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display font-bold text-base sm:text-lg flex items-center gap-2">
          <Palette className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          デザインテーマ切り替え
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {THEME_OPTIONS.map((t) => {
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: t.id })}
                className="text-left rounded-2xl p-3.5 transition glass-panel-subtle hover:scale-[1.01] cursor-pointer"
                style={
                  active
                    ? {
                        border: `2px solid var(--accent)`,
                        boxShadow: '0 8px 24px rgba(236, 72, 153, 0.2)',
                      }
                    : undefined
                }
              >
                <div
                  className="h-14 rounded-xl mb-3 flex items-end justify-end p-2 border border-white/40"
                  style={{ background: t.preview }}
                >
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-white shadow"
                    style={{ background: t.accent }}
                  >
                    {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                </div>
                <div className="font-display font-bold text-sm">{t.name}</div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {t.desc}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Subscribed Streaming Services */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-base sm:text-lg flex items-center gap-2">
            <Tv className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            契約中サブスク管理
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            ONにしたサービスは作品詳細ページで鮮やかなブランドカラー＋チェックマーク付きで強調表示されます。
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {settings.services.map((srv) => (
            <div
              key={srv.id}
              className="flex items-center justify-between gap-1.5 rounded-2xl p-2.5 glass-panel-subtle"
            >
              <button
                type="button"
                onClick={() => toggleService(srv.id)}
                className="flex-1 flex items-center gap-2 text-left cursor-pointer min-w-0"
              >
                <span
                  className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition"
                  style={
                    srv.subscribed
                      ? { background: srv.color, color: srv.textColor ?? '#fff' }
                      : {
                          background: 'transparent',
                          border: '1.5px solid var(--text-muted)',
                          opacity: 0.5,
                        }
                  }
                >
                  {srv.subscribed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
                <span
                  className={`text-xs sm:text-sm font-semibold truncate ${
                    srv.subscribed ? '' : 'opacity-55'
                  }`}
                >
                  {srv.name}
                </span>
              </button>

              {srv.isCustom && (
                <button
                  type="button"
                  onClick={() => removeCustomService(srv.id)}
                  className="p-1 opacity-50 hover:opacity-100 hover:text-red-500 cursor-pointer"
                  title="カスタムサービスを削除"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Add Custom Service */}
        <form onSubmit={addCustomService} className="flex flex-wrap items-center gap-2 pt-2">
          <input
            type="text"
            value={customServiceName}
            onChange={(e) => setCustomServiceName(e.target.value)}
            placeholder="カスタムサービスを追加（例：DMM TV、WOWOW、帝国劇場）"
            className="flex-1 min-w-[200px] glass-input rounded-xl px-3.5 py-2 text-xs sm:text-sm"
          />
          <input
            type="color"
            value={customServiceColor}
            onChange={(e) => setCustomServiceColor(e.target.value)}
            title="ブランドカラーを選択"
            className="w-10 h-9 rounded-xl cursor-pointer border-0 bg-transparent"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white flex items-center gap-1 cursor-pointer"
            style={{ background: 'var(--accent)' }}
          >
            <Plus className="w-4 h-4" />
            追加
          </button>
        </form>
      </section>

      {/* API Keys */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-base sm:text-lg flex items-center gap-2">
            <KeyRound className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            外部APIキー設定（ローカルブラウザ保存）
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            キーはお使いのブラウザのローカルストレージにのみ保存されます。未設定のままでもモック検索やローカル生成で全機能が使えます。
          </p>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">
              TMDB APIキー（v3 API Key）
            </label>
            <div className="relative">
              <input
                type={showTmdbKey ? 'text' : 'password'}
                value={settings.tmdbApiKey}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, tmdbApiKey: e.target.value })
                }
                placeholder="例: a1b2c3d4e5f6..."
                className="w-full glass-input rounded-xl pl-3.5 pr-10 py-2.5 text-sm font-mono-ticket"
              />
              <button
                type="button"
                onClick={() => setShowTmdbKey((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
              >
                {showTmdbKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">
              Gemini APIキー（任意・ネタバレなしAI紹介文生成用）
            </label>
            <div className="relative">
              <input
                type={showGeminiKey ? 'text' : 'password'}
                value={settings.geminiApiKey}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, geminiApiKey: e.target.value })
                }
                placeholder="AIza..."
                className="w-full glass-input rounded-xl pl-3.5 pr-10 py-2.5 text-sm font-mono-ticket"
              />
              <button
                type="button"
                onClick={() => setShowGeminiKey((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
              >
                {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Data Backup */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-base sm:text-lg flex items-center gap-2">
            <Database className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            データバックアップ（JSONエクスポート / インポート）
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            全作品・視聴記録・推し曲メモ・設定をJSONファイルとして保存・復元できます。PCとスマホ間のデータ移行にも便利です。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onExportJson();
              flashStatus('バックアップJSONをダウンロードしました！');
            }}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-md flex items-center gap-2 cursor-pointer"
            style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
          >
            <Download className="w-4 h-4" />
            JSONエクスポート
          </button>

          <label className="px-4 py-2.5 rounded-xl glass-panel-subtle text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer hover:scale-[1.01] transition">
            <Upload className="w-4 h-4" />
            JSONインポート
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => handleImportFile(e.target.files?.[0])}
            />
          </label>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('データを初期サンプル状態にリセットしますか？')) {
                onResetSampleData();
                flashStatus('初期サンプルデータにリセットしました。');
              }
            }}
            className="ml-auto px-3.5 py-2.5 rounded-xl glass-panel-subtle text-xs font-medium opacity-75 hover:opacity-100 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            サンプルに初期化
          </button>
        </div>
      </section>
    </div>
  );
}

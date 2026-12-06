import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Check,
  Copy,
  Disc3,
  Edit3,
  ExternalLink,
  Heart,
  ImagePlus,
  Loader2,
  Music,
  Play,
  Plus,
  Quote,
  Share2,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Tv,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, STATUS_LABELS } from '../data/sampleData';
import { generateSpoilerFreeIntro } from '../services/aiSummary';
import { fileToCompressedDataUrl, generateId } from '../services/storage';
import type {
  FavoriteScene,
  SoundtrackItem,
  StreamingServiceConfig,
  WatchLog,
  WatchStatus,
  Work,
} from '../types/theater';
import {
  formatDotDate,
  getAppleMusicSearchUrl,
  getSpotifySearchUrl,
  todayIsoDate,
} from '../utils/musicLinks';

interface WorkDetailViewProps {
  work: Work;
  services: StreamingServiceConfig[];
  geminiApiKey: string;
  onBack: () => void;
  onUpdateWork: (updated: Work) => void;
  onEditWork: () => void;
  onDeleteWork: (workId: string) => void;
  onOpenMovieCard: () => void;
}

type DetailTab = 'overview' | 'review' | 'logs' | 'soundtrack';

export function WorkDetailView({
  work,
  services,
  geminiApiKey,
  onBack,
  onUpdateWork,
  onEditWork,
  onDeleteWork,
  onOpenMovieCard,
}: WorkDetailViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [showTrailerModal, setShowTrailerModal] = useState(false);

  // Mood tag input
  const [newMoodTag, setNewMoodTag] = useState('');

  // Quick watch log form
  const [logDate, setLogDate] = useState(todayIsoDate());
  const [logService, setLogService] = useState(
    work.streamingProviders[0] || services.find((s) => s.subscribed)?.name || 'Prime Video'
  );
  const [logNote, setLogNote] = useState('');

  // Favorite scene form
  const [showSceneForm, setShowSceneForm] = useState(false);
  const [sceneImageUrl, setSceneImageUrl] = useState('');
  const [sceneQuote, setSceneQuote] = useState('');
  const [sceneMemo, setSceneMemo] = useState('');

  // AI spoiler-free intro state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSourceNotice, setAiSourceNotice] = useState('');
  const [copiedIntro, setCopiedIntro] = useState(false);
  const [copiedAiPrompt, setCopiedAiPrompt] = useState(false);

  // Soundtrack add form
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songRole, setSongRole] = useState('主題歌');

  const serviceMap = useMemo(() => {
    const map = new Map<string, StreamingServiceConfig>();
    for (const s of services) map.set(s.name, s);
    return map;
  }, [services]);

  const sortedLogs = useMemo(
    () => [...work.watchLogs].sort((a, b) => b.date.localeCompare(a.date)),
    [work.watchLogs]
  );

  const patchWork = (partial: Partial<Work>) => {
    onUpdateWork({
      ...work,
      ...partial,
      updatedAt: new Date().toISOString(),
    });
  };

  // Watch logs handlers
  const handleAddWatchLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logDate) return;
    const newLog: WatchLog = {
      id: generateId('log'),
      date: logDate,
      service: logService || 'その他',
      note: logNote.trim() || undefined,
    };
    patchWork({ watchLogs: [newLog, ...work.watchLogs] });
    setLogNote('');
  };

  const handleDeleteWatchLog = (logId: string) => {
    patchWork({ watchLogs: work.watchLogs.filter((l) => l.id !== logId) });
  };

  // Mood tag handlers
  const handleAddMoodTag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newMoodTag.replace(/^#/, '').trim();
    if (!cleaned || work.moodTags.includes(cleaned)) {
      setNewMoodTag('');
      return;
    }
    patchWork({ moodTags: [...work.moodTags, cleaned] });
    setNewMoodTag('');
  };

  const handleRemoveMoodTag = (tag: string) => {
    patchWork({ moodTags: work.moodTags.filter((t) => t !== tag) });
  };

  // Favorite scene handlers
  const handleSceneImageUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1200);
      setSceneImageUrl(dataUrl);
    } catch (err) {
      alert(err instanceof Error ? err.message : '画像の読み込みに失敗しました。');
    }
  };

  const handleAddScene = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sceneQuote.trim() && !sceneImageUrl.trim() && !sceneMemo.trim()) return;
    const newScene: FavoriteScene = {
      id: generateId('scene'),
      imageUrl: sceneImageUrl.trim() || work.backdropUrl || work.posterUrl,
      quote: sceneQuote.trim(),
      memo: sceneMemo.trim(),
      createdAt: new Date().toISOString(),
    };
    patchWork({ favoriteScenes: [newScene, ...work.favoriteScenes] });
    setSceneImageUrl('');
    setSceneQuote('');
    setSceneMemo('');
    setShowSceneForm(false);
  };

  const handleDeleteScene = (sceneId: string) => {
    patchWork({ favoriteScenes: work.favoriteScenes.filter((s) => s.id !== sceneId) });
  };

  // Spoiler-free AI intro generator
  const handleGenerateSpoilerFree = async () => {
    setAiLoading(true);
    setAiSourceNotice('');
    try {
      const generated = await generateSpoilerFreeIntro(work, geminiApiKey);
      patchWork({
        spoilerFreeIntro: {
          catchphrase: generated.catchphrase,
          lines: generated.lines,
        },
      });
      setAiSourceNotice(
        generated.usedGemini
          ? 'Gemini AIでネタバレなし紹介文を生成しました'
          : 'ローカルテンプレートでネタバレなし紹介文を生成しました（設定でGemini APIキーを登録するとAI生成が使えます）'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyIntro = async () => {
    const text = [
      `【${work.title}】`,
      work.spoilerFreeIntro.catchphrase,
      '',
      work.spoilerFreeIntro.lines,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIntro(true);
      setTimeout(() => setCopiedIntro(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyAiPrompt = async () => {
    const categoryLabel = CATEGORY_LABELS[work.category] ?? work.category;
    const genresText = work.genres.length > 0 ? work.genres.join(' / ') : '未設定';
    const synopsisText = work.officialSynopsis.trim() || '（未登録）';
    const reviewNotesText = work.spoilerReview.trim() || '（未登録）';

    const promptText = `以下の作品について、まだ観ていない人が「これ絶対に観たい！」と惹かれるような紹介文を作成してください。
【条件】
・物語の核心や結末に触れるネタバレは完全に避けること
・心に刺さる短いキャッチコピー（1行）と、魅力が伝わる3行あらすじのセットで出力すること
・感情や空気感が伝わるエモーショナルなトーンで書くこと

【作品情報】
・タイトル：${work.title}
・カテゴリ / ジャンル：${categoryLabel} / ${genresText}
・公式あらすじ：${synopsisText}
・私の感想メモ（ネタバレ配慮の参考に）：${reviewNotesText}`;

    try {
      await navigator.clipboard.writeText(promptText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = promptText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedAiPrompt(true);
    setTimeout(() => setCopiedAiPrompt(false), 2200);
  };

  // Soundtrack handlers
  const handleAddSong = (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle.trim()) return;
    const newTrack: SoundtrackItem = {
      id: generateId('ost'),
      title: songTitle.trim(),
      artist: songArtist.trim() || '不明なアーティスト',
      role: songRole.trim() || '劇伴',
      isFavorite: false,
      suno: {
        sceneMemo: '',
        styleTags: '',
        estimatedBpm: '',
        vocalStyle: '',
        metaTags: '',
      },
    };
    patchWork({ soundtracks: [...work.soundtracks, newTrack] });
    setSongTitle('');
    setSongArtist('');
  };

  const handleToggleFavoriteSong = (songId: string) => {
    patchWork({
      soundtracks: work.soundtracks.map((s) =>
        s.id === songId ? { ...s, isFavorite: !s.isFavorite } : s
      ),
    });
  };

  const handleDeleteSong = (songId: string) => {
    patchWork({ soundtracks: work.soundtracks.filter((s) => s.id !== songId) });
  };

  const rewatchLabels = ['低', 'やや低', 'ふつう', '高い', '絶対リピ！'];

  return (
    <div className="pb-28 md:pb-14">
      {/* Hero Banner with Smooth Bottom Gradient Mask */}
      <section className="relative w-full h-[340px] sm:h-[430px] overflow-hidden -mt-16 pt-16">
        {work.backdropUrl || work.posterUrl ? (
          <img
            src={work.backdropUrl || work.posterUrl}
            alt={work.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-pink-400/50 via-purple-400/40 to-amber-300/40" />
        )}
        {/* Smooth gradient melting into page background */}
        <div className="hero-mask absolute inset-0" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/40 to-transparent" />

        {/* Hero Overlay Content */}
        <div className="relative z-10 mx-auto max-w-6xl h-full px-3 sm:px-6 flex flex-col justify-between pb-6 pt-6">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBack}
              className="px-3.5 py-2 rounded-xl bg-black/40 hover:bg-black/55 text-white backdrop-blur-md text-xs sm:text-sm font-medium flex items-center gap-1.5 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              シアター棚へ戻る
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onEditWork}
                className="p-2 sm:px-3 sm:py-2 rounded-xl bg-black/40 hover:bg-black/55 text-white backdrop-blur-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span className="hidden sm:inline">編集</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`「${work.title}」を削除しますか？`)) {
                    onDeleteWork(work.id);
                  }
                }}
                className="p-2 rounded-xl bg-black/40 hover:bg-red-500/80 text-white backdrop-blur-md transition cursor-pointer"
                title="作品を削除"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              {/* Portrait Poster Thumbnail */}
              {work.posterUrl && (
                <div className="hidden sm:block w-28 md:w-32 aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border-2 border-white/70 shrink-0">
                  <img
                    src={work.posterUrl}
                    alt={work.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-black/55 text-white backdrop-blur-md">
                    {CATEGORY_LABELS[work.category]}
                  </span>
                  {work.genres
                    .filter((g) => g !== CATEGORY_LABELS[work.category])
                    .map((g) => (
                      <span
                        key={g}
                        className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/75 text-slate-800 backdrop-blur-md"
                      >
                        {g}
                      </span>
                    ))}
                </div>

                <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight drop-shadow-sm">
                  {work.title}
                </h1>

                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium opacity-85">
                  {work.releaseYear && <span>{work.releaseYear}年</span>}
                  {work.runtimeText && <span>• {work.runtimeText}</span>}
                  {work.originalTitle && <span className="opacity-75">• {work.originalTitle}</span>}
                </div>

                {work.catchphrase && (
                  <p className="text-xs sm:text-sm font-medium italic pt-0.5" style={{ color: 'var(--accent-text)' }}>
                    「{work.catchphrase}」
                  </p>
                )}
              </div>
            </div>

            {/* Primary Actions: Status + Movie Card */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                value={work.status}
                onChange={(e) => patchWork({ status: e.target.value as WatchStatus })}
                className="glass-panel-strong rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                <option value="watchlist">{STATUS_LABELS.watchlist}</option>
                <option value="watching">{STATUS_LABELS.watching}</option>
                <option value="completed">{STATUS_LABELS.completed}</option>
                <option value="rewatch">{STATUS_LABELS.rewatch}</option>
              </select>

              <button
                type="button"
                onClick={onOpenMovieCard}
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-lg hover:opacity-95 active:scale-[0.98] transition flex items-center gap-1.5 cursor-pointer"
                style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
              >
                <Share2 className="w-4 h-4" />
                ムービーカード作成
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="mx-auto max-w-6xl px-3 sm:px-6 space-y-5 mt-2">
        {/* 4 Tabs */}
        <div className="glass-panel rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'overview', label: '概要' },
              { id: 'review', label: '感想・考察' },
              { id: 'logs', label: `視聴記録 (${work.watchLogs.length})` },
              { id: 'soundtrack', label: `サントラ・音楽 (${work.soundtracks.length})` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex-1 shrink-0 whitespace-nowrap py-2.5 px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer"
                style={
                  active
                    ? {
                        background: 'var(--accent)',
                        color: '#ffffff',
                        boxShadow: '0 4px 12px rgba(236, 72, 153, 0.25)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left / Main Column */}
            <div className="lg:col-span-7 space-y-5">
              {/* Widget 1: Rating & Watchlist */}
              <div className="glass-panel rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base flex items-center gap-2">
                    <Heart className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    評価＆ウォッチリスト
                  </h2>
                  <button
                    type="button"
                    onClick={() => patchWork({ inWatchlist: !work.inWatchlist })}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                    style={
                      work.inWatchlist
                        ? { background: 'var(--accent)', color: '#fff' }
                        : {
                            background: 'var(--glass-bg-subtle)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--divider)',
                          }
                    }
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${work.inWatchlist ? 'fill-current' : ''}`} />
                    {work.inWatchlist ? 'ウォッチリスト保存済' : 'ウォッチリストに保存'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Favorite Hearts */}
                  <div className="glass-panel-subtle rounded-2xl p-3.5 space-y-2">
                    <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      お気に入り度（{work.favoriteRating} / 5）
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            patchWork({ favoriteRating: work.favoriteRating === n ? 0 : n })
                          }
                          className="p-1 hover:scale-110 transition cursor-pointer"
                        >
                          <Heart
                            className={`w-6 h-6 transition ${
                              n <= work.favoriteRating
                                ? 'fill-pink-500 text-pink-500'
                                : 'opacity-30'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rewatch Desire */}
                  <div className="glass-panel-subtle rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      <span>また観たい度</span>
                      <span className="font-semibold" style={{ color: 'var(--accent-text)' }}>
                        {rewatchLabels[Math.max(0, work.rewatchRating - 1)]}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => patchWork({ rewatchRating: n })}
                          className="p-0.5 hover:scale-110 transition cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              n <= work.rewatchRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'opacity-30'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={work.rewatchRating}
                      onChange={(e) => patchWork({ rewatchRating: Number(e.target.value) })}
                      className="w-full accent-pink-500 cursor-pointer"
                    />
                  </div>
                </div>

                {work.officialSynopsis && (
                  <div className="pt-2 border-t text-xs sm:text-sm leading-relaxed" style={{ borderColor: 'var(--divider)', color: 'var(--text-secondary)' }}>
                    {work.officialSynopsis}
                  </div>
                )}
              </div>

              {/* Widget 5: Favorite Scenes Gallery */}
              <div className="glass-panel rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base flex items-center gap-2">
                    <Quote className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    好きなシーンギャラリー
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowSceneForm((v) => !v)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    style={{
                      background: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    シーンを追加
                  </button>
                </div>

                {showSceneForm && (
                  <form
                    onSubmit={handleAddScene}
                    className="glass-panel-subtle rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={sceneImageUrl}
                        onChange={(e) => setSceneImageUrl(e.target.value)}
                        placeholder="シーン画像URL（未入力なら作品の背景画像を使用）"
                        className="flex-1 glass-input rounded-xl px-3 py-2 text-xs"
                      />
                      <label className="px-3 py-2 rounded-xl glass-panel text-xs font-medium flex items-center gap-1 cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        アップロード
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleSceneImageUpload(e.target.files?.[0])}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={sceneQuote}
                      onChange={(e) => setSceneQuote(e.target.value)}
                      placeholder="印象的なセリフ・名言（例：「また、どこかで」）"
                      className="w-full glass-input rounded-xl px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={sceneMemo}
                      onChange={(e) => setSceneMemo(e.target.value)}
                      placeholder="一言メモ（話数や演出の好きなポイントなど）"
                      className="w-full glass-input rounded-xl px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowSceneForm(false)}
                        className="px-3 py-1.5 rounded-xl text-xs cursor-pointer"
                      >
                        キャンセル
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                        style={{ background: 'var(--accent)' }}
                      >
                        保存する
                      </button>
                    </div>
                  </form>
                )}

                {work.favoriteScenes.length === 0 ? (
                  <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>
                    お気に入りのカットや印象的な名言を追加すると、ポラロイド風ムービーカードにも使えます。
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {work.favoriteScenes.map((scene) => (
                      <div
                        key={scene.id}
                        className="glass-panel-subtle rounded-2xl overflow-hidden group relative flex flex-col"
                      >
                        <div className="relative aspect-[16/10] bg-black/10 overflow-hidden">
                          {scene.imageUrl ? (
                            <img
                              src={scene.imageUrl}
                              alt={scene.quote || 'Favorite scene'}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImagePlus className="w-6 h-6 opacity-35" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteScene(scene.id)}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                            title="シーンを削除"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="p-3.5 space-y-1.5 flex-1">
                          {scene.quote && (
                            <p className="font-handwriting text-sm font-semibold leading-snug">
                              {scene.quote}
                            </p>
                          )}
                          {scene.memo && (
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                              {scene.memo}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Widget 6: Mood Tags */}
              <div className="glass-panel rounded-3xl p-5 space-y-3.5">
                <h2 className="font-display font-bold text-base flex items-center gap-2">
                  <Tag className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  この作品の雰囲気（ムードタグ）
                </h2>
                <div className="flex flex-wrap gap-2">
                  {work.moodTags.map((tag) => (
                    <span
                      key={tag}
                      className="mood-pill px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveMoodTag(tag)}
                        className="opacity-60 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {work.moodTags.length === 0 && (
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      まだムードタグがありません
                    </span>
                  )}
                </div>
                <form onSubmit={handleAddMoodTag} className="flex gap-2">
                  <input
                    type="text"
                    value={newMoodTag}
                    onChange={(e) => setNewMoodTag(e.target.value)}
                    placeholder="タグを追加（例：夕焼け、余韻、熱血）"
                    className="flex-1 glass-input rounded-xl px-3.5 py-2 text-xs sm:text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                    style={{ background: 'var(--accent)' }}
                  >
                    追加
                  </button>
                </form>
              </div>
            </div>

            {/* Right Sidebar Column */}
            <div className="lg:col-span-5 space-y-5">
              {/* Widget 2: Watch History Timeline Excerpt */}
              <div className="glass-panel rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base flex items-center gap-2">
                    <Calendar className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    視聴履歴タイムライン
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="text-xs font-semibold hover:underline cursor-pointer"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    全件表示 ({work.watchLogs.length})
                  </button>
                </div>

                {sortedLogs.length === 0 ? (
                  <p className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>
                    まだ視聴履歴がありません。下のフォームから簡単に記録できます。
                  </p>
                ) : (
                  <div className="relative pl-4 space-y-3 border-l-2" style={{ borderColor: 'var(--accent-border)' }}>
                    {sortedLogs.slice(0, 3).map((log, idx) => (
                      <div key={log.id} className="relative">
                        <span
                          className="w-2.5 h-2.5 rounded-full absolute -left-[21px] top-1.5 ring-4 ring-white/50"
                          style={{ background: 'var(--accent)' }}
                        />
                        <div className="text-xs font-semibold flex flex-wrap items-center gap-1.5">
                          <span className="font-mono-ticket">{formatDotDate(log.date)}</span>
                          <span className="mood-pill px-2 py-0.5 rounded-full text-[11px]">
                            {log.service}
                          </span>
                          <span>で視聴</span>
                          {sortedLogs.length > 1 && idx === 0 && (
                            <span className="text-[10px] opacity-70">（最新）</span>
                          )}
                        </div>
                        {log.note && (
                          <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                            {log.note}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Add Watch Log */}
                <form
                  onSubmit={handleAddWatchLog}
                  className="pt-3 border-t space-y-2"
                  style={{ borderColor: 'var(--divider)' }}
                >
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={logDate}
                      onChange={(e) => setLogDate(e.target.value)}
                      className="glass-input rounded-xl px-2.5 py-1.5 text-xs"
                    />
                    <select
                      value={logService}
                      onChange={(e) => setLogService(e.target.value)}
                      className="glass-input rounded-xl px-2.5 py-1.5 text-xs"
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={logNote}
                      onChange={(e) => setLogNote(e.target.value)}
                      placeholder="ひとことメモ（任意）"
                      className="flex-1 glass-input rounded-xl px-3 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white shrink-0 cursor-pointer"
                      style={{ background: 'var(--accent)' }}
                    >
                      記録
                    </button>
                  </div>
                </form>
              </div>

              {/* Widget 3: Streaming Services */}
              <div className="glass-panel rounded-3xl p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base flex items-center gap-2">
                    <Tv className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    配信中のサービス
                  </h2>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    契約中はカラー強調
                  </span>
                </div>

                {work.streamingProviders.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    配信サービスが未登録です。「編集」から追加できます。
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {work.streamingProviders.map((prov) => {
                      const cfg = serviceMap.get(prov);
                      const isSubscribed = cfg?.subscribed ?? false;
                      return (
                        <div
                          key={prov}
                          className="px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
                          style={
                            isSubscribed && cfg
                              ? {
                                  background: cfg.color,
                                  color: cfg.textColor ?? '#ffffff',
                                }
                              : {
                                  background: 'var(--glass-bg-subtle)',
                                  color: 'var(--text-muted)',
                                  border: '1px solid var(--divider)',
                                  opacity: 0.55,
                                }
                          }
                        >
                          {isSubscribed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          <span>{prov}</span>
                          {!isSubscribed && <span className="text-[10px] font-normal">(未契約)</span>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Widget 4: Trailer Mini Player */}
              <div className="glass-panel rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base flex items-center gap-2">
                    <Play className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    予告編ミニプレイヤー
                  </h2>
                  {work.youtubeTrailerKey && (
                    <a
                      href={`https://www.youtube.com/watch?v=${work.youtubeTrailerKey}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 hover:underline"
                      style={{ color: 'var(--accent-text)' }}
                    >
                      YouTube
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {work.youtubeTrailerKey ? (
                  <button
                    type="button"
                    onClick={() => setShowTrailerModal(true)}
                    className="relative w-full aspect-video rounded-2xl overflow-hidden group cursor-pointer bg-black/20"
                  >
                    <img
                      src={`https://img.youtube.com/vi/${work.youtubeTrailerKey}/hqdefault.jpg`}
                      alt="予告編サムネイル"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition flex items-center justify-center">
                      <div className="w-14 h-14 rounded-full bg-white/90 text-pink-600 flex items-center justify-center shadow-xl group-hover:scale-110 transition">
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                      </div>
                    </div>
                  </button>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    YouTube予告編キーが未設定です。「編集」から動画URLを登録できます。
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REVIEW & SPOILER-FREE INTRO */}
        {activeTab === 'review' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Personal Spoiler Review */}
            <div className="glass-panel rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base">自分用の感想・考察メモ</h2>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 font-semibold">
                  ネタバレあり
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                伏線考察や泣いたポイントなど、自分だけの本音メモを自由に書き残せます（自動保存）。
              </p>
              <textarea
                rows={11}
                value={work.spoilerReview}
                onChange={(e) => patchWork({ spoilerReview: e.target.value })}
                placeholder="作品の感想や考察、印象に残った演出などを自由に記録..."
                className="w-full glass-input rounded-2xl p-4 text-sm leading-relaxed resize-y"
              />
            </div>

            {/* Spoiler-Free Intro Generator */}
            <div className="glass-panel rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-base flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    ネタバレなし紹介文（観たくなるあらすじ）
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    未視聴の人におすすめする用。ムービーカードのネタバレ配慮モードにも使われます。
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateSpoilerFree}
                    disabled={aiLoading}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
                  >
                    {aiLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    自動生成する
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyAiPrompt}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold glass-panel-subtle hover:scale-[1.01] transition flex items-center gap-1.5 cursor-pointer"
                    style={
                      copiedAiPrompt
                        ? {
                            background: 'var(--accent-soft)',
                            color: 'var(--accent-text)',
                            borderColor: 'var(--accent-border)',
                          }
                        : undefined
                    }
                  >
                    {copiedAiPrompt ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        コピーしました！
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        AI相談用プロンプトをコピー
                      </>
                    )}
                  </button>
                </div>
              </div>

              {aiSourceNotice && (
                <div className="text-xs px-3 py-2 rounded-xl mood-pill">{aiSourceNotice}</div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">キャッチコピー</label>
                  <input
                    type="text"
                    value={work.spoilerFreeIntro.catchphrase}
                    onChange={(e) =>
                      patchWork({
                        spoilerFreeIntro: {
                          ...work.spoilerFreeIntro,
                          catchphrase: e.target.value,
                        },
                      })
                    }
                    placeholder="観たくなる一言キャッチコピー..."
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">3行紹介文</label>
                  <textarea
                    rows={6}
                    value={work.spoilerFreeIntro.lines}
                    onChange={(e) =>
                      patchWork({
                        spoilerFreeIntro: {
                          ...work.spoilerFreeIntro,
                          lines: e.target.value,
                        },
                      })
                    }
                    placeholder="1行目：導入の魅力&#10;2行目：空気感や見どころ&#10;3行目：こんな人におすすめ"
                    className="w-full glass-input rounded-2xl p-3.5 text-sm leading-relaxed resize-y"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCopyIntro}
                    className="px-3.5 py-2 rounded-xl glass-panel-subtle text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedIntro ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        コピーしました！
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        紹介文をコピー
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: WATCH LOGS */}
        {activeTab === 'logs' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5">
              <form onSubmit={handleAddWatchLog} className="glass-panel rounded-3xl p-5 space-y-3.5">
                <h2 className="font-display font-bold text-base flex items-center gap-2">
                  <Plus className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  視聴記録を追加（リピート鑑賞対応）
                </h2>
                <div>
                  <label className="block text-xs font-semibold mb-1">視聴日</label>
                  <input
                    type="date"
                    required
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">視聴サービス / 劇場</label>
                  <select
                    value={logService}
                    onChange={(e) => setLogService(e.target.value)}
                    className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">鑑賞メモ</label>
                  <textarea
                    rows={3}
                    value={logNote}
                    onChange={(e) => setLogNote(e.target.value)}
                    placeholder="誰と観たか、2周目で気づいた伏線など..."
                    className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl text-sm font-semibold text-white shadow-md cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
                >
                  タイムラインに追加
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 glass-panel rounded-3xl p-5 space-y-4">
              <h2 className="font-display font-bold text-base">
                全視聴履歴タイムライン（計 {sortedLogs.length} 回）
              </h2>
              {sortedLogs.length === 0 ? (
                <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                  まだ視聴記録がありません。
                </p>
              ) : (
                <div className="relative pl-6 space-y-4 border-l-2" style={{ borderColor: 'var(--accent-border)' }}>
                  {sortedLogs.map((log, index) => {
                    const countNum = sortedLogs.length - index;
                    return (
                      <div
                        key={log.id}
                        className="relative glass-panel-subtle rounded-2xl p-4 space-y-1.5"
                      >
                        <span
                          className="w-3 h-3 rounded-full absolute -left-[31px] top-5 ring-4 ring-white/50"
                          style={{ background: 'var(--accent)' }}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                            <span className="font-mono-ticket">{formatDotDate(log.date)}</span>
                            <span className="mood-pill px-2.5 py-0.5 rounded-full text-xs">
                              {log.service}
                            </span>
                            <span className="text-xs opacity-75">
                              {countNum}回目{countNum > 1 ? '（リピート）' : ''}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteWatchLog(log.id)}
                            className="p-1.5 rounded-lg opacity-50 hover:opacity-100 hover:text-red-500 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        {log.note && (
                          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {log.note}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: SOUNDTRACK & MUSIC */}
        {activeTab === 'soundtrack' && (
          <div className="space-y-5">
            {/* Add Song Form */}
            <form
              onSubmit={handleAddSong}
              className="glass-panel rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold mb-1">曲名</label>
                <input
                  type="text"
                  required
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  placeholder="例：夕凪の約束"
                  className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold mb-1">アーティスト / 作曲家</label>
                <input
                  type="text"
                  value={songArtist}
                  onChange={(e) => setSongArtist(e.target.value)}
                  placeholder="例：Haruka Sato"
                  className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">種別</label>
                <select
                  value={songRole}
                  onChange={(e) => setSongRole(e.target.value)}
                  className="w-full glass-input rounded-xl px-3 py-2 text-sm"
                >
                  <option value="主題歌">主題歌</option>
                  <option value="OP">OP</option>
                  <option value="ED">ED</option>
                  <option value="挿入歌">挿入歌</option>
                  <option value="劇伴">劇伴</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl text-sm font-semibold text-white shadow-sm cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
                >
                  楽曲を追加
                </button>
              </div>
            </form>

            {/* Song List */}
            {work.soundtracks.length === 0 ? (
              <div className="glass-panel rounded-3xl p-8 text-center space-y-2">
                <Music className="w-8 h-8 mx-auto opacity-40" />
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  主題歌や劇伴を登録すると、Apple Music / Spotify 検索ボタンと Suno AI 創作メモ連携が使えます。
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {work.soundtracks.map((track) => (
                  <div
                    key={track.id}
                    className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                          style={{
                            background: 'var(--accent-soft)',
                            color: 'var(--accent)',
                          }}
                        >
                          <Disc3 className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-display font-bold text-base">{track.title}</span>
                            {track.role && (
                              <span className="mood-pill text-[10px] px-2 py-0.5 rounded-full">
                                {track.role}
                              </span>
                            )}
                          </div>
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {track.artist}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteSong(track.id)}
                        className="p-1.5 rounded-lg opacity-45 hover:opacity-100 hover:text-red-500 transition cursor-pointer"
                        title="楽曲を削除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--divider)' }}>
                      <div className="flex items-center gap-2">
                        <a
                          href={getAppleMusicSearchUrl(track.title, track.artist)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#FA243C] hover:opacity-90 transition inline-flex items-center gap-1"
                        >
                          Apple Music
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <a
                          href={getSpotifySearchUrl(track.title, track.artist)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#1DB954] hover:opacity-90 transition inline-flex items-center gap-1"
                        >
                          Spotify
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleFavoriteSong(track.id)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                        style={
                          track.isFavorite
                            ? { background: 'var(--accent)', color: '#fff' }
                            : {
                                background: 'var(--glass-bg-subtle)',
                                color: 'var(--text-secondary)',
                                border: '1px solid var(--divider)',
                              }
                        }
                      >
                        <Heart className={`w-3.5 h-3.5 ${track.isFavorite ? 'fill-current' : ''}`} />
                        {track.isFavorite ? '推し曲登録済' : 'My Favorite Song'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Trailer In-App Modal */}
      {showTrailerModal && work.youtubeTrailerKey && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowTrailerModal(false)}
        >
          <div
            className="w-full max-w-4xl glass-panel-strong rounded-3xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--divider)' }}>
              <span className="font-display font-bold text-sm">{work.title} — 予告編</span>
              <button
                type="button"
                onClick={() => setShowTrailerModal(false)}
                className="p-1.5 rounded-xl hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${work.youtubeTrailerKey}?autoplay=1`}
                title={`${work.title} Trailer`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

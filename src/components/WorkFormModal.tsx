import { useEffect, useState } from 'react';
import {
  Check,
  Film,
  ImagePlus,
  Loader2,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { fileToCompressedDataUrl, generateId } from '../services/storage';
import {
  fetchTmdbWorkDetail,
  searchTmdbWorks,
  type TmdbSearchCandidate,
} from '../services/tmdb';
import type {
  StreamingServiceConfig,
  WatchStatus,
  Work,
  WorkCategory,
} from '../types/theater';

interface WorkFormModalProps {
  initialWork?: Work;
  tmdbApiKey: string;
  services: StreamingServiceConfig[];
  onSave: (work: Work) => void;
  onClose: () => void;
}

function extractYoutubeKey(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) {
      const url = new URL(trimmed);
      if (url.hostname.includes('youtu.be')) {
        return url.pathname.replace('/', '');
      }
      const v = url.searchParams.get('v');
      if (v) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      return parts[parts.length - 1] ?? trimmed;
    }
  } catch {
    // ignore URL parse error and return raw key
  }
  return trimmed;
}

export function WorkFormModal({
  initialWork,
  tmdbApiKey,
  services,
  onSave,
  onClose,
}: WorkFormModalProps) {
  const isEditing = Boolean(initialWork);
  const [activeTab, setActiveTab] = useState<'tmdb' | 'manual'>(isEditing ? 'manual' : 'tmdb');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // TMDB Search state
  const [tmdbQuery, setTmdbQuery] = useState('');
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [tmdbDetailLoading, setTmdbDetailLoading] = useState<number | null>(null);
  const [tmdbResults, setTmdbResults] = useState<TmdbSearchCandidate[]>([]);
  const [tmdbUsedMock, setTmdbUsedMock] = useState(false);
  const [tmdbError, setTmdbError] = useState('');

  // Form fields
  const [tmdbId, setTmdbId] = useState<number | undefined>(initialWork?.tmdbId);
  const [mediaType, setMediaType] = useState<'movie' | 'tv' | undefined>(initialWork?.mediaType);
  const [title, setTitle] = useState(initialWork?.title ?? '');
  const [originalTitle, setOriginalTitle] = useState(initialWork?.originalTitle ?? '');
  const [category, setCategory] = useState<WorkCategory>(initialWork?.category ?? 'movie');
  const [status, setStatus] = useState<WatchStatus>(initialWork?.status ?? 'watchlist');
  const [releaseYear, setReleaseYear] = useState(
    initialWork?.releaseYear ? String(initialWork.releaseYear) : ''
  );
  const [runtimeText, setRuntimeText] = useState(initialWork?.runtimeText ?? '');
  const [genresText, setGenresText] = useState(initialWork?.genres.join(', ') ?? '');
  const [catchphrase, setCatchphrase] = useState(initialWork?.catchphrase ?? '');
  const [posterUrl, setPosterUrl] = useState(initialWork?.posterUrl ?? '');
  const [backdropUrl, setBackdropUrl] = useState(initialWork?.backdropUrl ?? '');
  const [officialSynopsis, setOfficialSynopsis] = useState(initialWork?.officialSynopsis ?? '');
  const [youtubeTrailerInput, setYoutubeTrailerInput] = useState(
    initialWork?.youtubeTrailerKey ?? ''
  );
  const [selectedProviders, setSelectedProviders] = useState<string[]>(
    initialWork?.streamingProviders ?? []
  );
  const [moodTagsText, setMoodTagsText] = useState(initialWork?.moodTags.join(', ') ?? '');

  const handleTmdbSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tmdbQuery.trim()) return;
    setTmdbLoading(true);
    setTmdbError('');
    try {
      const { results, usedMock } = await searchTmdbWorks(tmdbQuery, tmdbApiKey);
      setTmdbResults(results);
      setTmdbUsedMock(usedMock);
    } catch (err) {
      setTmdbError(err instanceof Error ? err.message : '検索に失敗しました。');
    } finally {
      setTmdbLoading(false);
    }
  };

  const handlePickTmdbCandidate = async (candidate: TmdbSearchCandidate) => {
    setTmdbDetailLoading(candidate.id);
    setTmdbError('');
    try {
      const draft = await fetchTmdbWorkDetail(candidate, tmdbApiKey);
      setTmdbId(draft.tmdbId);
      setMediaType(draft.mediaType);
      setTitle(draft.title);
      setOriginalTitle(draft.originalTitle ?? '');
      setCategory(draft.category);
      setReleaseYear(draft.releaseYear ? String(draft.releaseYear) : '');
      setRuntimeText(draft.runtimeText);
      setGenresText(draft.genres.join(', '));
      setCatchphrase(draft.catchphrase);
      setPosterUrl(draft.posterUrl);
      setBackdropUrl(draft.backdropUrl);
      setOfficialSynopsis(draft.officialSynopsis);
      setYoutubeTrailerInput(draft.youtubeTrailerKey ?? '');
      setSelectedProviders(draft.streamingProviders);
      setActiveTab('manual');
    } catch (err) {
      setTmdbError(err instanceof Error ? err.message : '作品詳細の取得に失敗しました。');
    } finally {
      setTmdbDetailLoading(null);
    }
  };

  const toggleProvider = (name: string) => {
    setSelectedProviders((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  };

  const handleImageUpload = async (
    file: File | undefined,
    setter: (url: string) => void
  ) => {
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1280);
      setter(dataUrl);
    } catch (err) {
      alert(err instanceof Error ? err.message : '画像の読み込みに失敗しました。');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('作品タイトルを入力してください。');
      return;
    }

    const now = new Date().toISOString();
    const parsedYear = releaseYear.trim() ? Number(releaseYear.trim()) : null;
    const genres = genresText
      .split(/[,、/]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const moodTags = moodTagsText
      .split(/[,、#\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const saved: Work = {
      id: initialWork?.id ?? generateId('work'),
      tmdbId,
      mediaType,
      title: title.trim(),
      originalTitle: originalTitle.trim() || undefined,
      category,
      status,
      releaseYear: parsedYear && Number.isFinite(parsedYear) ? parsedYear : null,
      runtimeText: runtimeText.trim(),
      genres,
      catchphrase: catchphrase.trim(),
      posterUrl: posterUrl.trim(),
      backdropUrl: backdropUrl.trim() || posterUrl.trim(),
      officialSynopsis: officialSynopsis.trim(),
      youtubeTrailerKey: extractYoutubeKey(youtubeTrailerInput) || undefined,
      streamingProviders: selectedProviders,
      favoriteRating: initialWork?.favoriteRating ?? 0,
      rewatchRating: initialWork?.rewatchRating ?? 3,
      inWatchlist: initialWork?.inWatchlist ?? status === 'watchlist',
      watchLogs: initialWork?.watchLogs ?? [],
      favoriteScenes: initialWork?.favoriteScenes ?? [],
      moodTags,
      spoilerReview: initialWork?.spoilerReview ?? '',
      spoilerFreeIntro: initialWork?.spoilerFreeIntro ?? { catchphrase: '', lines: '' },
      soundtracks: initialWork?.soundtracks ?? [],
      createdAt: initialWork?.createdAt ?? now,
      updatedAt: now,
    };

    onSave(saved);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-sm">
      <div className="glass-panel-strong rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div
          className="px-5 py-4 flex items-center justify-between border-b"
          style={{ borderColor: 'var(--divider)' }}
        >
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl">
              {isEditing ? '作品情報を編集' : '新しい作品を登録'}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              TMDB検索からの自動入力、または舞台・オリジナル作品の手動登録に対応
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="p-2 rounded-xl hover:bg-white/25 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switch */}
        {!isEditing && (
          <div className="px-5 pt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('tmdb')}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer"
              style={
                activeTab === 'tmdb'
                  ? { background: 'var(--accent)', color: '#fff' }
                  : { background: 'var(--glass-bg-subtle)', color: 'var(--text-secondary)' }
              }
            >
              <Sparkles className="w-4 h-4" />
              TMDB検索で自動入力
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('manual')}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer"
              style={
                activeTab === 'manual'
                  ? { background: 'var(--accent)', color: '#fff' }
                  : { background: 'var(--glass-bg-subtle)', color: 'var(--text-secondary)' }
              }
            >
              <Film className="w-4 h-4" />
              手動入力・詳細編集
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'tmdb' ? (
            <div className="space-y-4">
              <form onSubmit={handleTmdbSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={tmdbQuery}
                    onChange={(e) => setTmdbQuery(e.target.value)}
                    placeholder="映画・ドラマ・アニメのタイトルを検索..."
                    className="w-full glass-input rounded-xl pl-10 pr-3 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={tmdbLoading}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white shrink-0 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
                >
                  {tmdbLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  検索
                </button>
              </form>

              {!tmdbApiKey.trim() && (
                <div className="glass-panel-subtle rounded-2xl p-3.5 text-xs space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <div className="font-semibold" style={{ color: 'var(--accent-text)' }}>
                    TMDB APIキー未設定（モック検索モード動作中）
                  </div>
                  <p>
                    「設定」画面でTMDB APIキーを登録すると、実際の映画・ドラマ・アニメ情報と日本国内の配信サービスを自動取得できます。未設定でも下のモック候補や手動登録で全機能を試せます。
                  </p>
                </div>
              )}

              {tmdbError && (
                <div className="rounded-xl p-3 text-xs bg-red-500/15 text-red-600 border border-red-400/30">
                  {tmdbError}
                </div>
              )}

              {tmdbUsedMock && tmdbResults.length > 0 && (
                <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  サンプル検索候補（クリックでフォームに自動反映）:
                </div>
              )}

              <div className="space-y-2.5">
                {tmdbResults.map((cand) => (
                  <button
                    key={`${cand.mediaType}-${cand.id}`}
                    type="button"
                    onClick={() => handlePickTmdbCandidate(cand)}
                    disabled={tmdbDetailLoading !== null}
                    className="w-full text-left glass-panel-subtle hover:scale-[1.01] transition rounded-2xl p-3 flex items-center gap-3.5 cursor-pointer"
                  >
                    <div className="w-12 h-16 rounded-lg overflow-hidden shrink-0 bg-black/10">
                      {cand.posterUrl ? (
                        <img
                          src={cand.posterUrl}
                          alt={cand.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Film className="w-5 h-5 opacity-40" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm truncate">{cand.title}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full mood-pill shrink-0">
                          {cand.mediaType === 'movie' ? '映画' : 'TV/アニメ'}
                        </span>
                        {cand.releaseYear && (
                          <span className="text-xs opacity-70 shrink-0">{cand.releaseYear}</span>
                        )}
                      </div>
                      <p className="text-xs line-clamp-2 mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {cand.overview || 'あらすじ情報なし'}
                      </p>
                    </div>
                    <div className="shrink-0 text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                      {tmdbDetailLoading === cand.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        '反映 →'
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <form id="work-form" onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    作品タイトル <span className="text-pink-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="例：また、どこかで"
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">カテゴリ</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as WorkCategory)}
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option value="movie">映画</option>
                    <option value="anime">アニメ</option>
                    <option value="drama">ドラマ</option>
                    <option value="stage">舞台・ミュージカル</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">視聴ステータス</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as WatchStatus)}
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option value="watchlist">観たい（ウォッチリスト）</option>
                    <option value="watching">視聴中</option>
                    <option value="completed">完走</option>
                    <option value="rewatch">リピ確定</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">公開年</label>
                  <input
                    type="number"
                    value={releaseYear}
                    onChange={(e) => setReleaseYear(e.target.value)}
                    placeholder="2026"
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">上映時間 / 話数</label>
                  <input
                    type="text"
                    value={runtimeText}
                    onChange={(e) => setRuntimeText(e.target.value)}
                    placeholder="例：118分 / 全12話 / 2時間30分"
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">ジャンル（カンマ区切り）</label>
                  <input
                    type="text"
                    value={genresText}
                    onChange={(e) => setGenresText(e.target.value)}
                    placeholder="ドラマ, ロマンス, 音楽"
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">ムードタグ（カンマ区切り）</label>
                  <input
                    type="text"
                    value={moodTagsText}
                    onChange={(e) => setMoodTagsText(e.target.value)}
                    placeholder="夕焼け, 余韻, 泣ける"
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">キャッチコピー</label>
                  <input
                    type="text"
                    value={catchphrase}
                    onChange={(e) => setCatchphrase(e.target.value)}
                    placeholder="例：さよならの続きを、海辺のカフェで待っていた。"
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                {/* Poster URL + Local Upload */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold">縦長ポスター画像（URL / アップロード）</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={posterUrl}
                      onChange={(e) => setPosterUrl(e.target.value)}
                      placeholder="https://... またはローカル画像"
                      className="flex-1 glass-input rounded-xl px-3 py-2 text-xs"
                    />
                    <label className="px-3 py-2 rounded-xl glass-panel-subtle text-xs font-medium flex items-center gap-1 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      画像
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], setPosterUrl)}
                      />
                    </label>
                  </div>
                  {posterUrl && (
                    <img
                      src={posterUrl}
                      alt="Poster preview"
                      referrerPolicy="no-referrer"
                      className="h-24 w-16 object-cover rounded-lg border border-white/40"
                    />
                  )}
                </div>

                {/* Backdrop URL + Local Upload */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold">横長キービジュアル（URL / アップロード）</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={backdropUrl}
                      onChange={(e) => setBackdropUrl(e.target.value)}
                      placeholder="https://... またはローカル画像"
                      className="flex-1 glass-input rounded-xl px-3 py-2 text-xs"
                    />
                    <label className="px-3 py-2 rounded-xl glass-panel-subtle text-xs font-medium flex items-center gap-1 cursor-pointer shrink-0">
                      <ImagePlus className="w-3.5 h-3.5" />
                      画像
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], setBackdropUrl)}
                      />
                    </label>
                  </div>
                  {backdropUrl && (
                    <img
                      src={backdropUrl}
                      alt="Backdrop preview"
                      referrerPolicy="no-referrer"
                      className="h-24 w-42 object-cover rounded-lg border border-white/40"
                    />
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    YouTube予告編（動画IDまたはURL）
                  </label>
                  <input
                    type="text"
                    value={youtubeTrailerInput}
                    onChange={(e) => setYoutubeTrailerInput(e.target.value)}
                    placeholder="例：https://www.youtube.com/watch?v=... または動画キー"
                    className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">配信中のサービス</label>
                  <div className="flex flex-wrap gap-1.5">
                    {services.map((srv) => {
                      const active = selectedProviders.includes(srv.name);
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => toggleProvider(srv.name)}
                          className="px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                          style={
                            active
                              ? {
                                  background: srv.color,
                                  color: srv.textColor ?? '#fff',
                                }
                              : {
                                  background: 'var(--glass-bg-subtle)',
                                  color: 'var(--text-secondary)',
                                  border: '1px solid var(--divider)',
                                }
                          }
                        >
                          {active && <Check className="w-3 h-3" />}
                          {srv.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">公式あらすじ</label>
                  <textarea
                    rows={3}
                    value={officialSynopsis}
                    onChange={(e) => setOfficialSynopsis(e.target.value)}
                    placeholder="作品のあらすじを入力..."
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm resize-y"
                  />
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div
          className="px-5 py-3.5 flex items-center justify-end gap-2.5 border-t"
          style={{ borderColor: 'var(--divider)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl glass-panel-subtle text-sm font-medium cursor-pointer"
          >
            キャンセル
          </button>
          {activeTab === 'manual' && (
            <button
              type="submit"
              form="work-form"
              className="px-5 py-2 rounded-xl text-sm font-semibold text-white shadow-md cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
            >
              {isEditing ? '変更を保存' : 'シアター棚に登録'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

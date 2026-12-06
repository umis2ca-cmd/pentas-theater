import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Film,
  Heart,
  LayoutGrid,
  List,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Tag,
  Tv,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, STATUS_LABELS } from '../data/sampleData';
import type {
  StreamingServiceConfig,
  ViewMode,
  WatchStatus,
  Work,
  WorkCategory,
} from '../types/theater';

interface HomeViewProps {
  works: Work[];
  services: StreamingServiceConfig[];
  onSelectWork: (workId: string) => void;
  onOpenAddWork: () => void;
}

const STATUS_TABS: Array<{ id: 'all' | WatchStatus; label: string }> = [
  { id: 'all', label: 'すべて' },
  { id: 'watchlist', label: '観たい（ウォッチリスト）' },
  { id: 'watching', label: '視聴中' },
  { id: 'completed', label: '完走' },
  { id: 'rewatch', label: 'リピ確定' },
];

const CATEGORY_TABS: Array<{ id: 'all' | WorkCategory; label: string }> = [
  { id: 'all', label: 'すべて' },
  { id: 'movie', label: '映画' },
  { id: 'anime', label: 'アニメ' },
  { id: 'drama', label: 'ドラマ' },
  { id: 'stage', label: '舞台・ミュージカル' },
];

export function HomeView({ works, services, onSelectWork, onOpenAddWork }: HomeViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | WatchStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | WorkCategory>('all');
  const [moodFilter, setMoodFilter] = useState<string>('');
  const [serviceFilter, setServiceFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const subscribedServiceMap = useMemo(() => {
    const map = new Map<string, StreamingServiceConfig>();
    for (const s of services) {
      map.set(s.name, s);
    }
    return map;
  }, [services]);

  const allMoodTags = useMemo(() => {
    const set = new Set<string>();
    for (const w of works) {
      for (const tag of w.moodTags) {
        set.add(tag);
      }
    }
    return Array.from(set);
  }, [works]);

  const allUsedServices = useMemo(() => {
    const set = new Set<string>(services.map((s) => s.name));
    for (const w of works) {
      for (const p of w.streamingProviders) set.add(p);
      for (const l of w.watchLogs) set.add(l.service);
    }
    return Array.from(set);
  }, [works, services]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: works.length,
      watchlist: 0,
      watching: 0,
      completed: 0,
      rewatch: 0,
    };
    for (const w of works) {
      if (w.status === 'watchlist' || w.inWatchlist) counts.watchlist += 1;
      if (w.status === 'watching') counts.watching += 1;
      if (w.status === 'completed') counts.completed += 1;
      if (w.status === 'rewatch') counts.rewatch += 1;
    }
    return counts;
  }, [works]);

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return works.filter((w) => {
      if (statusFilter !== 'all') {
        if (statusFilter === 'watchlist') {
          if (w.status !== 'watchlist' && !w.inWatchlist) return false;
        } else if (w.status !== statusFilter) {
          return false;
        }
      }
      if (categoryFilter !== 'all' && w.category !== categoryFilter) {
        return false;
      }
      if (moodFilter && !w.moodTags.includes(moodFilter)) {
        return false;
      }
      if (serviceFilter) {
        const hasProvider = w.streamingProviders.includes(serviceFilter);
        const hasLog = w.watchLogs.some((l) => l.service === serviceFilter);
        if (!hasProvider && !hasLog) return false;
      }
      if (q) {
        const haystack = [
          w.title,
          w.originalTitle ?? '',
          w.catchphrase,
          ...w.genres,
          ...w.moodTags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [works, statusFilter, categoryFilter, moodFilter, serviceFilter, searchQuery]);

  const hasActiveFilters =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    moodFilter !== '' ||
    serviceFilter !== '' ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setMoodFilter('');
    setServiceFilter('');
    setSearchQuery('');
  };

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-5 pb-28 md:pb-12 space-y-5">
      {/* Hero Banner / Collection Summary */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full mood-pill mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            MY PERSONAL THEATER
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            シアターコレクション棚
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            映画・アニメ・ドラマ・舞台の余韻とサントラを、あなただけのガラス棚に。
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          <div className="glass-panel-subtle rounded-2xl px-4 py-2.5 text-center">
            <div className="text-xl font-display font-bold" style={{ color: 'var(--accent)' }}>
              {works.length}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              登録作品
            </div>
          </div>
          <div className="glass-panel-subtle rounded-2xl px-4 py-2.5 text-center">
            <div className="text-xl font-display font-bold" style={{ color: 'var(--accent)' }}>
              {works.reduce((sum, w) => sum + w.watchLogs.length, 0)}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              総鑑賞回数
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Controls Bar */}
      <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        {/* Status Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className="shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 cursor-pointer"
                style={
                  active
                    ? {
                        background: 'var(--accent)',
                        color: '#ffffff',
                        boxShadow: '0 4px 14px rgba(236, 72, 153, 0.28)',
                      }
                    : {
                        background: 'var(--glass-bg-subtle)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--glass-border)',
                      }
                }
              >
                <span>{tab.label}</span>
                <span
                  className="text-[11px] px-1.5 py-0.5 rounded-full"
                  style={
                    active
                      ? { background: 'rgba(255,255,255,0.24)', color: '#fff' }
                      : { background: 'var(--accent-soft)', color: 'var(--accent-text)' }
                  }
                >
                  {statusCounts[tab.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Category Pills + View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {CATEGORY_TABS.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer"
                  style={
                    active
                      ? {
                          background: 'var(--accent-soft)',
                          color: 'var(--accent-text)',
                          border: '1px solid var(--accent-border)',
                        }
                      : {
                          background: 'transparent',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--divider)',
                        }
                  }
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 glass-panel-subtle p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
              style={
                viewMode === 'grid'
                  ? { background: 'var(--accent)', color: '#fff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>ポスター棚</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
              style={
                viewMode === 'list'
                  ? { background: 'var(--accent)', color: '#fff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <List className="w-3.5 h-3.5" />
              <span>ガラスカード</span>
            </button>
          </div>
        </div>

        {/* Search + Mood + Service Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="タイトル・ジャンル・ムードで検索..."
              className="w-full glass-input rounded-xl pl-10 pr-8 py-2 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="relative">
            <Tag
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
            />
            <select
              value={moodFilter}
              onChange={(e) => setMoodFilter(e.target.value)}
              className="w-full glass-input rounded-xl pl-10 pr-3 py-2 text-sm cursor-pointer"
            >
              <option value="">すべてのムードタグ</option>
              {allMoodTags.map((tag) => (
                <option key={tag} value={tag}>
                  #{tag}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Tv
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
            />
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="w-full glass-input rounded-xl pl-10 pr-3 py-2 text-sm cursor-pointer"
            >
              <option value="">すべての配信サブスク</option>
              {allUsedServices.map((service) => (
                <option key={service} value={service}>
                  {service}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Mood Tag Pills */}
        {allMoodTags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[11px] mr-1" style={{ color: 'var(--text-muted)' }}>
              ムード:
            </span>
            {allMoodTags.slice(0, 12).map((tag) => {
              const active = moodFilter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setMoodFilter(active ? '' : tag)}
                  className="text-xs px-2.5 py-0.5 rounded-full transition cursor-pointer"
                  style={
                    active
                      ? { background: 'var(--accent)', color: '#fff' }
                      : undefined
                  }
                >
                  <span className={active ? '' : 'mood-pill px-2.5 py-0.5 rounded-full inline-block'}>
                    #{tag}
                  </span>
                </button>
              );
            })}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-auto text-xs underline opacity-75 hover:opacity-100 cursor-pointer"
              >
                絞り込みをリセット
              </button>
            )}
          </div>
        )}
      </section>

      {/* Works Display */}
      {filteredWorks.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <Film className="w-10 h-10 mx-auto opacity-40" />
          <div className="font-display font-bold text-lg">該当する作品が見つかりません</div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            絞り込み条件を変更するか、新しい作品をシアター棚に追加してみましょう。
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl glass-panel-subtle text-sm font-medium cursor-pointer"
              >
                フィルターを解除
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddWork}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
            >
              <Plus className="w-4 h-4" />
              作品を登録する
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* Poster Shelf Grid */
        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-5">
          {filteredWorks.map((work) => (
            <article
              key={work.id}
              onClick={() => onSelectWork(work.id)}
              className="group glass-panel rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl flex flex-col"
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden bg-black/10">
                {work.posterUrl ? (
                  <img
                    src={work.posterUrl}
                    alt={work.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-pink-200/40 to-amber-100/40">
                    <Film className="w-8 h-8 opacity-40 mb-2" />
                    <span className="font-display font-bold text-sm">{work.title}</span>
                  </div>
                )}

                {/* Top badges */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-1">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/55 text-white backdrop-blur-md">
                    {CATEGORY_LABELS[work.category]}
                  </span>
                  {work.status === 'rewatch' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-pink-500/90 text-white backdrop-blur-md flex items-center gap-0.5">
                      <Repeat className="w-2.5 h-2.5" />
                      リピ確定
                    </span>
                  )}
                  {work.inWatchlist && work.status !== 'rewatch' && (
                    <span className="p-1 rounded-full bg-amber-500/90 text-white backdrop-blur-md">
                      <Bookmark className="w-3 h-3 fill-current" />
                    </span>
                  )}
                </div>

                {/* Bottom overlay */}
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white">
                  <div className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Heart
                          key={i}
                          className={`w-3 h-3 ${
                            i < work.favoriteRating
                              ? 'fill-pink-400 text-pink-400'
                              : 'text-white/40'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="opacity-90">{work.releaseYear ?? ''}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-sm sm:text-base line-clamp-1">
                    {work.title}
                  </h2>
                  <div className="text-[11px] mt-0.5 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                    <span>{STATUS_LABELS[work.status]}</span>
                    {work.watchLogs.length > 0 && (
                      <>
                        <span>•</span>
                        <span>{work.watchLogs.length}回鑑賞</span>
                      </>
                    )}
                  </div>
                </div>
                {work.moodTags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {work.moodTags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="mood-pill text-[10px] px-2 py-0.5 rounded-full"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>
      ) : (
        /* Glass Card List */
        <section className="space-y-4">
          {filteredWorks.map((work) => (
            <article
              key={work.id}
              onClick={() => onSelectWork(work.id)}
              className="group glass-panel rounded-3xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-xl grid grid-cols-1 md:grid-cols-12"
            >
              <div className="md:col-span-5 relative aspect-[16/9] md:aspect-auto md:min-h-[210px] overflow-hidden bg-black/10">
                {work.backdropUrl || work.posterUrl ? (
                  <img
                    src={work.backdropUrl || work.posterUrl}
                    alt={work.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pink-200/40 to-amber-100/40">
                    <Film className="w-10 h-10 opacity-40" />
                  </div>
                )}
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/55 text-white backdrop-blur-md">
                    {CATEGORY_LABELS[work.category]}
                  </span>
                  <span
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-white backdrop-blur-md"
                    style={{ background: 'var(--accent)' }}
                  >
                    {STATUS_LABELS[work.status]}
                  </span>
                </div>
              </div>

              <div className="md:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display font-bold text-lg sm:text-xl leading-snug">
                        {work.title}
                      </h2>
                      <div className="text-xs mt-0.5 flex flex-wrap items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                        {work.releaseYear && <span>{work.releaseYear}年</span>}
                        {work.runtimeText && <span>• {work.runtimeText}</span>}
                        {work.genres.length > 0 && <span>• {work.genres.join(' / ')}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Heart
                          key={i}
                          className={`w-4 h-4 ${
                            i < work.favoriteRating
                              ? 'fill-pink-500 text-pink-500'
                              : 'opacity-25'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {work.catchphrase && (
                    <p className="text-xs sm:text-sm font-medium italic" style={{ color: 'var(--accent-text)' }}>
                      「{work.catchphrase}」
                    </p>
                  )}

                  {work.officialSynopsis && (
                    <p className="text-xs sm:text-sm line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                      {work.officialSynopsis}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-1">
                  {/* Mood Tags */}
                  {work.moodTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {work.moodTags.map((tag) => (
                        <span key={tag} className="mood-pill text-xs px-2.5 py-0.5 rounded-full">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Streaming Services & Watch Count */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t" style={{ borderColor: 'var(--divider)' }}>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {work.streamingProviders.map((prov) => {
                        const cfg = subscribedServiceMap.get(prov);
                        const isSub = cfg?.subscribed ?? false;
                        return (
                          <span
                            key={prov}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full"
                            style={
                              isSub && cfg
                                ? {
                                    background: cfg.color,
                                    color: cfg.textColor ?? '#fff',
                                  }
                                : {
                                    background: 'var(--glass-bg-subtle)',
                                    color: 'var(--text-muted)',
                                    opacity: 0.65,
                                  }
                            }
                          >
                            {isSub && <Check className="w-3 h-3" />}
                            {prov}
                          </span>
                        );
                      })}
                    </div>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      鑑賞履歴 {work.watchLogs.length}件
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

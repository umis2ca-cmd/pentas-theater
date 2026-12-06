import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Disc3,
  ExternalLink,
  Film,
  Heart,
  Music,
  Search,
  Sparkles,
} from 'lucide-react';
import type { SoundtrackItem, SunoMeta, Work } from '../types/theater';
import { getAppleMusicSearchUrl, getSpotifySearchUrl } from '../utils/musicLinks';

interface FavoriteSongsViewProps {
  works: Work[];
  onUpdateSongSuno: (workId: string, songId: string, suno: SunoMeta) => void;
  onToggleFavoriteSong: (workId: string, songId: string) => void;
  onSelectWork: (workId: string) => void;
}

interface FavoriteSongEntry {
  work: Work;
  track: SoundtrackItem;
}

export function FavoriteSongsView({
  works,
  onUpdateSongSuno,
  onToggleFavoriteSong,
  onSelectWork,
}: FavoriteSongsViewProps) {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const favoriteEntries = useMemo<FavoriteSongEntry[]>(() => {
    const list: FavoriteSongEntry[] = [];
    for (const w of works) {
      for (const t of w.soundtracks) {
        if (t.isFavorite) {
          list.push({ work: w, track: t });
        }
      }
    }
    return list;
  }, [works]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return favoriteEntries;
    return favoriteEntries.filter(({ work, track }) =>
      [
        track.title,
        track.artist,
        work.title,
        track.suno.styleTags,
        track.suno.sceneMemo,
        track.suno.metaTags,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [favoriteEntries, query]);

  const copyText = async (key: string, text: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-5 pb-28 md:pb-12 space-y-5">
      {/* Header */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full mood-pill mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            SUNO AI CREATIVE NOTEBOOK
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            My Favorite Song
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            お気に入りのサントラ・主題歌と、Suno AI創作に活かせる英語スタイルタグ＆構成メモを一元管理。
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="曲名・作品名・Sunoタグで検索..."
            className="w-full glass-input rounded-xl pl-10 pr-3 py-2 text-sm"
          />
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <Music className="w-10 h-10 mx-auto opacity-40" />
          <div className="font-display font-bold text-lg">
            {favoriteEntries.length === 0
              ? 'お気に入り楽曲がまだありません'
              : '検索条件に一致する楽曲がありません'}
          </div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            作品詳細ページの「サントラ・音楽」タブで「♡ My Favorite Song」をONにすると、ここに自動で集約されます。
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ work, track }) => (
            <article key={`${work.id}-${track.id}`} className="glass-panel rounded-3xl p-5 space-y-4">
              {/* Top Row: Song Info + Music Links */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b" style={{ borderColor: 'var(--divider)' }}>
                <div className="flex items-start gap-3.5">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
                    style={{
                      background: 'linear-gradient(135deg, var(--accent), #fb7185)',
                      color: '#fff',
                    }}
                  >
                    <Disc3 className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display font-bold text-lg">{track.title}</h2>
                      {track.role && (
                        <span className="mood-pill text-[11px] px-2.5 py-0.5 rounded-full font-semibold">
                          {track.role}
                        </span>
                      )}
                    </div>
                    <div className="text-xs sm:text-sm mt-0.5 flex flex-wrap items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                      <span>{track.artist}</span>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => onSelectWork(work.id)}
                        className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        <Film className="w-3.5 h-3.5" />
                        {work.title}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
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
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteSong(work.id, track.id)}
                    className="p-2 rounded-xl transition cursor-pointer"
                    style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                    title="お気に入りから外す"
                  >
                    <Heart className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>

              {/* Suno AI Inspiration Memo Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Suno Style Tags with One-Click Copy */}
                <div className="lg:col-span-7 space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                        Suno用 英語スタイルタグメモ
                      </label>
                      <button
                        type="button"
                        onClick={() => copyText(`style-${track.id}`, track.suno.styleTags)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer"
                        style={{
                          background: 'var(--accent-soft)',
                          color: 'var(--accent-text)',
                        }}
                      >
                        {copiedId === `style-${track.id}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            コピー済！
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            タグをコピー
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={track.suno.styleTags}
                      onChange={(e) =>
                        onUpdateSongSuno(work.id, track.id, {
                          ...track.suno,
                          styleTags: e.target.value,
                        })
                      }
                      placeholder="例: emotional J-rock, cinematic strings, 185 BPM"
                      className="w-full glass-input rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono-ticket"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold">使いたいメタタグ構成</label>
                      <button
                        type="button"
                        onClick={() => copyText(`meta-${track.id}`, track.suno.metaTags)}
                        className="px-2 py-0.5 rounded-lg text-[11px] font-medium glass-panel-subtle flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === `meta-${track.id}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            コピー済
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            コピー
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={track.suno.metaTags}
                      onChange={(e) =>
                        onUpdateSongSuno(work.id, track.id, {
                          ...track.suno,
                          metaTags: e.target.value,
                        })
                      }
                      placeholder="例: [Intro] [Build up] [Explosive Chorus] [Outro]"
                      className="w-full glass-input rounded-xl px-3.5 py-2 text-xs font-mono-ticket"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">推定BPM</label>
                      <input
                        type="text"
                        value={track.suno.estimatedBpm}
                        onChange={(e) =>
                          onUpdateSongSuno(work.id, track.id, {
                            ...track.suno,
                            estimatedBpm: e.target.value,
                          })
                        }
                        placeholder="例: 128 BPM"
                        className="w-full glass-input rounded-xl px-3 py-2 text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">ボーカル構成</label>
                      <input
                        type="text"
                        value={track.suno.vocalStyle}
                        onChange={(e) =>
                          onUpdateSongSuno(work.id, track.id, {
                            ...track.suno,
                            vocalStyle: e.target.value,
                          })
                        }
                        placeholder="例: 透明感のある女性ボーカル / Instrumental"
                        className="w-full glass-input rounded-xl px-3 py-2 text-xs sm:text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Listening Highlights / Scene Memo */}
                <div className="lg:col-span-5 flex flex-col">
                  <label className="block text-xs font-bold mb-1">聴きどころ・シーンメモ</label>
                  <textarea
                    rows={6}
                    value={track.suno.sceneMemo}
                    onChange={(e) =>
                      onUpdateSongSuno(work.id, track.id, {
                        ...track.suno,
                        sceneMemo: e.target.value,
                      })
                    }
                    placeholder="どのシーンで流れるか、鳥肌が立った展開、曲作りのインスピレーションなど..."
                    className="w-full flex-1 glass-input rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed resize-y"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

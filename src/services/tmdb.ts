import type { WorkCategory } from '../types/theater';

export interface TmdbSearchCandidate {
  id: number;
  mediaType: 'movie' | 'tv';
  title: string;
  originalTitle: string;
  releaseYear: number | null;
  posterUrl: string;
  backdropUrl: string;
  overview: string;
  isMock?: boolean;
}

export interface TmdbWorkDraft {
  tmdbId?: number;
  mediaType?: 'movie' | 'tv';
  title: string;
  originalTitle?: string;
  category: WorkCategory;
  releaseYear: number | null;
  runtimeText: string;
  genres: string[];
  catchphrase: string;
  posterUrl: string;
  backdropUrl: string;
  officialSynopsis: string;
  youtubeTrailerKey?: string;
  streamingProviders: string[];
}

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG_POSTER = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMG_BACKDROP = 'https://image.tmdb.org/t/p/w1280';

function normalizeProviderName(providerName: string): string {
  const lower = providerName.toLowerCase();
  if (lower.includes('netflix')) return 'Netflix';
  if (lower.includes('amazon') || lower.includes('prime')) return 'Prime Video';
  if (lower.includes('disney')) return 'Disney+';
  if (lower.includes('u-next') || lower.includes('unext')) return 'U-NEXT';
  if (lower.includes('hulu')) return 'Hulu';
  if (lower.includes('abema')) return 'ABEMA';
  if (lower.includes('d anime') || lower.includes('dアニメ')) return 'dアニメストア';
  if (lower.includes('apple tv')) return 'Apple TV+';
  return providerName;
}

const MOCK_CATALOG: (TmdbSearchCandidate & { draft: Omit<TmdbWorkDraft, 'tmdbId' | 'mediaType'> })[] = [
  {
    id: 900001,
    mediaType: 'movie',
    title: '夜明けのシネマ・パラダイス',
    originalTitle: 'Dawn at Cinema Cafe',
    releaseYear: 2025,
    posterUrl: '/sample/mata-dokokade-poster.svg',
    backdropUrl: '/sample/mata-dokokade-backdrop.svg',
    overview: '小さな名画座の映写技師と、夢を追う作曲家が夜明け前の喫茶店で出会う音楽映画。',
    isMock: true,
    draft: {
      title: '夜明けのシネマ・パラダイス',
      originalTitle: 'Dawn at Cinema Cafe',
      category: 'movie',
      releaseYear: 2025,
      runtimeText: '124分',
      genres: ['音楽', 'ドラマ'],
      catchphrase: 'フィルムが回るたび、あの旋律がよみがえる。',
      posterUrl: '/sample/mata-dokokade-poster.svg',
      backdropUrl: '/sample/mata-dokokade-backdrop.svg',
      officialSynopsis:
        '閉館間近の小さな名画座で働く映写技師と、スランプ中の若手映画音楽家が、夜明け前のカフェで交わした約束をきっかけに最後の自主上映会を企画する感動作。',
      youtubeTrailerKey: 'jfKfPfyJRdk',
      streamingProviders: ['Prime Video', 'U-NEXT', '映画館'],
    },
  },
  {
    id: 900002,
    mediaType: 'tv',
    title: '星降る夜のオクターブ',
    originalTitle: 'Octave Under the Stars',
    releaseYear: 2026,
    posterUrl: '/sample/mata-dokokade-scene2.svg',
    backdropUrl: '/sample/mata-dokokade-scene2.svg',
    overview: '夜の鉄道と音楽が交差する、全12話の青春群像アニメーション。',
    isMock: true,
    draft: {
      title: '星降る夜のオクターブ',
      originalTitle: 'Octave Under the Stars',
      category: 'anime',
      releaseYear: 2026,
      runtimeText: '全12話',
      genres: ['アニメ', '音楽', '青春'],
      catchphrase: '終電のベルが鳴ったら、僕らの音楽が始まる。',
      posterUrl: '/sample/mata-dokokade-scene2.svg',
      backdropUrl: '/sample/mata-dokokade-scene2.svg',
      officialSynopsis:
        '海沿いの街の軽音部に集まった4人の高校生が、真夜中の無人駅でセッションを重ねながら全国大会を目指す青春アニメーション。',
      youtubeTrailerKey: 'jfKfPfyJRdk',
      streamingProviders: ['dアニメストア', 'Netflix', 'Prime Video'],
    },
  },
  {
    id: 900003,
    mediaType: 'movie',
    title: '珈琲とカーテンコール',
    originalTitle: 'Espresso & Curtain Call',
    releaseYear: 2024,
    posterUrl: '/sample/mata-dokokade-scene1.svg',
    backdropUrl: '/sample/mata-dokokade-scene1.svg',
    overview: '劇場の裏通りにある老舗カフェを舞台に、舞台俳優たちの本音が交錯するヒューマンドラマ。',
    isMock: true,
    draft: {
      title: '珈琲とカーテンコール',
      originalTitle: 'Espresso & Curtain Call',
      category: 'stage',
      releaseYear: 2024,
      runtimeText: '135分',
      genres: ['舞台・ミュージカル', 'ドラマ'],
      catchphrase: '幕が下りたあとの一杯が、明日を照らす。',
      posterUrl: '/sample/mata-dokokade-scene1.svg',
      backdropUrl: '/sample/mata-dokokade-scene1.svg',
      officialSynopsis:
        'ミュージカル劇場の裏通りで深夜まで営業する喫茶店。千秋楽を控えたキャストと演出家が集まり、それぞれの葛藤と情熱を語り合う珠玉の群像劇。',
      streamingProviders: ['U-NEXT', '映画館'],
    },
  },
];

export async function searchTmdbWorks(query: string, apiKey: string): Promise<{
  results: TmdbSearchCandidate[];
  usedMock: boolean;
}> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { results: [], usedMock: !apiKey.trim() };
  }

  if (!apiKey.trim()) {
    const q = trimmed.toLowerCase();
    const filtered = MOCK_CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.originalTitle.toLowerCase().includes(q) ||
        item.overview.toLowerCase().includes(q)
    );
    return {
      results: filtered.length > 0 ? filtered : MOCK_CATALOG,
      usedMock: true,
    };
  }

  const url = `${TMDB_BASE}/search/multi?api_key=${encodeURIComponent(apiKey.trim())}&language=ja-JP&query=${encodeURIComponent(trimmed)}&include_adult=false`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`TMDB検索エラー (${res.status}): APIキーまたは通信状態を確認してください。`);
  }
  const data = await res.json();
  const rawResults: Array<Record<string, unknown>> = Array.isArray(data.results) ? data.results : [];

  const mapped: TmdbSearchCandidate[] = rawResults
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .slice(0, 10)
    .map((item) => {
      const mediaType = item.media_type === 'tv' ? 'tv' : 'movie';
      const dateStr = String((mediaType === 'movie' ? item.release_date : item.first_air_date) ?? '');
      const year = dateStr.length >= 4 ? Number(dateStr.slice(0, 4)) : null;
      return {
        id: Number(item.id),
        mediaType,
        title: String((mediaType === 'movie' ? item.title : item.name) ?? ''),
        originalTitle: String((mediaType === 'movie' ? item.original_title : item.original_name) ?? ''),
        releaseYear: Number.isFinite(year) ? year : null,
        posterUrl: item.poster_path ? `${TMDB_IMG_POSTER}${item.poster_path}` : '',
        backdropUrl: item.backdrop_path ? `${TMDB_IMG_BACKDROP}${item.backdrop_path}` : '',
        overview: String(item.overview ?? ''),
      };
    });

  return { results: mapped, usedMock: false };
}

export async function fetchTmdbWorkDetail(
  candidate: TmdbSearchCandidate,
  apiKey: string
): Promise<TmdbWorkDraft> {
  if (candidate.isMock || !apiKey.trim()) {
    const mock = MOCK_CATALOG.find((m) => m.id === candidate.id);
    if (mock) {
      return {
        tmdbId: mock.id,
        mediaType: mock.mediaType,
        ...mock.draft,
      };
    }
  }

  const endpoint = candidate.mediaType === 'movie' ? 'movie' : 'tv';
  const url = `${TMDB_BASE}/${endpoint}/${candidate.id}?api_key=${encodeURIComponent(apiKey.trim())}&language=ja-JP&append_to_response=videos,watch/providers`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`TMDB詳細取得エラー (${res.status})`);
  }
  const detail = await res.json();

  const genres: string[] = Array.isArray(detail.genres)
    ? detail.genres.map((g: { name: string }) => g.name)
    : [];

  const isAnime =
    genres.some((g) => g.includes('アニメ')) ||
    (Array.isArray(detail.genres) && detail.genres.some((g: { id: number }) => g.id === 16));

  let category: WorkCategory = candidate.mediaType === 'movie' ? 'movie' : 'drama';
  if (isAnime) category = 'anime';

  let runtimeText = '';
  if (candidate.mediaType === 'movie' && detail.runtime) {
    runtimeText = `${detail.runtime}分`;
  } else if (candidate.mediaType === 'tv') {
    const epCount = detail.number_of_episodes ? `全${detail.number_of_episodes}話` : '';
    const epLen =
      Array.isArray(detail.episode_run_time) && detail.episode_run_time[0]
        ? `（各${detail.episode_run_time[0]}分）`
        : '';
    runtimeText = `${epCount}${epLen}` || 'TVシリーズ';
  }

  // Pick YouTube trailer (prefer Japanese Trailer, fallback to any YouTube video)
  const videos: Array<{ site?: string; type?: string; key?: string }> =
    detail.videos && Array.isArray(detail.videos.results) ? detail.videos.results : [];
  const ytTrailer =
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
    videos.find((v) => v.site === 'YouTube');

  // Japan streaming providers
  const jpProviders = detail['watch/providers']?.results?.JP;
  const providerSet = new Set<string>();
  const buckets = [jpProviders?.flatrate, jpProviders?.free, jpProviders?.ads];
  for (const list of buckets) {
    if (Array.isArray(list)) {
      for (const p of list) {
        if (p?.provider_name) {
          providerSet.add(normalizeProviderName(String(p.provider_name)));
        }
      }
    }
  }

  const dateStr = String(
    (candidate.mediaType === 'movie' ? detail.release_date : detail.first_air_date) ?? ''
  );
  const year = dateStr.length >= 4 ? Number(dateStr.slice(0, 4)) : candidate.releaseYear;

  return {
    tmdbId: candidate.id,
    mediaType: candidate.mediaType,
    title: String((candidate.mediaType === 'movie' ? detail.title : detail.name) || candidate.title),
    originalTitle: String(
      (candidate.mediaType === 'movie' ? detail.original_title : detail.original_name) ||
        candidate.originalTitle
    ),
    category,
    releaseYear: Number.isFinite(year) ? year : null,
    runtimeText,
    genres,
    catchphrase: String(detail.tagline ?? ''),
    posterUrl: detail.poster_path ? `${TMDB_IMG_POSTER}${detail.poster_path}` : candidate.posterUrl,
    backdropUrl: detail.backdrop_path
      ? `${TMDB_IMG_BACKDROP}${detail.backdrop_path}`
      : candidate.backdropUrl,
    officialSynopsis: String(detail.overview || candidate.overview || ''),
    youtubeTrailerKey: ytTrailer?.key,
    streamingProviders: Array.from(providerSet),
  };
}

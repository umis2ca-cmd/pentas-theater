export type ThemeId = 'sakura' | 'midnight' | 'latte';

export type WatchStatus = 'watchlist' | 'watching' | 'completed' | 'rewatch';

export type WorkCategory = 'movie' | 'anime' | 'drama' | 'stage';

export type ViewMode = 'grid' | 'list';

export type AppPage = 'home' | 'detail' | 'favorites' | 'settings';

export interface WatchLog {
  id: string;
  date: string; // YYYY-MM-DD
  service: string; // e.g. 'Prime Video', '映画館'
  note?: string;
}

export interface FavoriteScene {
  id: string;
  imageUrl: string;
  quote: string;
  memo: string;
  createdAt: string;
}

export interface SunoMeta {
  sceneMemo: string;
  styleTags: string; // English tags for Suno AI
  estimatedBpm: string;
  vocalStyle: string;
  metaTags: string; // e.g. [Intro] [Build up] [Explosive Chorus]
}

export interface SoundtrackItem {
  id: string;
  title: string;
  artist: string;
  role?: string; // 主題歌 / 挿入歌 / ED / 劇伴
  isFavorite: boolean;
  suno: SunoMeta;
}

export interface StreamingServiceConfig {
  id: string;
  name: string;
  color: string;
  textColor?: string;
  subscribed: boolean;
  isCustom?: boolean;
}

export interface Work {
  id: string;
  tmdbId?: number;
  mediaType?: 'movie' | 'tv';
  title: string;
  originalTitle?: string;
  category: WorkCategory;
  status: WatchStatus;
  releaseYear: number | null;
  runtimeText: string; // e.g. "118分", "全12話", "2時間30分"
  genres: string[];
  catchphrase: string;
  posterUrl: string;
  backdropUrl: string;
  officialSynopsis: string;
  youtubeTrailerKey?: string;
  streamingProviders: string[]; // Service names
  favoriteRating: number; // 0-5 hearts
  rewatchRating: number; // 1-5 stars
  inWatchlist: boolean;
  watchLogs: WatchLog[];
  favoriteScenes: FavoriteScene[];
  moodTags: string[];
  spoilerReview: string;
  spoilerFreeIntro: {
    catchphrase: string;
    lines: string; // 3-line enticing intro
  };
  soundtracks: SoundtrackItem[];
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  theme: ThemeId;
  tmdbApiKey: string;
  geminiApiKey: string;
  services: StreamingServiceConfig[];
}

export interface PentasBackupData {
  version: number;
  exportedAt: string;
  settings: AppSettings;
  works: Work[];
}

export type MovieCardTemplate = 'ticket' | 'polaroid' | 'glassy';
export type MovieCardRatio = '16:9' | '1:1' | '9:16';
export type MovieCardImageSource = 'poster' | 'backdrop' | 'scene';

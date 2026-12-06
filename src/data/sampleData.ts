import type { AppSettings, StreamingServiceConfig, Work } from '../types/theater';

export const DEFAULT_SERVICES: StreamingServiceConfig[] = [
  { id: 'netflix', name: 'Netflix', color: '#E50914', textColor: '#FFFFFF', subscribed: true },
  { id: 'prime', name: 'Prime Video', color: '#00A8E1', textColor: '#FFFFFF', subscribed: true },
  { id: 'disney', name: 'Disney+', color: '#113CCF', textColor: '#FFFFFF', subscribed: false },
  { id: 'unext', name: 'U-NEXT', color: '#0B0E14', textColor: '#FFFFFF', subscribed: false },
  { id: 'hulu', name: 'Hulu', color: '#1CE783', textColor: '#0B1A12', subscribed: false },
  { id: 'abema', name: 'ABEMA', color: '#1A1A1A', textColor: '#37E290', subscribed: false },
  { id: 'danime', name: 'dアニメストア', color: '#EB5528', textColor: '#FFFFFF', subscribed: true },
  { id: 'appletv', name: 'Apple TV+', color: '#1D1D1F', textColor: '#FFFFFF', subscribed: false },
  { id: 'disc', name: 'DVD/Blu-ray', color: '#6366F1', textColor: '#FFFFFF', subscribed: false },
  { id: 'cinema', name: '映画館', color: '#EC4899', textColor: '#FFFFFF', subscribed: true },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'sakura',
  tmdbApiKey: '',
  geminiApiKey: '',
  services: DEFAULT_SERVICES,
};

export const INITIAL_SAMPLE_WORKS: Work[] = [
  {
    id: 'sample-mata-dokokade-2026',
    title: 'また、どこかで',
    originalTitle: 'See You Somewhere Again',
    category: 'drama',
    status: 'rewatch',
    releaseYear: 2026,
    runtimeText: '全10話（各48分）',
    genres: ['ドラマ', 'ロマンス', 'ヒューマン'],
    catchphrase: 'さよならの続きを、海辺のカフェで待っていた。',
    posterUrl: '/sample/mata-dokokade-poster.svg',
    backdropUrl: '/sample/mata-dokokade-backdrop.svg',
    officialSynopsis:
      '海沿いの小さな終着駅にある喫茶店「ペンタス」。7年前の春にすれ違ったまま別々の道を歩んでいた建築士の悠真と、旅の記録を写真に残し続ける栞は、偶然同じ夕暮れのホームで再会する。語られなかった想いと、季節をめぐる静かな約束が少しずつほどけていく大人のラブストーリー。',
    youtubeTrailerKey: 'jfKfPfyJRdk',
    streamingProviders: ['Prime Video', 'Netflix', 'U-NEXT'],
    favoriteRating: 5,
    rewatchRating: 5,
    inWatchlist: false,
    watchLogs: [
      {
        id: 'log-1',
        date: '2026-04-12',
        service: 'Prime Video',
        note: '最終話まで一気見。海辺の夕焼けカットと劇伴の入り方が最高すぎた。',
      },
      {
        id: 'log-2',
        date: '2026-06-08',
        service: 'Prime Video',
        note: '雨の週末に2周目リピート。1話の何気ないセリフが全部伏線だったことに気づいて号泣。',
      },
    ],
    favoriteScenes: [
      {
        id: 'scene-1',
        imageUrl: '/sample/mata-dokokade-scene1.svg',
        quote: '「遠回りした時間ごと、今日の夕焼けに間に合った気がするよ」',
        memo: '第7話、海辺の喫茶店で向かい合ってコーヒーを飲むシーン。沈黙の間の波音が忘れられない。',
        createdAt: '2026-04-12T22:10:00.000Z',
      },
      {
        id: 'scene-2',
        imageUrl: '/sample/mata-dokokade-scene2.svg',
        quote: '「また、どこかで——その言葉だけは、ずっと嘘じゃなかった」',
        memo: '最終話、夜の海沿いを走る列車の窓明かりと主題歌のサビが重なる名場面。',
        createdAt: '2026-06-08T23:40:00.000Z',
      },
    ],
    moodTags: ['夕焼け', '余韻', '切ない', '海辺のカフェ', '大人の恋'],
    spoilerReview:
      '最終話で栞が7年前に置いていったフィルムカメラの最後の1枚が現像される展開に完全に心を掴まれた。大きな事件が起きるわけではないのに、二人の視線の揺れやコーヒーの湯気、電車の通過音だけで感情のグラデーションを描き切っているのが本当に贅沢。',
    spoilerFreeIntro: {
      catchphrase: '静かな夕焼けと一杯の珈琲が、忘れかけていた想いをほどいていく。',
      lines:
        '7年前の春にすれ違った二人が、海辺の小さな終着駅で偶然再会するところから物語は動き出します。\n派手な演出ではなく、夕暮れの光や余白のある会話、心に染みる劇伴が丁寧に積み重なる大人のロマンス。\n見終わったあと、大切な誰かに連絡したくなるような優しい余韻に包まれる一作です。',
    },
    soundtracks: [
      {
        id: 'ost-1',
        title: '夕凪の約束',
        artist: 'Haruka Sato',
        role: '主題歌',
        isFavorite: true,
        suno: {
          sceneMemo: '最終話の列車シーンでフル尺が流れる瞬間が鳥肌。イントロのピアノ単音から一気に視界が開ける。',
          styleTags: 'emotional Japanese ballad, cinematic strings, warm acoustic piano, nostalgic female vocals, 86 BPM',
          estimatedBpm: '86 BPM',
          vocalStyle: '透明感のあるウィスパー系女性ボーカル、サビで力強く伸びる',
          metaTags: '[Intro: Solo Piano] [Verse] [Pre-Chorus: Strings Swell] [Emotional Chorus] [Outro: Ocean Waves]',
        },
      },
      {
        id: 'ost-2',
        title: '終着駅のカフェ・ペンタス',
        artist: 'Kento Mizuno',
        role: '劇伴',
        isFavorite: true,
        suno: {
          sceneMemo: '喫茶店の日常シーンで流れるアコースティックギターとローズピアノのインスト。作業用BGMにも最高。',
          styleTags: 'cozy cafe jazz, Rhodes piano, fingerstyle acoustic guitar, soft brushed drums, warm twilight mood, 98 BPM',
          estimatedBpm: '98 BPM',
          vocalStyle: 'Instrumental（ボーカルなし）',
          metaTags: '[Intro: Warm Rhodes] [Theme A: Acoustic Guitar] [Bridge: Soft Sax] [Outro: Fade Out]',
        },
      },
      {
        id: 'ost-3',
        title: '潮風とフィルム',
        artist: 'Kento Mizuno',
        role: '挿入曲',
        isFavorite: false,
        suno: {
          sceneMemo: '海沿いを歩く回想シーンの軽やかなストリングス。',
          styleTags: 'cinematic strings, light celesta, nostalgic waltz, 112 BPM',
          estimatedBpm: '112 BPM',
          vocalStyle: 'Instrumental',
          metaTags: '[Intro] [Main Waltz] [Ending]',
        },
      },
    ],
    createdAt: '2026-04-12T12:00:00.000Z',
    updatedAt: '2026-06-08T23:45:00.000Z',
  },
];

export const STATUS_LABELS: Record<string, string> = {
  all: 'すべて',
  watchlist: '観たい',
  watching: '視聴中',
  completed: '完走',
  rewatch: 'リピ確定',
};

export const CATEGORY_LABELS: Record<string, string> = {
  all: 'すべて',
  movie: '映画',
  anime: 'アニメ',
  drama: 'ドラマ',
  stage: '舞台・ミュージカル',
};

import { useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Camera,
  Download,
  EyeOff,
  Heart,
  Loader2,
  Music,
  Share2,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import type {
  MovieCardImageSource,
  MovieCardRatio,
  MovieCardTemplate,
  Work,
} from '../types/theater';
import { formatDotDate } from '../utils/musicLinks';

interface MovieCardModalProps {
  work: Work;
  onClose: () => void;
}

const RATIO_DIMENSIONS: Record<MovieCardRatio, { width: number; height: number; label: string }> = {
  '16:9': { width: 800, height: 450, label: '横長 (16:9)' },
  '1:1': { width: 640, height: 640, label: '正方形 (1:1)' },
  '9:16': { width: 450, height: 800, label: '縦長ストーリー (9:16)' },
};

const BARCODE_WIDTHS = [2, 4, 2, 1, 3, 2, 5, 1, 2, 3, 1, 4, 2, 2, 3, 1, 2, 4, 1, 3, 2, 2, 4, 1];

export function MovieCardModal({ work, onClose }: MovieCardModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(580);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateWidth = () => {
      setStageWidth(Math.max(240, el.clientWidth - 32));
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [template, setTemplate] = useState<MovieCardTemplate>('ticket');
  const [ratio, setRatio] = useState<MovieCardRatio>('16:9');
  const [imageSource, setImageSource] = useState<MovieCardImageSource>(
    work.favoriteScenes.length > 0 ? 'scene' : work.backdropUrl ? 'backdrop' : 'poster'
  );
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);
  const [zoom, setZoom] = useState(100);
  const [spoilerFree, setSpoilerFree] = useState(false);
  const [exporting, setExporting] = useState(false);

  const latestLog = useMemo(() => {
    if (work.watchLogs.length === 0) return null;
    return [...work.watchLogs].sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [work.watchLogs]);

  const activeScene = work.favoriteScenes[selectedSceneIndex] ?? work.favoriteScenes[0];

  const activeImageUrl = useMemo(() => {
    if (imageSource === 'poster') return work.posterUrl || work.backdropUrl;
    if (imageSource === 'backdrop') return work.backdropUrl || work.posterUrl;
    return activeScene?.imageUrl || work.backdropUrl || work.posterUrl;
  }, [imageSource, work.posterUrl, work.backdropUrl, activeScene]);

  const favSong = useMemo(
    () => work.soundtracks.find((s) => s.isFavorite) ?? work.soundtracks[0],
    [work.soundtracks]
  );

  const spoilerFreeText =
    work.spoilerFreeIntro.lines ||
    work.officialSynopsis ||
    'ネタバレなしで楽しみたい、心に余韻が残る一作。';

  const impressionText = spoilerFree
    ? work.spoilerFreeIntro.catchphrase || spoilerFreeText
    : work.spoilerReview || work.catchphrase || spoilerFreeText;

  const polaroidQuote = spoilerFree
    ? work.spoilerFreeIntro.catchphrase || work.catchphrase || `『${work.title}』`
    : activeScene?.quote || work.catchphrase || `『${work.title}』`;

  const dim = RATIO_DIMENSIONS[ratio];

  // Dynamically scale preview to fit available stage width cleanly on both PC and mobile
  const maxDefaultScale = ratio === '16:9' ? 0.68 : ratio === '1:1' ? 0.64 : 0.56;
  const previewScale = Math.min(maxDefaultScale, stageWidth / dim.width);

  const generatePngDataUrl = async (): Promise<string> => {
    if (!cardRef.current) throw new Error('カード要素が見つかりません。');
    return toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      width: dim.width,
      height: dim.height,
    });
  };

  const handleDownload = async () => {
    setExporting(true);
    try {
      const dataUrl = await generatePngDataUrl();
      const link = document.createElement('a');
      link.download = `pentas-card-${work.title.replace(/[^\w\u3040-\u30ff\u4e00-\u9faf]+/g, '_')}-${template}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error(err);
      alert(
        'PNG書き出しに失敗しました。外部URLの画像がCORS制限されている場合は、ローカル画像をアップロードしてお試しください。'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    setExporting(true);
    try {
      const dataUrl = await generatePngDataUrl();
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `pentas-${template}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${work.title} | Pentas Theater`,
          text: `${work.title} のムービーカード #PentasTheater`,
          files: [file],
        });
      } else {
        await handleDownload();
      }
    } catch {
      // user cancelled share
    } finally {
      setExporting(false);
    }
  };

  const imageStyle: React.CSSProperties = {
    objectFit: 'cover',
    objectPosition: `${posX}% ${posY}%`,
    transform: `scale(${zoom / 100})`,
    transformOrigin: `${posX}% ${posY}%`,
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="glass-panel-strong rounded-3xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div
          className="px-5 py-3.5 flex items-center justify-between border-b"
          style={{ borderColor: 'var(--divider)' }}
        >
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5" style={{ color: 'var(--accent)' }} />
              ムービーカード生成スタジオ
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              リアルタイムプレビューでカスタマイズして高画質PNGで保存・シェア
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Preview Stage */}
          <div
            ref={stageRef}
            className="lg:col-span-7 p-4 sm:p-6 flex flex-col items-center justify-center bg-black/10 min-h-[280px] overflow-hidden"
          >
            <div
              style={{
                width: dim.width * previewScale,
                height: dim.height * previewScale,
                position: 'relative',
              }}
              className="shadow-2xl rounded-2xl overflow-hidden"
            >
              <div
                style={{
                  width: dim.width,
                  height: dim.height,
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                }}
              >
                {/* ACTUAL EXPORT TARGET */}
                <div
                  ref={cardRef}
                  style={{ width: dim.width, height: dim.height }}
                  className="relative overflow-hidden select-none"
                >
                  {/* TEMPLATE 1: CINEMA TICKET */}
                  {template === 'ticket' && (
                    <div
                      className={`w-full h-full flex items-center justify-center ${
                        ratio === '9:16' ? 'p-5' : 'p-6'
                      }`}
                      style={{
                        background:
                          'linear-gradient(135deg, #fce7f3 0%, #fef3e8 52%, #fde4ec 100%)',
                      }}
                    >
                      <div
                        className={`w-full h-full rounded-3xl overflow-hidden shadow-xl flex ${
                          ratio === '9:16' ? 'flex-col' : 'flex-row'
                        } bg-[#fffdf9] border border-pink-200/80 text-[#3b2330]`}
                      >
                        {/* Main Ticket Left/Top */}
                        {ratio === '1:1' ? (
                          /* 1:1 Square Ticket: 72% Left Main Area with stacked header + generous full-width IMPRESSION */
                          <div className="w-[72%] h-full p-5 flex flex-col justify-between gap-3.5 relative overflow-hidden">
                            {/* Top Row: Square Thumbnail + Title & Rating */}
                            <div className="flex gap-4 items-center shrink-0">
                              <div className="w-32 h-32 aspect-square rounded-xl overflow-hidden shrink-0 shadow-md bg-pink-100">
                                {activeImageUrl && (
                                  <img
                                    src={activeImageUrl}
                                    alt={work.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full"
                                    style={imageStyle}
                                  />
                                )}
                              </div>
                              <div className="flex-1 min-w-0 space-y-1.5 pt-0.5">
                                <div className="flex items-center justify-between text-[10px] font-mono-ticket tracking-wider text-pink-600 uppercase">
                                  <span>PENTAS THEATER</span>
                                  <span>{work.releaseYear ?? '2026'}</span>
                                </div>
                                <h3 className="font-display font-bold text-xl leading-snug text-[#2e1724] line-clamp-2">
                                  {work.title}
                                </h3>
                                <div className="flex items-center gap-1 pt-0.5">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <Heart
                                      key={i}
                                      className={`w-3.5 h-3.5 ${
                                        i < work.favoriteRating
                                          ? 'fill-pink-500 text-pink-500'
                                          : 'text-pink-200'
                                      }`}
                                    />
                                  ))}
                                  <span className="text-[11px] font-mono-ticket ml-1 text-pink-700 font-semibold">
                                    {work.favoriteRating}.0
                                  </span>
                                </div>
                                {work.genres.length > 0 && (
                                  <div className="text-[10px] text-[#8c6477] truncate">
                                    {work.genres.slice(0, 3).join(' / ')}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Full-width Impression Box with ample vertical space */}
                            <div className="flex-1 min-h-0 p-3.5 rounded-2xl bg-pink-50/85 border border-pink-100 flex flex-col">
                              <div className="text-[10px] font-semibold tracking-wider text-pink-500 mb-1.5 shrink-0">
                                {spoilerFree ? 'SPOILER-FREE PICK' : 'IMPRESSION'}
                              </div>
                              <p
                                className={`${
                                  impressionText.length > 180
                                    ? 'text-[11px] leading-relaxed'
                                    : 'text-xs leading-relaxed'
                                } text-[#4e3140] whitespace-pre-line break-words`}
                              >
                                {impressionText}
                              </p>
                            </div>

                            {/* Mood Tags */}
                            <div className="flex flex-wrap gap-1.5 shrink-0">
                              {work.moodTags.slice(0, 4).map((t) => (
                                <span
                                  key={t}
                                  className="text-[10px] px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 font-medium"
                                >
                                  #{t}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : ratio === '9:16' ? (
                          /* 9:16 Vertical Ticket: Top Main Ticket + Bottom Stub */
                          <div className="flex-1 min-h-0 p-5 flex flex-col justify-between gap-3 relative overflow-hidden">
                            {/* Top Visual */}
                            <div className="w-full h-44 rounded-2xl overflow-hidden shrink-0 shadow-md bg-pink-100">
                              {activeImageUrl && (
                                <img
                                  src={activeImageUrl}
                                  alt={work.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full"
                                  style={imageStyle}
                                />
                              )}
                            </div>

                            {/* Title & Rating */}
                            <div className="space-y-1.5 shrink-0">
                              <div className="flex items-center justify-between text-[10px] font-mono-ticket tracking-widest text-pink-600 uppercase">
                                <span>PENTAS THEATER • ADMIT ONE</span>
                                <span>{work.releaseYear ?? '2026'}</span>
                              </div>
                              <h3 className="font-display font-bold text-xl leading-snug text-[#2e1724] line-clamp-2">
                                {work.title}
                              </h3>
                              <div className="flex items-center gap-1">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Heart
                                    key={i}
                                    className={`w-3.5 h-3.5 ${
                                      i < work.favoriteRating
                                        ? 'fill-pink-500 text-pink-500'
                                        : 'text-pink-200'
                                    }`}
                                  />
                                ))}
                                <span className="text-[11px] font-mono-ticket ml-1 text-pink-700 font-semibold">
                                  {work.favoriteRating}.0
                                </span>
                              </div>
                            </div>

                            {/* Generous Vertical Impression Box */}
                            <div className="flex-1 min-h-0 p-3.5 rounded-2xl bg-pink-50/85 border border-pink-100 flex flex-col">
                              <div className="text-[10px] font-semibold tracking-wider text-pink-500 mb-1.5 shrink-0">
                                {spoilerFree ? 'SPOILER-FREE PICK' : 'IMPRESSION'}
                              </div>
                              <p
                                className={`${
                                  impressionText.length > 180
                                    ? 'text-[11px] leading-relaxed'
                                    : 'text-xs leading-relaxed'
                                } text-[#4e3140] whitespace-pre-line break-words`}
                              >
                                {impressionText}
                              </p>
                            </div>

                            {/* Mood Tags */}
                            <div className="flex flex-wrap gap-1.5 shrink-0">
                              {work.moodTags.slice(0, 4).map((t) => (
                                <span
                                  key={t}
                                  className="text-[10px] px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 font-medium"
                                >
                                  #{t}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : (
                          /* 16:9 Landscape Ticket: 72% Left Main Area */
                          <div className="w-[72%] h-full p-5 flex flex-row gap-4 relative overflow-hidden">
                            {/* Image */}
                            <div className="w-40 h-full rounded-2xl overflow-hidden shrink-0 shadow-md bg-pink-100">
                              {activeImageUrl && (
                                <img
                                  src={activeImageUrl}
                                  alt={work.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full"
                                  style={imageStyle}
                                />
                              )}
                            </div>

                            {/* Details */}
                            <div className="flex-1 flex flex-col justify-between gap-2 min-w-0">
                              <div className="space-y-1 shrink-0">
                                <div className="flex items-center justify-between text-[10px] font-mono-ticket tracking-widest text-pink-600 uppercase">
                                  <span>PENTAS THEATER • ADMIT ONE</span>
                                  <span>{work.releaseYear ?? '2026'}</span>
                                </div>
                                <h3 className="font-display font-bold text-xl leading-snug text-[#2e1724] line-clamp-2">
                                  {work.title}
                                </h3>
                                <div className="flex items-center gap-1">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <Heart
                                      key={i}
                                      className={`w-3.5 h-3.5 ${
                                        i < work.favoriteRating
                                          ? 'fill-pink-500 text-pink-500'
                                          : 'text-pink-200'
                                      }`}
                                    />
                                  ))}
                                  <span className="text-[11px] font-mono-ticket ml-1 text-pink-700 font-semibold">
                                    {work.favoriteRating}.0
                                  </span>
                                </div>
                              </div>

                              <div className="flex-1 min-h-0 p-3 rounded-xl bg-pink-50/85 border border-pink-100 flex flex-col justify-start">
                                <div className="text-[10px] font-semibold tracking-wider text-pink-500 mb-1 shrink-0">
                                  {spoilerFree ? 'SPOILER-FREE PICK' : 'IMPRESSION'}
                                </div>
                                <p
                                  className={`${
                                    impressionText.length > 125
                                      ? 'text-[10.5px] leading-snug'
                                      : 'text-[11.5px] leading-relaxed'
                                  } text-[#4e3140] whitespace-pre-line break-words`}
                                >
                                  {impressionText}
                                </p>
                              </div>

                              <div className="flex flex-wrap gap-1.5 shrink-0">
                                {work.moodTags.slice(0, 4).map((t) => (
                                  <span
                                    key={t}
                                    className="text-[10px] px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 font-medium"
                                  >
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Perforated Tear Line */}
                        <div
                          className={`relative flex items-center justify-center shrink-0 ${
                            ratio === '9:16'
                              ? 'w-full h-0 border-t-2 border-dashed border-pink-300'
                              : 'h-full w-0 border-l-2 border-dashed border-pink-300'
                          }`}
                        >
                          <div
                            className={`w-6 h-6 rounded-full bg-[#fce7f3] absolute ${
                              ratio === '9:16' ? '-left-3' : '-top-3'
                            }`}
                          />
                          <div
                            className={`w-6 h-6 rounded-full bg-[#fde4ec] absolute ${
                              ratio === '9:16' ? '-right-3' : '-bottom-3'
                            }`}
                          />
                        </div>

                        {/* Right / Bottom Stub */}
                        <div
                          className={`${
                            ratio === '9:16'
                              ? 'px-5 py-4 flex-row items-center justify-between shrink-0'
                              : 'w-[28%] h-full p-4 flex-col justify-between shrink-0'
                          } bg-gradient-to-b from-pink-50/90 to-amber-50/70 flex gap-3`}
                        >
                          <div className={`${ratio === '9:16' ? 'flex gap-4' : 'space-y-3'}`}>
                            <div>
                              <div className="text-[9px] font-mono-ticket tracking-widest text-pink-500">
                                DATE
                              </div>
                              <div className="font-mono-ticket font-bold text-xs sm:text-sm text-[#2e1724]">
                                {latestLog ? formatDotDate(latestLog.date) : '2026.--.--'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] font-mono-ticket tracking-widest text-pink-500">
                                SCREEN
                              </div>
                              <div className="font-bold text-xs text-[#2e1724] truncate max-w-[115px]">
                                {latestLog?.service || work.streamingProviders[0] || 'MY THEATER'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] font-mono-ticket tracking-widest text-pink-500">
                                SEAT / VIEWS
                              </div>
                              <div className="font-mono-ticket font-bold text-xs sm:text-sm text-[#2e1724]">
                                NO.{String(Math.max(1, work.watchLogs.length)).padStart(2, '0')}
                              </div>
                            </div>
                          </div>

                          {/* Decorative Barcode */}
                          <div className="flex flex-col items-center gap-1 shrink-0">
                            <div className="flex items-end gap-[1.5px] h-9">
                              {BARCODE_WIDTHS.map((w, idx) => (
                                <div
                                  key={idx}
                                  style={{ width: Math.max(1, w - 0.5), height: idx % 3 === 0 ? 36 : 28 }}
                                  className="bg-[#3b2330]/85 rounded-[1px]"
                                />
                              ))}
                            </div>
                            <span className="font-mono-ticket text-[8.5px] tracking-[0.16em] text-[#6e4e5e]">
                              PT-{work.releaseYear ?? 2026}-001
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TEMPLATE 2: POLAROID SCENE */}
                  {template === 'polaroid' && (
                    <div
                      className="w-full h-full p-7 flex items-center justify-center relative"
                      style={{
                        background:
                          'linear-gradient(145deg, #fff1f5 0%, #f5e6d3 55%, #fce7f3 100%)',
                      }}
                    >
                      {/* Subtle blurred ambient background */}
                      {activeImageUrl && (
                        <img
                          src={activeImageUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover opacity-25 blur-2xl scale-110"
                        />
                      )}

                      <div
                        className={`relative z-10 bg-white shadow-2xl rounded-md flex flex-col ${
                          ratio === '16:9'
                            ? 'w-[700px] h-[395px] p-4 pb-5'
                            : ratio === '1:1'
                              ? 'w-[510px] h-[575px] p-5 pb-6'
                              : 'w-[380px] h-[690px] p-4 pb-6'
                        }`}
                      >
                        <div className="flex-1 w-full overflow-hidden bg-slate-100 rounded-[2px]">
                          {activeImageUrl && (
                            <img
                              src={activeImageUrl}
                              alt={work.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full"
                              style={imageStyle}
                            />
                          )}
                        </div>

                        <div className="pt-4 px-1 space-y-2 text-[#3b2330]">
                          <p className="font-handwriting text-base sm:text-lg font-semibold leading-snug text-center line-clamp-2">
                            {polaroidQuote}
                          </p>
                          <div className="flex items-center justify-between text-xs text-[#7c5c6c] pt-1 border-t border-pink-100">
                            <span className="font-display font-bold truncate max-w-[60%]">
                              {work.title}
                            </span>
                            <span className="font-mono-ticket text-[11px]">
                              {latestLog ? formatDotDate(latestLog.date) : 'PENTAS THEATER'}
                            </span>
                          </div>
                          {work.moodTags.length > 0 && (
                            <div className="flex flex-wrap justify-center gap-1.5 pt-0.5">
                              {work.moodTags.slice(0, 4).map((t) => (
                                <span
                                  key={t}
                                  className="text-[10px] px-2 py-0.5 rounded-full bg-pink-50 text-pink-600 font-medium"
                                >
                                  #{t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TEMPLATE 3: GLASSY SHOWCASE */}
                  {template === 'glassy' && (
                    <div className="w-full h-full relative flex items-center justify-center p-7 bg-[#1a1026]">
                      {/* Blurred background visual */}
                      {(work.backdropUrl || activeImageUrl) && (
                        <img
                          src={work.backdropUrl || activeImageUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-75"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-br from-pink-500/25 via-black/30 to-indigo-900/45" />

                      {/* Frosted Glass Card */}
                      <div
                        className={`relative z-10 w-full h-full rounded-3xl p-6 flex ${
                          ratio === '9:16' ? 'flex-col gap-5' : 'flex-row gap-6 items-center'
                        } text-white border border-white/40 shadow-2xl`}
                        style={{
                          background: 'rgba(255, 255, 255, 0.16)',
                          backdropFilter: 'blur(18px)',
                          WebkitBackdropFilter: 'blur(18px)',
                        }}
                      >
                        <div
                          className={`${
                            ratio === '9:16'
                              ? 'w-full h-64'
                              : ratio === '1:1'
                                ? 'w-44 h-64'
                                : 'w-48 h-72'
                          } rounded-2xl overflow-hidden shadow-xl border border-white/40 shrink-0`}
                        >
                          {activeImageUrl && (
                            <img
                              src={activeImageUrl}
                              alt={work.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full"
                              style={imageStyle}
                            />
                          )}
                        </div>

                        <div className="flex-1 flex flex-col justify-between h-full min-w-0 py-1">
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between text-[11px] font-mono-ticket tracking-widest text-pink-200">
                              <span>PENTAS GLASSY CARD</span>
                              <span>{work.releaseYear ?? ''}</span>
                            </div>
                            <h3 className="font-display font-bold text-2xl sm:text-3xl leading-tight drop-shadow">
                              {work.title}
                            </h3>

                            <div className="flex items-center gap-1">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Heart
                                  key={i}
                                  className={`w-4 h-4 ${
                                    i < work.favoriteRating
                                      ? 'fill-pink-400 text-pink-400'
                                      : 'text-white/30'
                                  }`}
                                />
                              ))}
                              {spoilerFree && (
                                <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-white/20">
                                  ネタバレなし
                                </span>
                              )}
                            </div>

                            <p className="text-xs sm:text-sm leading-relaxed text-white/90 line-clamp-5">
                              {spoilerFree
                                ? spoilerFreeText
                                : work.spoilerFreeIntro.lines || work.officialSynopsis || impressionText}
                            </p>
                          </div>

                          <div className="space-y-2.5 pt-2">
                            {work.moodTags.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {work.moodTags.slice(0, 4).map((t) => (
                                  <span
                                    key={t}
                                    className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-white"
                                  >
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            )}

                            {favSong && (
                              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/25 border border-white/20 text-xs">
                                <Music className="w-3.5 h-3.5 text-pink-300 shrink-0" />
                                <span className="truncate">
                                  推しサントラ: <strong>{favSong.title}</strong> / {favSong.artist}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Controls Panel */}
          <div
            className="lg:col-span-5 p-5 space-y-5 border-t lg:border-t-0 lg:border-l"
            style={{ borderColor: 'var(--divider)' }}
          >
            {/* Template Picker */}
            <div className="space-y-2">
              <label className="block text-xs font-bold">1. デザインテンプレート</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'ticket', label: '映画チケット', icon: Ticket },
                    { id: 'polaroid', label: 'ポラロイド', icon: Camera },
                    { id: 'glassy', label: 'ガラスクリア', icon: Sparkles },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = template === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTemplate(item.id)}
                      className="p-2.5 rounded-2xl text-xs font-semibold flex flex-col items-center gap-1.5 transition cursor-pointer"
                      style={
                        active
                          ? { background: 'var(--accent)', color: '#fff' }
                          : {
                              background: 'var(--glass-bg-subtle)',
                              color: 'var(--text-secondary)',
                              border: '1px solid var(--divider)',
                            }
                      }
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ratio Picker */}
            <div className="space-y-2">
              <label className="block text-xs font-bold">2. サイズ比率</label>
              <div className="grid grid-cols-3 gap-2">
                {(['16:9', '1:1', '9:16'] as MovieCardRatio[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRatio(r)}
                    className="py-2 px-2 rounded-xl text-xs font-semibold transition cursor-pointer"
                    style={
                      ratio === r
                        ? {
                            background: 'var(--accent-soft)',
                            color: 'var(--accent-text)',
                            border: '1px solid var(--accent-border)',
                          }
                        : {
                            background: 'var(--glass-bg-subtle)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--divider)',
                          }
                    }
                  >
                    {RATIO_DIMENSIONS[r].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Image Source Picker */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold">3. 画像ソース＆トリミング調整</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'poster', label: '縦長ポスター' },
                    { id: 'backdrop', label: '横長ビジュアル' },
                    { id: 'scene', label: '好きなシーン' },
                  ] as const
                ).map((src) => (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => setImageSource(src.id)}
                    className="py-2 px-2 rounded-xl text-xs font-semibold transition cursor-pointer"
                    style={
                      imageSource === src.id
                        ? {
                            background: 'var(--accent-soft)',
                            color: 'var(--accent-text)',
                            border: '1px solid var(--accent-border)',
                          }
                        : {
                            background: 'var(--glass-bg-subtle)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--divider)',
                          }
                    }
                  >
                    {src.label}
                  </button>
                ))}
              </div>

              {imageSource === 'scene' && work.favoriteScenes.length > 1 && (
                <select
                  value={selectedSceneIndex}
                  onChange={(e) => setSelectedSceneIndex(Number(e.target.value))}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs"
                >
                  {work.favoriteScenes.map((s, idx) => (
                    <option key={s.id} value={idx}>
                      シーン {idx + 1}: {s.quote || s.memo || '無題'}
                    </option>
                  ))}
                </select>
              )}

              {/* Position & Zoom Sliders */}
              <div className="glass-panel-subtle rounded-2xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-16 shrink-0 opacity-80">横位置 ({posX}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={posX}
                    onChange={(e) => setPosX(Number(e.target.value))}
                    className="flex-1 accent-pink-500"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="w-16 shrink-0 opacity-80">縦位置 ({posY}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={posY}
                    onChange={(e) => setPosY(Number(e.target.value))}
                    className="flex-1 accent-pink-500"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="w-16 shrink-0 opacity-80">ズーム ({zoom}%)</span>
                  <input
                    type="range"
                    min={100}
                    max={180}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="flex-1 accent-pink-500"
                  />
                </div>
              </div>
            </div>

            {/* Spoiler-Free Toggle */}
            <div className="glass-panel-subtle rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <EyeOff className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <div>
                  <div className="text-xs font-bold">ネタバレ配慮スイッチ</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    ONで感想を隠し、ネタバレなしあらすじ＋評価のみ表示
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={spoilerFree}
                onClick={() => setSpoilerFree((v) => !v)}
                className="w-12 h-7 rounded-full p-1 transition shrink-0 cursor-pointer"
                style={{
                  background: spoilerFree ? 'var(--accent)' : 'rgba(148, 163, 184, 0.45)',
                }}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    spoilerFree ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Export Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={exporting}
                className="py-3 px-4 rounded-2xl text-sm font-semibold text-white shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                PNG保存
              </button>

              <button
                type="button"
                onClick={handleShare}
                disabled={exporting}
                className="py-3 px-4 rounded-2xl glass-panel text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Share2 className="w-4 h-4" />
                SNSシェア
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

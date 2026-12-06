export function getAppleMusicSearchUrl(title: string, artist: string): string {
  const query = [title.trim(), artist.trim()].filter(Boolean).join(' ');
  return `https://music.apple.com/jp/search?term=${encodeURIComponent(query).replace(/%20/g, '+')}`;
}

export function getSpotifySearchUrl(title: string, artist: string): string {
  const query = [title.trim(), artist.trim()].filter(Boolean).join(' ');
  return `https://open.spotify.com/search/${encodeURIComponent(query)}`;
}

export function formatDotDate(isoDate: string): string {
  if (!isoDate) return '----.--.--';
  return isoDate.replace(/-/g, '.');
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

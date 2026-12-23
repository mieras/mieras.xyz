export interface SpotifyTrack {
  id: string;
  artist: string;
  title: string;
  albumArt: string;
  trackUrl: string;
  year: number | null;
  playedAt: string | null;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
// Keyed by limit: the homepage and /feed ask for different amounts
const cache = new Map<number, { tracks: SpotifyTrack[]; ts: number }>();

async function getAccessToken(clientId: string, clientSecret: string, refreshToken: string): Promise<string> {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    throw new Error(`Spotify token refresh failed: ${res.status}`);
  }

  const data = await res.json();
  return data.access_token as string;
}

export async function getRecentlyPlayed(limit = 10): Promise<SpotifyTrack[]> {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    console.warn("[spotify] Missing env vars — skipping Spotify marquee.");
    return [];
  }

  const cached = cache.get(limit);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.tracks;
  }

  try {
    const accessToken = await getAccessToken(clientId, clientSecret, refreshToken);

    const res = await fetch(
      `https://api.spotify.com/v1/me/player/recently-played?limit=${limit}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!res.ok) {
      throw new Error(`Spotify recently-played failed: ${res.status}`);
    }

    const data = await res.json();
    const seen = new Set<string>();
    const tracks: SpotifyTrack[] = [];

    for (const item of data.items ?? []) {
      const track = item.track;
      if (!track || seen.has(track.id)) continue;
      seen.add(track.id);

      const albumArt =
        track.album?.images?.find((img: { width: number }) => img.width >= 64)?.url ??
        track.album?.images?.[track.album.images.length - 1]?.url ??
        "";

      const release = track.album?.release_date as string | undefined;
      const year = release ? Number(release.slice(0, 4)) || null : null;

      tracks.push({
        id: track.id,
        artist: track.artists?.map((a: { name: string }) => a.name).join(", ") ?? "",
        title: track.name ?? "",
        albumArt,
        trackUrl: track.external_urls?.spotify ?? "",
        year,
        playedAt: typeof item.played_at === "string" ? item.played_at : null,
      });
    }

    cache.set(limit, { tracks, ts: Date.now() });
    return tracks;
  } catch (err) {
    console.warn("[spotify] Failed to fetch recently played:", err);
    return [];
  }
}

import type {
  LatestTrack,
  SoundCloudProfileResponse,
  SoundCloudTrack,
  SoundCloudUser
} from "./types.js";

interface NormalizeProfileInput {
  readonly user: SoundCloudUser;
  readonly tracks: readonly SoundCloudTrack[];
  readonly profileUrl: string;
  readonly cacheTtlSeconds: number;
  readonly fetchedAt: Date;
}

export function normalizeProfileData(input: NormalizeProfileInput): SoundCloudProfileResponse {
  const trackCount = readNumber(input.user.track_count) ?? input.tracks.length;
  const playValues = input.tracks
    .map((track) => readNumber(track.playback_count))
    .filter(isNumber);
  const likeValues = input.tracks
    .map((track) => readNumber(track.favoritings_count) ?? readNumber(track.likes_count))
    .filter(isNumber);

  const plays = playValues.length > 0 ? sum(playValues) : null;
  const likes = likeValues.length > 0
    ? sum(likeValues)
    : readNumber(input.user.public_favorites_count);

  return {
    artist: {
      name: pickDisplayName(input.user),
      avatarUrl: normalizeImageUrl(input.user.avatar_url),
      description: normalizeText(input.user.description),
      profileUrl: input.user.permalink_url ?? input.profileUrl,
      username: normalizeText(input.user.username)
    },
    stats: {
      tracks: trackCount,
      likes,
      likesIsEstimated: input.tracks.length < trackCount || likeValues.length === 0,
      plays,
      playsIsEstimated: input.tracks.length < trackCount,
      sampledTracks: input.tracks.length
    },
    latestTrack: normalizeLatestTrack(findLatestTrack(input.tracks)),
    source: {
      cached: false,
      fetchedAt: input.fetchedAt.toISOString(),
      cacheTtlSeconds: input.cacheTtlSeconds
    }
  };
}

export function extractTracks(response: unknown): readonly SoundCloudTrack[] {
  if (Array.isArray(response)) {
    return response.filter(isTrackLike);
  }

  if (isRecord(response) && Array.isArray(response.collection)) {
    return response.collection.filter(isTrackLike);
  }

  return [];
}

export function extractUserUrn(user: SoundCloudUser): string {
  const urn = normalizeText(user.urn);
  if (urn) {
    return urn;
  }

  const id = user.id;
  if (typeof id === "number" || typeof id === "string") {
    return String(id);
  }

  throw new Error("SoundCloud profile did not include a usable user id");
}

export function withCachedSource(
  profile: SoundCloudProfileResponse,
  cached: boolean
): SoundCloudProfileResponse {
  return {
    ...profile,
    source: {
      ...profile.source,
      cached
    }
  };
}

function pickDisplayName(user: SoundCloudUser): string {
  return normalizeText(user.full_name)
    ?? normalizeText(user.username)
    ?? normalizeText(user.permalink)
    ?? "SoundCloud Artist";
}

function findLatestTrack(tracks: readonly SoundCloudTrack[]): SoundCloudTrack | null {
  if (tracks.length === 0) {
    return null;
  }

  return [...tracks].sort((left, right) => {
    const rightDate = Date.parse(right.created_at ?? "");
    const leftDate = Date.parse(left.created_at ?? "");
    return safeTimestamp(rightDate) - safeTimestamp(leftDate);
  })[0] ?? null;
}

function normalizeLatestTrack(track: SoundCloudTrack | null): LatestTrack | null {
  if (!track) {
    return null;
  }

  return {
    title: normalizeText(track.title) ?? "Untitled track",
    artworkUrl: normalizeImageUrl(track.artwork_url),
    url: normalizeText(track.permalink_url),
    publishedAt: normalizeText(track.created_at),
    plays: readNumber(track.playback_count),
    likes: readNumber(track.favoritings_count) ?? readNumber(track.likes_count),
    durationMs: readNumber(track.duration)
  };
}

function normalizeImageUrl(value: string | null | undefined): string | null {
  const url = normalizeText(value);
  return url?.replace("-large.", "-t500x500.") ?? null;
}

function normalizeText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function readNumber(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function isNumber(value: number | null): value is number {
  return typeof value === "number";
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function safeTimestamp(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function isTrackLike(value: unknown): value is SoundCloudTrack {
  return isRecord(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

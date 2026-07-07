export interface SoundCloudUser {
  readonly id?: number | string | null;
  readonly urn?: string | null;
  readonly kind?: string | null;
  readonly avatar_url?: string | null;
  readonly description?: string | null;
  readonly full_name?: string | null;
  readonly permalink?: string | null;
  readonly permalink_url?: string | null;
  readonly public_favorites_count?: number | null;
  readonly track_count?: number | null;
  readonly username?: string | null;
}

export interface SoundCloudTrack {
  readonly artwork_url?: string | null;
  readonly created_at?: string | null;
  readonly duration?: number | null;
  readonly favoritings_count?: number | null;
  readonly likes_count?: number | null;
  readonly permalink_url?: string | null;
  readonly playback_count?: number | null;
  readonly title?: string | null;
  readonly urn?: string | null;
}

export interface SoundCloudTracksCollection {
  readonly collection?: readonly SoundCloudTrack[];
  readonly next_href?: string | null;
}

export type SoundCloudTracksResponse =
  | readonly SoundCloudTrack[]
  | SoundCloudTracksCollection;

export interface SoundCloudTokenResponse {
  readonly access_token?: string;
  readonly refresh_token?: string;
  readonly expires_in?: number;
  readonly scope?: string;
}

export interface ArtistProfile {
  readonly name: string;
  readonly avatarUrl: string | null;
  readonly description: string | null;
  readonly profileUrl: string;
  readonly username: string | null;
}

export interface ProfileStats {
  readonly tracks: number | null;
  readonly likes: number | null;
  readonly likesIsEstimated: boolean;
  readonly plays: number | null;
  readonly playsIsEstimated: boolean;
  readonly sampledTracks: number;
}

export interface LatestTrack {
  readonly title: string;
  readonly artworkUrl: string | null;
  readonly url: string | null;
  readonly publishedAt: string | null;
  readonly plays: number | null;
  readonly likes: number | null;
  readonly durationMs: number | null;
}

export interface ProfileSource {
  readonly cached: boolean;
  readonly fetchedAt: string;
  readonly cacheTtlSeconds: number;
}

export interface SoundCloudProfileResponse {
  readonly artist: ArtistProfile;
  readonly stats: ProfileStats;
  readonly latestTrack: LatestTrack | null;
  readonly source: ProfileSource;
}

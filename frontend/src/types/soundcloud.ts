export interface SoundCloudProfileResponse {
  readonly artist: {
    readonly name: string;
    readonly avatarUrl: string | null;
    readonly description: string | null;
    readonly profileUrl: string;
    readonly username: string | null;
  };
  readonly stats: {
    readonly tracks: number | null;
    readonly likes: number | null;
    readonly likesIsEstimated: boolean;
    readonly plays: number | null;
    readonly playsIsEstimated: boolean;
    readonly sampledTracks: number;
  };
  readonly latestTrack: {
    readonly title: string;
    readonly artworkUrl: string | null;
    readonly url: string | null;
    readonly publishedAt: string | null;
    readonly plays: number | null;
    readonly likes: number | null;
    readonly durationMs: number | null;
  } | null;
  readonly source: {
    readonly cached: boolean;
    readonly fetchedAt: string;
    readonly cacheTtlSeconds: number;
  };
}

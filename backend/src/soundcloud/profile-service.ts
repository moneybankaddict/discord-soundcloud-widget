import { TimedCache } from "../cache.js";
import type { AppConfig } from "../config.js";
import { SoundCloudClient } from "./client.js";
import {
  extractTracks,
  extractUserUrn,
  normalizeProfileData,
  withCachedSource
} from "./normalize.js";
import type { SoundCloudProfileResponse } from "./types.js";

export interface ProfileService {
  getProfile(): Promise<SoundCloudProfileResponse>;
}

export class SoundCloudProfileService implements ProfileService {
  private readonly cache: TimedCache<SoundCloudProfileResponse>;
  private readonly client: SoundCloudClient;

  public constructor(private readonly config: AppConfig) {
    this.client = new SoundCloudClient({
      clientId: config.soundCloudClientId,
      clientSecret: config.soundCloudClientSecret
    });
    this.cache = new TimedCache<SoundCloudProfileResponse>(
      config.soundCloudCacheTtlSeconds * 1000
    );
  }

  public async getProfile(): Promise<SoundCloudProfileResponse> {
    const cached = this.cache.get();
    if (cached) {
      return withCachedSource(cached, true);
    }

    const resolvedUser = await this.client.resolveProfileUrl(this.config.soundCloudProfileUrl);
    const userUrn = extractUserUrn(resolvedUser);
    const user = await this.client.getUser(userUrn);
    const tracksResponse = await this.client.getUserTracks(
      userUrn,
      this.config.soundCloudTracksSampleLimit
    );
    const tracks = extractTracks(tracksResponse);

    const profile = normalizeProfileData({
      user,
      tracks,
      profileUrl: this.config.soundCloudProfileUrl,
      cacheTtlSeconds: this.config.soundCloudCacheTtlSeconds,
      fetchedAt: new Date()
    });

    this.cache.set(profile);
    return profile;
  }
}

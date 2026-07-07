import { describe, expect, it } from "vitest";
import { loadDiscordProfileSyncConfig } from "../src/config.js";
import { mapSoundCloudProfileToDiscordPayload } from "../src/discord/profile-sync.js";
import type { SoundCloudProfileResponse } from "../src/soundcloud/types.js";

describe("loadDiscordProfileSyncConfig", () => {
  it("keeps Discord sync disabled by default", () => {
    const config = loadDiscordProfileSyncConfig({});

    expect(config.enabled).toBe(false);
    expect(config.intervalSeconds).toBe(60);
  });

  it("requires ids and a bot token when sync is enabled", () => {
    expect(() => loadDiscordProfileSyncConfig({
      DISCORD_PROFILE_SYNC_ENABLED: "true"
    })).toThrow("DISCORD_APPLICATION_ID");
  });
});

describe("mapSoundCloudProfileToDiscordPayload", () => {
  it("maps SoundCloud profile data to Discord dynamic fields", () => {
    const payload = mapSoundCloudProfileToDiscordPayload(createProfile());

    expect(payload.data.dynamic).toContainEqual({
      type: 1,
      name: "artist_name",
      value: "djmiix1302"
    });
    expect(payload.data.dynamic).toContainEqual({
      type: 1,
      name: "tracks_value",
      value: "42 tracks"
    });
    expect(payload.data.dynamic).toContainEqual({
      type: 2,
      name: "plays_count",
      value: 982400
    });
    expect(payload.data.dynamic).toContainEqual({
      type: 1,
      name: "latest_track",
      value: "Orange Static"
    });
    expect(payload.data.dynamic).toContainEqual({
      type: 3,
      name: "latest_icon",
      value: {
        url: "https://i1.sndcdn.com/artworks-orange-static-t500x500.jpg",
        proxy_url: "https://i1.sndcdn.com/artworks-orange-static-t500x500.jpg",
        width: 300,
        height: 300,
        content_type: "image/jpeg",
        loading_state: 2,
        flags: 0
      }
    });
  });

  it("caps text values at Discord's 100 character limit", () => {
    const profile = createProfile();
    if (!profile.latestTrack) {
      throw new Error("Expected test profile to include a latest track");
    }

    const payload = mapSoundCloudProfileToDiscordPayload({
      ...profile,
      latestTrack: {
        ...profile.latestTrack,
        title: "x".repeat(140),
        url: `https://soundcloud.com/djmiix1302/${"very-long-track-slug-".repeat(8)}`
      }
    });
    const textFields = payload.data.dynamic.filter((field) => field.type === 1);

    expect(textFields.every((field) => field.value.length <= 100)).toBe(true);
  });
});

function createProfile(): SoundCloudProfileResponse {
  return {
    artist: {
      name: "djmiix1302",
      avatarUrl: null,
      description: "SoundCloud profile",
      profileUrl: "https://soundcloud.com/djmiix1302",
      username: "djmiix1302"
    },
    stats: {
      tracks: 42,
      likes: 12800,
      likesIsEstimated: true,
      plays: 982400,
      playsIsEstimated: true,
      sampledTracks: 50
    },
    latestTrack: {
      title: "Orange Static",
      artworkUrl: "https://i1.sndcdn.com/artworks-orange-static-t500x500.jpg",
      url: "https://soundcloud.com/djmiix1302/orange-static",
      publishedAt: "2026-07-07T12:00:00Z",
      plays: 4200,
      likes: 128,
      durationMs: 180000
    },
    source: {
      cached: false,
      fetchedAt: "2026-07-07T12:00:00Z",
      cacheTtlSeconds: 600
    }
  };
}

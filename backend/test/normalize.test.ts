import { describe, expect, it } from "vitest";
import {
  extractTracks,
  normalizeProfileData,
  withCachedSource
} from "../src/soundcloud/normalize.js";

describe("normalizeProfileData", () => {
  it("normalizes a complete SoundCloud profile", () => {
    const profile = normalizeProfileData({
      user: {
        username: "Momo Tears",
        avatar_url: "https://i1.sndcdn.com/avatars-large.jpg",
        description: "pink static forever",
        permalink_url: "https://soundcloud.com/momo",
        track_count: 4
      },
      tracks: [
        {
          title: "Late Night Shrine",
          created_at: "2026-02-01T10:00:00Z",
          playback_count: 100,
          favoritings_count: 7,
          permalink_url: "https://soundcloud.com/momo/late-night-shrine",
          duration: 180000
        },
        {
          title: "Older Demo",
          created_at: "2025-12-01T10:00:00Z",
          playback_count: 50,
          favoritings_count: 3
        }
      ],
      profileUrl: "https://soundcloud.com/momo",
      cacheTtlSeconds: 600,
      fetchedAt: new Date("2026-07-07T12:00:00Z")
    });

    expect(profile.artist.name).toBe("Momo Tears");
    expect(profile.stats.tracks).toBe(4);
    expect(profile.stats.plays).toBe(150);
    expect(profile.stats.playsIsEstimated).toBe(true);
    expect(profile.stats.likes).toBe(10);
    expect(profile.latestTrack?.title).toBe("Late Night Shrine");
  });

  it("falls back when SoundCloud omits optional stats", () => {
    const profile = normalizeProfileData({
      user: {
        permalink: "soft-static",
        public_favorites_count: 12
      },
      tracks: [],
      profileUrl: "https://soundcloud.com/soft-static",
      cacheTtlSeconds: 600,
      fetchedAt: new Date("2026-07-07T12:00:00Z")
    });

    expect(profile.artist.name).toBe("soft-static");
    expect(profile.stats.tracks).toBe(0);
    expect(profile.stats.likes).toBe(12);
    expect(profile.stats.plays).toBeNull();
    expect(profile.latestTrack).toBeNull();
  });

  it("marks cached responses without mutating the original", () => {
    const profile = normalizeProfileData({
      user: { username: "Cache Test" },
      tracks: [],
      profileUrl: "https://soundcloud.com/cache-test",
      cacheTtlSeconds: 600,
      fetchedAt: new Date("2026-07-07T12:00:00Z")
    });

    const cached = withCachedSource(profile, true);

    expect(profile.source.cached).toBe(false);
    expect(cached.source.cached).toBe(true);
  });
});

describe("extractTracks", () => {
  it("supports collection and array SoundCloud responses", () => {
    expect(extractTracks({ collection: [{ title: "A" }] })).toHaveLength(1);
    expect(extractTracks([{ title: "B" }])).toHaveLength(1);
  });
});

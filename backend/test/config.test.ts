import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("loads required SoundCloud configuration", () => {
    const config = loadConfig({
      SOUNDCLOUD_CLIENT_ID: "client",
      SOUNDCLOUD_CLIENT_SECRET: "secret",
      SOUNDCLOUD_PROFILE_URL: "https://soundcloud.com/monpseudo"
    });

    expect(config.soundCloudClientId).toBe("client");
    expect(config.soundCloudClientSecret).toBe("secret");
    expect(config.soundCloudProfileUrl).toBe("https://soundcloud.com/monpseudo");
    expect(config.soundCloudCacheTtlSeconds).toBe(600);
  });

  it("throws when a required secret is missing", () => {
    expect(() => loadConfig({
      SOUNDCLOUD_CLIENT_ID: "client",
      SOUNDCLOUD_PROFILE_URL: "https://soundcloud.com/monpseudo"
    })).toThrow(ConfigError);
  });

  it("rejects non-SoundCloud profile URLs", () => {
    expect(() => loadConfig({
      SOUNDCLOUD_CLIENT_ID: "client",
      SOUNDCLOUD_CLIENT_SECRET: "secret",
      SOUNDCLOUD_PROFILE_URL: "https://example.com/nope"
    })).toThrow(ConfigError);
  });
});

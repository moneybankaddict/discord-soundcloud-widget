import { describe, expect, it } from "vitest";
import { TimedCache } from "../src/cache.js";

describe("TimedCache", () => {
  it("returns values while they are inside the TTL", () => {
    const cache = new TimedCache<string>(1000);

    cache.set("pink-noise", 100);

    expect(cache.get(500)).toBe("pink-noise");
  });

  it("expires values after the TTL", () => {
    const cache = new TimedCache<string>(1000);

    cache.set("fade-out", 100);

    expect(cache.get(1200)).toBeNull();
  });
});

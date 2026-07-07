import dotenv from "dotenv";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export class ConfigError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export interface AppConfig {
  readonly nodeEnv: string;
  readonly port: number;
  readonly frontendOrigin: string;
  readonly soundCloudClientId: string;
  readonly soundCloudClientSecret: string;
  readonly soundCloudProfileUrl: string;
  readonly soundCloudCacheTtlSeconds: number;
  readonly soundCloudTracksSampleLimit: number;
}

export interface DiscordProfileSyncConfig {
  readonly enabled: boolean;
  readonly applicationId: string;
  readonly userId: string;
  readonly botToken: string;
  readonly intervalSeconds: number;
  readonly iconUrls: DiscordProfileSyncIconUrls;
}

export interface DiscordProfileSyncIconUrls {
  readonly tracks: string | null;
  readonly likes: string | null;
  readonly plays: string | null;
  readonly latest: string | null;
}

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(currentDir, "../..");
const backendRoot = resolve(repoRoot, "backend");

export function loadEnvFiles(): void {
  const candidates = [
    resolve(repoRoot, ".env"),
    resolve(backendRoot, ".env"),
    resolve(process.cwd(), ".env")
  ];

  for (const filePath of new Set(candidates)) {
    if (existsSync(filePath)) {
      dotenv.config({ path: filePath, override: false });
    }
  }
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const soundCloudClientId = readRequired(env, "SOUNDCLOUD_CLIENT_ID");
  const soundCloudClientSecret = readRequired(env, "SOUNDCLOUD_CLIENT_SECRET");
  const soundCloudProfileUrl = readRequired(env, "SOUNDCLOUD_PROFILE_URL");

  validateUrl(soundCloudProfileUrl, "SOUNDCLOUD_PROFILE_URL");

  return {
    nodeEnv: env.NODE_ENV ?? "development",
    port: readInteger(env.PORT, "PORT", 3001, 1, 65535),
    frontendOrigin: env.FRONTEND_ORIGIN ?? "http://localhost:5173",
    soundCloudClientId,
    soundCloudClientSecret,
    soundCloudProfileUrl,
    soundCloudCacheTtlSeconds: readInteger(
      env.SOUNDCLOUD_CACHE_TTL_SECONDS,
      "SOUNDCLOUD_CACHE_TTL_SECONDS",
      600,
      30,
      86_400
    ),
    soundCloudTracksSampleLimit: readInteger(
      env.SOUNDCLOUD_TRACKS_SAMPLE_LIMIT,
      "SOUNDCLOUD_TRACKS_SAMPLE_LIMIT",
      50,
      1,
      200
    )
  };
}

export function loadDiscordProfileSyncConfig(
  env: NodeJS.ProcessEnv = process.env
): DiscordProfileSyncConfig {
  const enabled = readBoolean(env.DISCORD_PROFILE_SYNC_ENABLED, false);
  const applicationId = readOptional(env, "DISCORD_APPLICATION_ID");
  const userId = readOptional(env, "DISCORD_USER_ID");
  const botToken = readOptional(env, "DISCORD_BOT_TOKEN");

  if (enabled) {
    requireSnowflake(applicationId, "DISCORD_APPLICATION_ID");
    requireSnowflake(userId, "DISCORD_USER_ID");

    if (!botToken) {
      throw new ConfigError("Missing required environment variable: DISCORD_BOT_TOKEN");
    }
  }

  return {
    enabled,
    applicationId,
    userId,
    botToken,
    intervalSeconds: readInteger(
      env.DISCORD_PROFILE_SYNC_INTERVAL_SECONDS,
      "DISCORD_PROFILE_SYNC_INTERVAL_SECONDS",
      60,
      60,
      86_400
    ),
    iconUrls: {
      tracks: readOptionalUrl(env, "DISCORD_TRACKS_ICON_URL"),
      likes: readOptionalUrl(env, "DISCORD_LIKES_ICON_URL"),
      plays: readOptionalUrl(env, "DISCORD_PLAYS_ICON_URL"),
      latest: readOptionalUrl(env, "DISCORD_LATEST_ICON_URL")
    }
  };
}

function readRequired(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();

  if (!value) {
    throw new ConfigError(`Missing required environment variable: ${name}`);
  }

  return value;
}

function readOptional(env: NodeJS.ProcessEnv, name: string): string {
  return env[name]?.trim() ?? "";
}

function readBoolean(value: string | undefined, fallback: boolean): boolean {
  if (!value) {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) {
    return true;
  }

  if (["0", "false", "no", "off"].includes(normalized)) {
    return false;
  }

  throw new ConfigError(`Boolean value expected, received: ${value}`);
}

function readInteger(
  value: string | undefined,
  name: string,
  fallback: number,
  min: number,
  max: number
): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new ConfigError(`${name} must be an integer between ${min} and ${max}`);
  }

  return parsed;
}

function validateUrl(value: string, name: string): void {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "soundcloud.com") {
      throw new Error("Invalid SoundCloud URL");
    }
  } catch {
    throw new ConfigError(`${name} must be a valid https://soundcloud.com/... URL`);
  }
}

function readOptionalUrl(env: NodeJS.ProcessEnv, name: string): string | null {
  const value = env[name]?.trim();
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "https:") {
      throw new Error("Invalid URL protocol");
    }
  } catch {
    throw new ConfigError(`${name} must be a valid https URL`);
  }

  return value;
}

function requireSnowflake(value: string, name: string): void {
  if (!/^\d{17,20}$/.test(value)) {
    throw new ConfigError(`${name} must be a Discord snowflake id`);
  }
}

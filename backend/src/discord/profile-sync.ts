import type {
  DiscordProfileSyncConfig,
  DiscordProfileSyncIconUrls
} from "../config.js";
import type { ProfileService } from "../soundcloud/profile-service.js";
import type { SoundCloudProfileResponse } from "../soundcloud/types.js";

const DISCORD_API_BASE_URL = "https://discord.com/api/v9";
const DISCORD_DYNAMIC_TEXT = 1;
const DISCORD_DYNAMIC_NUMBER = 2;
const DISCORD_DYNAMIC_IMAGE = 3;
const DISCORD_DYNAMIC_TEXT_MAX_LENGTH = 100;
const DEFAULT_TRACKS_ICON_URL =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Apple_Music_icon.svg/500px-Apple_Music_icon.svg.png?_=20221219073958";
const DEFAULT_LIKES_ICON_URL = "https://cdn-icons-png.flaticon.com/512/9784/9784055.png";
const DEFAULT_PLAYS_ICON_URL =
  "https://images.vexels.com/media/users/3/135176/isolated/preview/a6508e565d25ab01f79a35c4319e0083-play-button-flat-icon.png";

interface DiscordUnfurledMediaItem {
  readonly url: string;
  readonly proxy_url: string;
  readonly width: number;
  readonly height: number;
  readonly content_type: string;
  readonly loading_state: number;
  readonly flags: number;
}

type DiscordDynamicField =
  | {
      readonly type: typeof DISCORD_DYNAMIC_TEXT;
      readonly name: string;
      readonly value: string;
    }
  | {
      readonly type: typeof DISCORD_DYNAMIC_NUMBER;
      readonly name: string;
      readonly value: number;
    }
  | {
      readonly type: typeof DISCORD_DYNAMIC_IMAGE;
      readonly name: string;
      readonly value: DiscordUnfurledMediaItem;
    };

export interface DiscordProfilePayload {
  readonly data: {
    readonly dynamic: readonly DiscordDynamicField[];
  };
}

interface DiscordProfileClientOptions {
  readonly applicationId: string;
  readonly userId: string;
  readonly botToken: string;
  readonly fetch?: typeof fetch;
}

export class DiscordProfileSyncError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "DiscordProfileSyncError";
  }
}

export class DiscordProfileClient {
  private readonly fetchImpl: typeof fetch;

  public constructor(private readonly options: DiscordProfileClientOptions) {
    this.fetchImpl = options.fetch ?? fetch;
  }

  public async patchProfile(payload: DiscordProfilePayload): Promise<void> {
    const response = await this.fetchImpl(
      `${DISCORD_API_BASE_URL}/applications/${this.options.applicationId}/users/${this.options.userId}/identities/0/profile`,
      {
        method: "PATCH",
        headers: {
          authorization: `Bot ${this.options.botToken}`,
          "content-type": "application/json",
          "user-agent": "DiscordBot (https://github.com/discord/discord-api-docs, 1.0.0)"
        },
        body: JSON.stringify(payload)
      }
    );

    if (!response.ok) {
      throw new DiscordProfileSyncError(
        `Discord profile PATCH failed with status ${response.status}: ${await readBody(response)}`
      );
    }
  }
}

interface DiscordProfileSyncWorkerOptions {
  readonly profileService: ProfileService;
  readonly discordClient: DiscordProfileClient;
  readonly intervalSeconds: number;
  readonly iconUrls?: DiscordProfileSyncIconUrls;
  readonly logger?: Pick<typeof console, "error" | "info">;
}

export class DiscordProfileSyncWorker {
  private readonly logger: Pick<typeof console, "error" | "info">;
  private running = false;
  private timeout: NodeJS.Timeout | null = null;

  public constructor(private readonly options: DiscordProfileSyncWorkerOptions) {
    this.logger = options.logger ?? console;
  }

  public async syncOnce(): Promise<void> {
    const profile = await this.options.profileService.getProfile();
    const payloadOptions = this.options.iconUrls
      ? { iconUrls: this.options.iconUrls }
      : {};
    const payload = mapSoundCloudProfileToDiscordPayload(profile, payloadOptions);

    await this.options.discordClient.patchProfile(payload);

    this.logger.info(
      `Discord widget profile synced: ${profile.artist.name} (${payload.data.dynamic.length} fields)`
    );
  }

  public start(): void {
    if (this.running) {
      return;
    }

    this.running = true;
    void this.tick();
  }

  public stop(): void {
    this.running = false;

    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
  }

  private async tick(): Promise<void> {
    if (!this.running) {
      return;
    }

    try {
      await this.syncOnce();
    } catch (error) {
      this.logger.error(error);
    }

    if (!this.running) {
      return;
    }

    this.timeout = setTimeout(
      () => void this.tick(),
      this.options.intervalSeconds * 1000
    );
  }
}

export function buildDiscordProfileClient(
  config: DiscordProfileSyncConfig
): DiscordProfileClient {
  return new DiscordProfileClient({
    applicationId: config.applicationId,
    userId: config.userId,
    botToken: config.botToken
  });
}

export function mapSoundCloudProfileToDiscordPayload(
  profile: SoundCloudProfileResponse,
  options: { readonly iconUrls?: DiscordProfileSyncIconUrls } = {}
): DiscordProfilePayload {
  const tracksCount = profile.stats.tracks ?? 0;
  const likesCount = profile.stats.likes ?? 0;
  const playsCount = profile.stats.plays ?? 0;
  const latestTrack = profile.latestTrack;
  const latestTitle = latestTrack?.title ?? "No public track";
  const latestUrl = latestTrack?.url ?? profile.artist.profileUrl;
  const artistImage = profile.artist.avatarUrl;
  const latestImage = latestTrack?.artworkUrl ?? artistImage;
  const tracksIcon = options.iconUrls?.tracks ?? DEFAULT_TRACKS_ICON_URL;
  const likesIcon = options.iconUrls?.likes ?? DEFAULT_LIKES_ICON_URL;
  const playsIcon = options.iconUrls?.plays ?? DEFAULT_PLAYS_ICON_URL;
  const latestIcon = options.iconUrls?.latest ?? latestImage ?? artistImage;

  return {
    data: {
      dynamic: compactFields([
        textField("artist_name", profile.artist.name),
        textField("artist_username", profile.artist.username ? `@${profile.artist.username}` : ""),
        textField("artist_description", profile.artist.description ?? ""),
        textField("profile_url", profile.artist.profileUrl),
        textField("latest_track", latestTitle),
        textField("latest_track_url", latestUrl),
        textField("latest_summary", latestTrack ? `${latestTitle} - ${formatNumber(latestTrack.plays)} plays` : "No public track"),
        textField("tracks_label", "Tracks"),
        textField("tracks_value", `${formatNumber(profile.stats.tracks)} tracks`),
        textField("likes_label", "Likes"),
        textField("likes_value", `${formatNumber(profile.stats.likes)} likes`),
        textField("plays_label", "Plays"),
        textField("plays_value", `${formatNumber(profile.stats.plays)} plays`),
        textField("latest_label", "Latest"),
        textField("latest_value", latestTitle),
        textField("stats_summary", `${formatNumber(profile.stats.tracks)} tracks | ${formatNumber(profile.stats.likes)} likes | ${formatNumber(profile.stats.plays)} plays`),
        numberField("tracks_count", tracksCount),
        numberField("likes_count", likesCount),
        numberField("plays_count", playsCount),
        numberField("sampled_tracks", profile.stats.sampledTracks),
        numberField("latest_track_plays", latestTrack?.plays ?? 0),
        numberField("latest_track_likes", latestTrack?.likes ?? 0),
        imageField("artist_avatar_image", artistImage),
        imageField("latest_artwork_image", latestImage),
        imageField("tracks_icon", tracksIcon),
        imageField("likes_icon", likesIcon),
        imageField("plays_icon", playsIcon),
        imageField("latest_icon", latestIcon)
      ])
    }
  };
}

function textField(name: string, value: string): DiscordDynamicField {
  return {
    type: DISCORD_DYNAMIC_TEXT,
    name,
    value: value.slice(0, DISCORD_DYNAMIC_TEXT_MAX_LENGTH)
  };
}

function numberField(name: string, value: number): DiscordDynamicField {
  return {
    type: DISCORD_DYNAMIC_NUMBER,
    name,
    value
  };
}

function imageField(name: string, url: string | null | undefined): DiscordDynamicField | null {
  if (!url) {
    return null;
  }

  return {
    type: DISCORD_DYNAMIC_IMAGE,
    name,
    value: {
      url,
      proxy_url: url,
      width: 300,
      height: 300,
      content_type: inferImageContentType(url),
      loading_state: 2,
      flags: 0
    }
  };
}

function compactFields(
  fields: readonly (DiscordDynamicField | null)[]
): readonly DiscordDynamicField[] {
  return fields.filter((field): field is DiscordDynamicField => field !== null);
}

function formatNumber(value: number | null): string {
  if (value === null) {
    return "N/A";
  }

  return new Intl.NumberFormat("en", {
    notation: value >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1
  }).format(value);
}

function inferImageContentType(url: string): string {
  const path = new URL(url).pathname.toLowerCase();

  if (path.endsWith(".png")) {
    return "image/png";
  }

  if (path.endsWith(".webp")) {
    return "image/webp";
  }

  if (path.endsWith(".gif")) {
    return "image/gif";
  }

  return "image/jpeg";
}

async function readBody(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return "No response body";
  }
}

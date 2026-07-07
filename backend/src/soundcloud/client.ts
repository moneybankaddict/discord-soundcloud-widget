import { Buffer } from "node:buffer";
import type {
  SoundCloudTokenResponse,
  SoundCloudTracksResponse,
  SoundCloudUser
} from "./types.js";

export class SoundCloudApiError extends Error {
  public constructor(
    message: string,
    public readonly statusCode = 502
  ) {
    super(message);
    this.name = "SoundCloudApiError";
  }
}

export interface SoundCloudClientOptions {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly fetch?: typeof fetch;
}

interface TokenState {
  readonly accessToken: string;
  readonly expiresAt: number;
}

export class SoundCloudClient {
  private readonly fetchImpl: typeof fetch;
  private token: TokenState | null = null;

  public constructor(private readonly options: SoundCloudClientOptions) {
    this.fetchImpl = options.fetch ?? fetch;
  }

  public async resolveProfileUrl(profileUrl: string): Promise<SoundCloudUser> {
    return this.getJson<SoundCloudUser>("/resolve", { url: profileUrl });
  }

  public async getUser(userUrn: string): Promise<SoundCloudUser> {
    return this.getJson<SoundCloudUser>(`/users/${encodeURIComponent(userUrn)}`);
  }

  public async getUserTracks(
    userUrn: string,
    limit: number
  ): Promise<SoundCloudTracksResponse> {
    return this.getJson<SoundCloudTracksResponse>(`/users/${encodeURIComponent(userUrn)}/tracks`, {
      limit: String(limit),
      linked_partitioning: "1"
    });
  }

  private async getJson<T>(
    path: string,
    params: Record<string, string> = {}
  ): Promise<T> {
    const token = await this.getAccessToken();
    const url = new URL(path, "https://api.soundcloud.com");

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    const response = await this.fetchImpl(url, {
      headers: {
        accept: "application/json; charset=utf-8",
        authorization: `OAuth ${token}`
      },
      redirect: "follow"
    });

    if (!response.ok) {
      throw new SoundCloudApiError(
        `SoundCloud API request failed with status ${response.status}`,
        response.status
      );
    }

    return response.json() as Promise<T>;
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.token && now < this.token.expiresAt) {
      return this.token.accessToken;
    }

    const tokenResponse = await this.requestClientCredentialsToken();
    const accessToken = tokenResponse.access_token;
    if (!accessToken) {
      throw new SoundCloudApiError("SoundCloud token response did not include an access token");
    }

    const expiresInMs = (tokenResponse.expires_in ?? 3600) * 1000;
    this.token = {
      accessToken,
      expiresAt: now + expiresInMs - 30_000
    };

    return accessToken;
  }

  private async requestClientCredentialsToken(): Promise<SoundCloudTokenResponse> {
    const credentials = Buffer.from(
      `${this.options.clientId}:${this.options.clientSecret}`,
      "utf8"
    ).toString("base64");
    const body = new URLSearchParams({ grant_type: "client_credentials" });

    const response = await this.fetchImpl("https://secure.soundcloud.com/oauth/token", {
      method: "POST",
      headers: {
        accept: "application/json; charset=utf-8",
        authorization: `Basic ${credentials}`,
        "content-type": "application/x-www-form-urlencoded"
      },
      body
    });

    if (!response.ok) {
      throw new SoundCloudApiError(
        `SoundCloud token request failed with status ${response.status}`,
        response.status
      );
    }

    return response.json() as Promise<SoundCloudTokenResponse>;
  }
}

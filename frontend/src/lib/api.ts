import type { SoundCloudProfileResponse } from "../types/soundcloud";

interface ApiErrorBody {
  readonly message?: string;
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "";

export async function fetchSoundCloudProfile(
  signal?: AbortSignal
): Promise<SoundCloudProfileResponse> {
  const requestInit: RequestInit = {
    headers: {
      accept: "application/json"
    }
  };

  if (signal) {
    requestInit.signal = signal;
  }

  const response = await fetch(`${apiBaseUrl}/api/soundcloud/profile`, requestInit);

  if (!response.ok) {
    const body = await readErrorBody(response);
    throw new Error(body.message ?? "SoundCloud profile unavailable");
  }

  return response.json() as Promise<SoundCloudProfileResponse>;
}

async function readErrorBody(response: Response): Promise<ApiErrorBody> {
  try {
    return await response.json() as ApiErrorBody;
  } catch {
    return {};
  }
}

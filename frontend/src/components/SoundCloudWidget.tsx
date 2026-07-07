import {
  Cloud,
  ExternalLink,
  Heart,
  Headphones,
  Music2,
  Play,
  RefreshCw
} from "lucide-react";
import { useEffect, useState } from "react";
import { fetchSoundCloudProfile } from "../lib/api";
import { formatDate, formatDuration, formatNumber } from "../lib/format";
import type { SoundCloudProfileResponse } from "../types/soundcloud";
import { StatTile } from "./StatTile";
import { WidgetSkeleton } from "./WidgetSkeleton";

const waveformBars = [
  10, 18, 28, 16, 36, 24, 44, 20, 34, 48, 26, 18, 40, 30, 16, 36, 22, 46,
  32, 18, 42, 26, 14, 34, 48, 28, 20, 38, 24, 12
] as const;

type WidgetState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly profile: SoundCloudProfileResponse }
  | { readonly status: "error"; readonly message: string };

export function SoundCloudWidget(): JSX.Element {
  const [state, setState] = useState<WidgetState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });

    fetchSoundCloudProfile(controller.signal)
      .then((profile) => {
        setState({ status: "ready", profile });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          status: "error",
          message: error instanceof Error ? error.message : "SoundCloud profile unavailable"
        });
      });

    return () => {
      controller.abort();
    };
  }, [reloadKey]);

  if (state.status === "loading") {
    return <WidgetSkeleton />;
  }

  if (state.status === "error") {
    return (
      <article className="mx-auto w-full max-w-[430px] animate-fade-in overflow-hidden rounded-xl border border-[#d8d8d8] bg-white shadow-glow">
        <div className="h-3 bg-[#ff5500]" />
        <div className="p-5">
          <div className="flex items-start gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-md bg-[#ff5500]">
              <Cloud className="h-8 w-8 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-black tracking-normal text-[#111111]">
                SoundCloud offline
              </h1>
              <p className="mt-2 text-sm leading-6 text-[#666666]">{state.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#ff5500] px-4 text-sm font-black text-white shadow-lg shadow-orange-950/20 transition duration-200 hover:bg-[#ff3300] focus:outline-none focus:ring-2 focus:ring-[#ff5500] focus:ring-offset-2 focus:ring-offset-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      </article>
    );
  }

  const { profile } = state;
  const { artist, latestTrack, stats } = profile;
  const initials = artist.name.slice(0, 2).toUpperCase();

  return (
    <article className="mx-auto w-full max-w-[430px] animate-fade-in overflow-hidden rounded-xl border border-[#d8d8d8] bg-white text-[#111111] shadow-glow">
      <div className="bg-[linear-gradient(135deg,#ff7700_0%,#ff5500_48%,#ff3300_100%)] px-5 py-4 text-white">
        <div className="flex items-center justify-between gap-4">
          <SoundCloudMark />
          <div className="rounded-full bg-black/18 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em]">
            {profile.source.cached ? "Cached" : "Live"}
          </div>
        </div>
      </div>

      <div className="p-5">
        <header className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md border border-[#e1e1e1] bg-[#f2f2f2] shadow-md shadow-black/10">
            {artist.avatarUrl ? (
              <img
                src={artist.avatarUrl}
                alt=""
                className="h-full w-full object-cover"
                loading="eager"
              />
            ) : (
              <div className="grid h-full w-full place-items-center bg-[#ff5500] text-xl font-black text-white">
                {initials}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff5500]">
              SoundCloud
            </div>
            <h1 className="mt-1 truncate text-2xl font-black tracking-normal text-[#111111]">
              {artist.name}
            </h1>
            {artist.username ? (
              <p className="mt-1 truncate text-sm font-medium text-[#777777]">
                @{artist.username}
              </p>
            ) : null}
          </div>
        </header>

        {artist.description ? (
          <p className="mt-5 line-clamp-3 text-sm leading-6 text-[#555555]">
            {artist.description}
          </p>
        ) : (
          <p className="mt-5 text-sm leading-6 text-[#777777]">
            No profile description yet.
          </p>
        )}

        <section className="mt-5 grid grid-cols-3 gap-3" aria-label="SoundCloud stats">
          <StatTile
            icon={Music2}
            label="Tracks"
            value={formatNumber(stats.tracks)}
            hint={`${stats.sampledTracks} sampled`}
          />
          <StatTile
            icon={Heart}
            label="Likes"
            value={formatNumber(stats.likes)}
            hint={stats.likesIsEstimated ? "sampled" : "total"}
          />
          <StatTile
            icon={Headphones}
            label="Plays"
            value={formatNumber(stats.plays)}
            hint={stats.playsIsEstimated ? "sampled" : "total"}
          />
        </section>

        <section className="mt-5 rounded-lg border border-[#e1e1e1] bg-[#f7f7f7] p-3">
          {latestTrack ? (
            <div className="flex gap-3">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-[#dddddd] bg-white">
                {latestTrack.artworkUrl ? (
                  <img
                    src={latestTrack.artworkUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center">
                    <Music2 className="h-8 w-8 text-[#ff5500]" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff5500]">
                  Latest upload
                </div>
                <h2 className="mt-1 line-clamp-2 text-base font-black leading-5 text-[#111111]">
                  {latestTrack.title}
                </h2>
                <p className="mt-2 truncate text-xs text-[#777777]">
                  {formatDate(latestTrack.publishedAt)} | {formatDuration(latestTrack.durationMs)}
                </p>
                <Waveform />
                <div className="mt-3 flex items-center gap-2">
                  {latestTrack.url ? (
                    <a
                      href={latestTrack.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[#ff5500] px-3 text-sm font-black text-white transition duration-200 hover:bg-[#ff3300] focus:outline-none focus:ring-2 focus:ring-[#ff5500] focus:ring-offset-2 focus:ring-offset-[#f7f7f7]"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      Listen
                    </a>
                  ) : null}
                  <span className="truncate text-xs text-[#777777]">
                    {formatNumber(latestTrack.plays)} plays
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-24 items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-[#ff5500]/10">
                <Music2 className="h-6 w-6 text-[#ff5500]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-black text-[#111111]">No public tracks</h2>
                <p className="mt-1 text-sm text-[#777777]">
                  This profile has no track to show yet.
                </p>
              </div>
            </div>
          )}
        </section>

        <a
          href={artist.profileUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-[#d9d9d9] bg-white px-4 text-sm font-black text-[#222222] transition duration-200 hover:border-[#ff5500] hover:text-[#ff5500] focus:outline-none focus:ring-2 focus:ring-[#ff5500] focus:ring-offset-2 focus:ring-offset-white"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          Open SoundCloud
        </a>
      </div>
    </article>
  );
}

function SoundCloudMark(): JSX.Element {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-11 items-end justify-center gap-[2px] rounded-sm bg-white px-1.5 pb-1">
        <span className="h-2 w-1 rounded-full bg-[#ff5500]" />
        <span className="h-4 w-1 rounded-full bg-[#ff5500]" />
        <span className="h-5 w-1 rounded-full bg-[#ff5500]" />
        <Cloud className="h-5 w-5 text-[#ff5500]" aria-hidden="true" />
      </div>
      <span className="text-lg font-black leading-none tracking-normal">SoundCloud</span>
    </div>
  );
}

function Waveform(): JSX.Element {
  return (
    <div className="mt-3 flex h-12 items-center gap-[3px] overflow-hidden" aria-hidden="true">
      {waveformBars.map((height, index) => (
        <span
          key={`${height}-${index}`}
          className="w-[3px] shrink-0 rounded-full bg-[#ff5500]/80"
          style={{ height: `${height}px` }}
        />
      ))}
    </div>
  );
}

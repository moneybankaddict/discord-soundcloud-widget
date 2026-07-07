export function formatNumber(value: number | null): string {
  if (value === null) {
    return "N/A";
  }

  return new Intl.NumberFormat("en", {
    notation: value >= 10000 ? "compact" : "standard",
    maximumFractionDigits: 1
  }).format(value);
}

export function formatDate(value: string | null): string {
  if (!value) {
    return "recent";
  }

  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    return "recent";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(timestamp);
}

export function formatDuration(value: number | null): string {
  if (value === null) {
    return "--:--";
  }

  const totalSeconds = Math.max(0, Math.floor(value / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

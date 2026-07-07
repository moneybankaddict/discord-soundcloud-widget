export function WidgetSkeleton(): JSX.Element {
  return (
    <div className="mx-auto w-full max-w-[430px] animate-fade-in overflow-hidden rounded-xl border border-[#d8d8d8] bg-white shadow-glow">
      <div className="h-14 animate-pulse bg-[#ff5500]/70" />
      <div className="p-5">
        <div className="flex items-center gap-4">
        <div className="h-20 w-20 animate-pulse rounded-md bg-[#e5e5e5]" />
        <div className="min-w-0 flex-1 space-y-3">
          <div className="h-5 w-3/4 animate-pulse rounded bg-[#dfdfdf]" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-[#eeeeee]" />
        </div>
      </div>
      <div className="mt-5 space-y-2">
        <div className="h-3 animate-pulse rounded bg-[#eeeeee]" />
        <div className="h-3 w-4/5 animate-pulse rounded bg-[#eeeeee]" />
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="h-24 animate-pulse rounded-lg bg-[#eeeeee]" />
        <div className="h-24 animate-pulse rounded-lg bg-[#eeeeee]" />
        <div className="h-24 animate-pulse rounded-lg bg-[#eeeeee]" />
      </div>
      <div className="mt-5 h-28 animate-pulse rounded-lg bg-[#eeeeee]" />
      </div>
    </div>
  );
}

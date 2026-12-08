export default function DashboardLoading() {
  return (
    <div className="space-y-7 animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="h-9 w-52 rounded-xl bg-white/70" />
        <div className="h-11 w-36 rounded-xl bg-white/70" />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="surface-card h-52 p-7">
          <div className="flex justify-between">
            <div className="h-6 w-28 rounded-lg bg-slate-200/70" />
            <div className="h-6 w-24 rounded-full bg-slate-200/70" />
          </div>
          <div className="mt-5 h-7 w-48 rounded-lg bg-slate-200/80" />
          <div className="mt-3 h-4 w-full rounded bg-slate-200/60" />
          <div className="mt-2 h-4 w-2/3 rounded bg-slate-200/60" />
        </div>

        <div className="surface-card h-52 p-7">
          <div className="flex justify-between">
            <div className="h-6 w-28 rounded-lg bg-slate-200/70" />
            <div className="h-6 w-24 rounded-full bg-slate-200/70" />
          </div>
          <div className="mt-5 h-7 w-48 rounded-lg bg-slate-200/80" />
          <div className="mt-3 h-4 w-full rounded bg-slate-200/60" />
          <div className="mt-2 h-4 w-2/3 rounded bg-slate-200/60" />
        </div>
      </div>
    </div>
  );
}

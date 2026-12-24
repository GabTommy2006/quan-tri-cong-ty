export default function DashboardLoading() {
  return (
    <div className="space-y-7 animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="h-9 w-56 rounded-xl bg-slate-200/75 dark:bg-slate-800/80" />
        <div className="h-10 w-36 rounded-xl bg-slate-200/75 dark:bg-slate-800/80" />
      </div>

      <div className="surface-card h-16 p-4">
        <div className="flex items-center gap-3">
          <div className="h-8 w-44 rounded-xl bg-slate-200/70 dark:bg-slate-800/80" />
          <div className="h-8 w-28 rounded-xl bg-slate-200/60 dark:bg-slate-800/60" />
          <div className="h-8 w-28 rounded-xl bg-slate-200/60 dark:bg-slate-800/60" />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {[0, 1, 2].map((col) => (
          <div
            key={col}
            className="surface-card space-y-4 p-5"
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-3 dark:border-slate-800">
              <div className="h-5 w-32 rounded-lg bg-slate-200/80 dark:bg-slate-800" />
              <div className="h-5 w-8 rounded-full bg-slate-200/70 dark:bg-slate-800/80" />
            </div>
            <div className="space-y-3 rounded-xl bg-surface-canvas/80 p-4 dark:bg-surface-darkCanvas">
              <div className="h-5 w-40 rounded-lg bg-slate-200/80 dark:bg-slate-800" />
              <div className="h-4 w-full rounded bg-slate-200/60 dark:bg-slate-800/60" />
              <div className="h-4 w-2/3 rounded bg-slate-200/60 dark:bg-slate-800/60" />
            </div>
            <div className="space-y-3 rounded-xl bg-surface-canvas/80 p-4 dark:bg-surface-darkCanvas">
              <div className="h-5 w-36 rounded-lg bg-slate-200/80 dark:bg-slate-800" />
              <div className="h-4 w-5/6 rounded bg-slate-200/60 dark:bg-slate-800/60" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

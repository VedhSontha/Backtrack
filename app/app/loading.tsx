export default function Loading() {
  return (
    <div className="px-5 md:px-10 py-9 grid gap-7" role="status">
      <p className="sr-only">Loading your study space…</p>
      <div aria-hidden className="grid gap-4">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton h-11 w-2/3 max-w-md" />
        <div className="skeleton h-4 w-5/6 max-w-lg" />
      </div>
      <div aria-hidden className="card p-6 grid gap-5">
        <div className="skeleton h-6 w-1/2" />
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-4/5" />
        <div className="skeleton h-12 w-44 max-w-full" />
      </div>
    </div>
  );
}

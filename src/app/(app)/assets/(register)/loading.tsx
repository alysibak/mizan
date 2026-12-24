/**
 * While What I own is read: the register's shape, still and quiet, so
 * nothing jumps when the figures arrive. (Its own pages for adding and
 * changing a line keep the page you came from until they are ready.)
 */
export default function Loading() {
  const group = (rows: number) => (
    <div className="mt-8">
      <div className="flex items-baseline justify-between px-4 sm:px-5">
        <div className="h-4 w-28 rounded bg-mist" />
        <div className="h-5 w-24 rounded bg-mist" />
      </div>
      <div className="card mt-2 overflow-hidden">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex min-h-[64px] items-center gap-4 border-b border-mist px-4 last:border-b-0 sm:px-5">
            <div className="h-6 w-6 rounded bg-mist" />
            <div className="flex-1">
              <div className="h-4 w-36 max-w-full rounded bg-mist" />
              <div className="mt-2 h-3 w-24 rounded bg-mist" />
            </div>
            <div className="h-5 w-20 rounded bg-mist" />
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div aria-busy="true">
      <div aria-hidden>
        <div className="h-4 w-28 rounded bg-mist" />
        <div className="mt-3 h-12 w-56 max-w-full rounded-md bg-mist" />
        <div className="mt-4 h-4 w-44 rounded bg-mist" />
        <div className="mt-6 h-12 w-full rounded-control border border-mist sm:w-56" />
        <div className="mt-2">
          {group(2)}
          {group(1)}
        </div>
      </div>
    </div>
  );
}

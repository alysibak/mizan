/**
 * While Give is read: its shape, still and quiet, so nothing jumps when the
 * figures arrive. (Noting a gift and a gift's own page keep the page you came
 * from until they are ready.)
 */
export default function Loading() {
  const month = (rows: number) => (
    <div className="mt-8">
      <div className="px-4 sm:px-5">
        <div className="h-4 w-28 rounded bg-mist" />
      </div>
      <div className="card mt-2 overflow-hidden">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex min-h-[64px] items-center gap-4 border-b border-mist px-4 last:border-b-0 sm:px-5">
            <div className="h-6 w-6 rounded bg-mist" />
            <div className="flex-1">
              <div className="h-4 w-32 max-w-full rounded bg-mist" />
              <div className="mt-2 h-3 w-20 rounded bg-mist" />
            </div>
            <div className="h-5 w-16 rounded bg-mist" />
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div aria-busy="true">
      <div aria-hidden>
        <div className="h-4 w-32 rounded bg-mist" />
        <div className="mt-3 h-12 w-52 max-w-full rounded-md bg-mist" />
        <div className="bar mt-5" />
        <div className="mt-3 h-4 w-48 rounded bg-mist" />
        <div className="mt-12 h-6 w-40 rounded bg-mist" />
        {month(2)}
        {month(1)}
      </div>
    </div>
  );
}

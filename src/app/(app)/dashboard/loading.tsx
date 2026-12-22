/**
 * While Home is worked out: the shape of the page, still and quiet, so
 * nothing jumps when the figures arrive.
 */
export default function Loading() {
  return (
    <div data-wide aria-busy="true" className="space-y-12">
      <div className="space-y-10 lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-start lg:gap-10 lg:space-y-0">
        <div className="space-y-8" aria-hidden>
          <div className="hero">
            <div className="h-4 w-40 rounded bg-white/10" />
            <div className="mt-4 h-12 w-48 rounded-md bg-white/10" />
            <div className="bar mt-7" />
            <div className="mt-9 h-px bg-white/15" />
            <div className="mt-6 h-4 w-28 rounded bg-white/10" />
            <div className="mt-2.5 h-3 w-56 max-w-full rounded bg-white/10" />
            <div className="mt-6 h-0.5 rounded-full bg-white/15" />
          </div>
          <div>
            <div className="h-4 w-64 max-w-full rounded bg-mist" />
            <div className="bar mt-4" />
          </div>
        </div>
        <div aria-hidden>
          <div className="h-6 w-36 rounded bg-mist" />
          <div className="card mt-4 h-72" />
        </div>
      </div>
    </div>
  );
}

// Grey shapes in the size of what is loading, so the page does not jump when it arrives.
const Loading = ({ children, className }) => (
  <div role="status" className={className}>
    <span className="sr-only">Loading</span>
    {children}
  </div>
);

export const TripSkeleton = ({ count = 3 }) => (
  <Loading className="space-y-4">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="card grid grid-cols-1 gap-5 p-5 md:grid-cols-[1fr_auto] md:gap-8">
        <div className="space-y-4">
          <div className="skeleton h-5 w-40" />
          <div className="flex items-center gap-4">
            <div className="skeleton h-10 w-20" />
            <div className="skeleton h-1.5 flex-1" />
            <div className="skeleton h-10 w-20" />
          </div>
          <div className="flex gap-2">
            <div className="skeleton h-6 w-16 rounded-full" />
            <div className="skeleton h-6 w-20 rounded-full" />
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
          <div className="skeleton h-8 w-24" />
          <div className="skeleton h-11 w-32" />
        </div>
      </div>
    ))}
  </Loading>
);

export const SeatSkeleton = () => (
  <Loading className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_22rem]">
    <div className="card p-6">
      <div className="mx-auto w-fit space-y-2 rounded-3xl border-2 border-line p-4">
        {Array.from({ length: 8 }, (_, row) => (
          <div key={row} className="flex gap-2">
            {[0, 1, 2, 3, 4].map((seat) => <div key={seat} className={seat === 2 ? 'w-6' : 'skeleton h-11 w-11'} />)}
          </div>
        ))}
      </div>
    </div>
    <div className="card h-fit space-y-4 p-6">
      <div className="skeleton h-6 w-32" />
      <div className="skeleton h-11" />
      <div className="skeleton h-11" />
      <div className="skeleton h-11" />
    </div>
  </Loading>
);

export const CardSkeleton = ({ count = 3, className = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3' }) => (
  <Loading className={className}>
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="card space-y-3 p-5">
        <div className="skeleton h-5 w-2/3" />
        <div className="skeleton h-4 w-1/2" />
        <div className="skeleton h-4 w-1/3" />
      </div>
    ))}
  </Loading>
);

export const PageSkeleton = () => (
  <Loading className="page space-y-6">
    <div className="skeleton h-9 w-64 max-w-full" />
    <div className="card space-y-4 p-6">
      <div className="skeleton h-5 w-1/2" />
      <div className="skeleton h-5 w-3/4" />
      <div className="skeleton h-40" />
    </div>
  </Loading>
);

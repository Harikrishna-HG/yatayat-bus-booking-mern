// Grey shapes in the size of what is loading, so the page does not jump when it arrives.
const Loading = ({ children, className }) => (
  <div role="status" className={className}>
    <span className="sr-only">Loading</span>
    {children}
  </div>
);

export const TableSkeleton = ({ rows = 6 }) => (
  <Loading className="card divide-y divide-line">
    {Array.from({ length: rows }, (_, index) => (
      <div key={index} className="flex items-center gap-6 px-4 py-4">
        <div className="skeleton h-4 w-1/4" />
        <div className="skeleton h-4 w-1/3" />
        <div className="skeleton hidden h-4 w-1/6 md:block" />
        <div className="skeleton ml-auto h-6 w-20 rounded-full" />
      </div>
    ))}
  </Loading>
);

export const StatSkeleton = ({ count = 8 }) => (
  <Loading className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="card space-y-3 p-4 sm:p-5">
        <div className="skeleton h-4 w-2/3" />
        <div className="skeleton h-8 w-1/2" />
      </div>
    ))}
  </Loading>
);

export const PanelSkeleton = () => (
  <Loading className="card space-y-4 p-5 sm:p-6">
    <div className="skeleton h-5 w-1/3" />
    <div className="skeleton h-4 w-2/3" />
    <div className="skeleton h-40" />
  </Loading>
);

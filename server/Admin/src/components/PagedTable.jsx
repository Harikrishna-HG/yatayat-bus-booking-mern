import DataTable from './DataTable';
import LoadState from './LoadState';
import Pager from './Pager';
import { TableSkeleton } from './Skeletons';

// `list` comes from usePagedList. The old page stays on screen, dimmed, while the next one loads.
const PagedTable = ({ list, label, columns, emptyText }) => {
  const { items, isReady, loading, error, page, pageCount, setPage, reload } = list;
  if (error || !isReady) return <LoadState loading={loading} error={error} onRetry={reload} skeleton={<TableSkeleton />} />;
  if (items.length === 0) return <p className="card p-8 text-center text-muted">{loading ? 'Loading' : emptyText}</p>;
  return (
    <div aria-busy={loading} className={`transition-opacity duration-200 ${loading ? 'opacity-60' : ''}`}>
      <DataTable label={label} columns={columns} rows={items} />
      <Pager page={page} pageCount={pageCount} setPage={setPage} disabled={loading} />
    </div>
  );
};

export default PagedTable;

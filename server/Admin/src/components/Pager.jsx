const Pager = ({ page, pageCount, setPage, disabled }) => {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className="no-print mt-5 flex items-center justify-center gap-4 text-sm">
      <button type="button" onClick={() => setPage(page - 1)} disabled={disabled || page <= 1} className="btn-plain">Previous</button>
      <span>Page {page} of {pageCount}</span>
      <button type="button" onClick={() => setPage(page + 1)} disabled={disabled || page >= pageCount} className="btn-plain">Next</button>
    </nav>
  );
};

export default Pager;

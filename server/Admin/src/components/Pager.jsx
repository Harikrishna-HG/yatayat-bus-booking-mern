import React from 'react';

const buttonClass = 'px-3 py-1 border rounded bg-white disabled:opacity-50';

const Pager = ({ page, pageCount, setPage, disabled }) => {
  if (pageCount <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-4 mt-4 text-sm text-gray-700">
      <button onClick={() => setPage(page - 1)} disabled={disabled || page <= 1} className={buttonClass}>
        Previous
      </button>
      <span>Page {page} of {pageCount}</span>
      <button onClick={() => setPage(page + 1)} disabled={disabled || page >= pageCount} className={buttonClass}>
        Next
      </button>
    </div>
  );
};

export default Pager;

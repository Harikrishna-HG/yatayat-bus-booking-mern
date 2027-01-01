import React from 'react';

const ListStatus = ({ loading, error, isEmpty, emptyText }) => (
  <>
    {error && <p role="alert" className="mb-2 text-sm text-red-600">{error}</p>}
    {loading && <p role="status" className="mb-2 text-sm text-gray-500">Loading...</p>}
    {!loading && !error && isEmpty && <p className="text-gray-500">{emptyText}</p>}
  </>
);

export default ListStatus;

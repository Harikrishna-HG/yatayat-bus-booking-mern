import React from 'react';

// columns: [{ title, render(row) }]
const DataTable = ({ columns, rows }) => (
  <div className="overflow-x-auto">
    <table className="min-w-full bg-white shadow-md rounded-lg">
      <thead>
        <tr>
          {columns.map(({ title }) => (
            <th key={title} className="py-2 px-4 bg-gray-200 text-left text-xs md:text-sm text-gray-600">{title}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row._id} className="border-b hover:bg-gray-100">
            {columns.map(({ title, render }) => (
              <td key={title} className="py-2 px-4 text-xs md:text-sm text-gray-700">{render(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default DataTable;

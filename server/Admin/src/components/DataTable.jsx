// columns: [{ title, render(row), align }]. On a phone each row turns into a card (see index.css),
// so the roles are written out: changing how a table is drawn can hide them from screen readers.
const DataTable = ({ label, columns, rows, rowKey = '_id' }) => (
  <div className="card overflow-x-auto">
    <table role="table" aria-label={label} className="data-table">
      <thead role="rowgroup">
        <tr role="row">
          {columns.map(({ title, align }) => (
            <th key={title} role="columnheader" scope="col" className={align === 'right' ? 'text-right' : ''}>{title}</th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row) => (
          <tr key={row[rowKey]} role="row">
            {columns.map(({ title, render, align }) => (
              <td key={title} role="cell" data-label={title} className={align === 'right' ? 'text-right tabular-nums' : ''}>
                <div className="min-w-0 break-words">{render(row)}</div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default DataTable;

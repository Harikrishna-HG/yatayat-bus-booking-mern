import { useId, useState } from 'react';

// A chart with its title, and the same numbers as a table for who prefers or needs that.
// table: { columns: [name], rows: [[value]] }
const ChartCard = ({ title, intro, table, emptyText, children }) => {
  const [isTable, setIsTable] = useState(false);
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="card flex min-w-0 flex-col p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id={titleId} className="text-lg">{title}</h2>
          {intro && <p className="text-sm text-muted">{intro}</p>}
        </div>
        {!emptyText && (
          <button type="button" aria-pressed={isTable} onClick={() => setIsTable(!isTable)} className="text-action whitespace-nowrap text-sm">
            {isTable ? 'Show chart' : 'Show table'}
          </button>
        )}
      </div>
      {emptyText ? (
        <p className="flex flex-1 items-center justify-center py-10 text-center text-muted">{emptyText}</p>
      ) : isTable ? (
        <div className="max-h-72 overflow-auto" tabIndex={0} role="region" aria-label={`${title}, table`}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr>{table.columns.map((name, index) => <th key={name} scope="col" className={`sticky top-0 bg-surface py-2 font-semibold text-muted ${index ? 'text-right' : ''}`}>{name}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row[0]} className="border-t border-line">
                  {row.map((value, index) => <td key={index} className={`py-2 ${index ? 'text-right tabular-nums' : ''}`}>{value}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : children}
    </section>
  );
};

export default ChartCard;

// Ranked bars with the name above and the value at the end. rows: [{ label, value, text }]
const BarList = ({ rows }) => {
  const highest = Math.max(...rows.map(({ value }) => value), 1);
  return (
    <ul className="space-y-3.5">
      {rows.map(({ label, value, text }) => (
        <li key={label}>
          <div className="mb-1 flex justify-between gap-4 text-sm">
            <span className="min-w-0 truncate">{label}</span>
            <span className="whitespace-nowrap font-semibold tabular-nums">{text}</span>
          </div>
          <div aria-hidden="true" className="h-2.5 rounded-r bg-brand-soft">
            <div className="h-full rounded-r bg-chart-1" style={{ width: `${(value / highest) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
};

export default BarList;

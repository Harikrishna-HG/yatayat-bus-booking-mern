// Name and value pairs. items: [[name, value]]. Empty values are left out.
const Facts = ({ items, className = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3' }) => (
  <dl className={className}>
    {items.filter(([, value]) => value !== undefined && value !== null && value !== '').map(([name, value]) => (
      <div key={name}>
        <dt className="text-sm text-muted">{name}</dt>
        <dd className="break-words font-medium">{value}</dd>
      </div>
    ))}
  </dl>
);

export default Facts;

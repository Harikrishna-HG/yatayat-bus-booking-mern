// A small panel next to the pointer. It flips to the other side near the right edge.
const Tooltip = ({ x, width, title, lines }) => (
  <div
    aria-hidden="true"
    className="glass pointer-events-none absolute top-2 z-10 whitespace-nowrap rounded-xl px-3 py-2 text-sm"
    style={x > width / 2 ? { right: width - x + 12 } : { left: x + 12 }}
  >
    <p className="font-semibold">{title}</p>
    {lines.map(({ name, value, swatch }) => (
      <p key={name} className="flex items-center gap-2 text-muted">
        {swatch && <span className={`h-2.5 w-2.5 rounded-sm ${swatch}`} />}
        {name} <strong className="ml-auto pl-3 tabular-nums text-ink">{value}</strong>
      </p>
    ))}
  </div>
);

export default Tooltip;

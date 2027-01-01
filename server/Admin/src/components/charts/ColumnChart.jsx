import { useState } from 'react';
import Tooltip from './Tooltip';
import { ticksFor, useWidth } from './useWidth';

const HEIGHT = 240;
const SPACE = { top: 12, right: 8, bottom: 28, left: 52 };
const MAX_BAR = 24;
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

// Rounded at the top, flat where it stands on the axis.
const column = (x, top, width, bottom) => {
  const r = Math.min(4, bottom - top, width / 2);
  return `M${x},${bottom}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${bottom}Z`;
};

// rows: [{ label, title, value }]
const ColumnChart = ({ rows, name, format, summary }) => {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const ticks = ticksFor(Math.max(...rows.map(({ value }) => value)));
  const slot = Math.max(0, width - SPACE.left - SPACE.right) / rows.length;
  const bar = Math.min(MAX_BAR, slot - 2);
  const bottom = HEIGHT - SPACE.bottom;
  const y = (value) => bottom - (value / ticks.at(-1)) * (bottom - SPACE.top);
  const middle = (index) => SPACE.left + slot * (index + 0.5);

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" aria-label={summary} className="block" onPointerLeave={() => setActive(null)}>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={SPACE.left} x2={width - SPACE.right} y1={y(tick)} y2={y(tick)} className="stroke-line" />
              <text x={SPACE.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted text-xs tabular-nums">{compact.format(tick)}</text>
            </g>
          ))}
          {rows.map(({ label, value }, index) => (
            <g key={label} onPointerEnter={() => setActive(index)} onPointerDown={() => setActive(index)}>
              <rect x={SPACE.left + slot * index} y={SPACE.top} width={slot} height={bottom - SPACE.top} fill="transparent" />
              {value > 0 && <path d={column(middle(index) - bar / 2, y(value), bar, bottom)} className={`fill-chart-1 transition-opacity ${active === null || active === index ? '' : 'opacity-50'}`} />}
              {(slot > 34 || index % 2 === 0) && <text x={middle(index)} y={HEIGHT - 8} textAnchor="middle" className="fill-muted text-xs">{label}</text>}
            </g>
          ))}
        </svg>
      )}
      {active !== null && <Tooltip x={middle(active)} width={width} title={rows[active].title} lines={[{ name, value: format(rows[active].value) }]} />}
    </div>
  );
};

export default ColumnChart;

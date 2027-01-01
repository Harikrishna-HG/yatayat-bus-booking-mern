import { useState } from 'react';
import Tooltip from './Tooltip';
import { ticksFor, useWidth } from './useWidth';

const HEIGHT = 240;
const SPACE = { top: 12, right: 12, bottom: 28, left: 36 };
const LOOKS = [
  { line: 'stroke-chart-1', dot: 'fill-chart-1', swatch: 'bg-chart-1' },
  { line: 'stroke-chart-2', dot: 'fill-chart-2', swatch: 'bg-chart-2' },
];

// rows: [{ label, values: [number] }]. series: [name], in the same order as the values.
const LineChart = ({ rows, series, summary }) => {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const ticks = ticksFor(Math.max(...rows.flatMap(({ values }) => values)));
  const innerWidth = Math.max(0, width - SPACE.left - SPACE.right);
  const innerHeight = HEIGHT - SPACE.top - SPACE.bottom;
  const x = (index) => SPACE.left + (rows.length > 1 ? (index / (rows.length - 1)) * innerWidth : innerWidth / 2);
  const y = (value) => SPACE.top + innerHeight - (value / ticks.at(-1)) * innerHeight;
  const labelEvery = Math.ceil(rows.length / Math.max(2, Math.floor(innerWidth / 90)));

  const handlePointer = (event) => {
    const position = event.clientX - event.currentTarget.getBoundingClientRect().left - SPACE.left;
    setActive(Math.min(rows.length - 1, Math.max(0, Math.round((position / innerWidth) * (rows.length - 1)))));
  };
  const handleKey = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((index) => Math.min(rows.length - 1, Math.max(0, (index ?? rows.length - 1) + step)));
  };

  return (
    <div>
      <ul className="mb-2 flex flex-wrap gap-4 text-sm text-muted">
        {series.map((name, index) => (
          <li key={name} className="flex items-center gap-2"><span aria-hidden="true" className={`h-0.5 w-4 ${LOOKS[index].swatch}`} />{name}</li>
        ))}
      </ul>
      <div ref={ref} className="relative">
        {width > 0 && (
          <svg
            width={width} height={HEIGHT} role="img" aria-label={summary} tabIndex={0} className="block touch-pan-y"
            onPointerMove={handlePointer} onPointerDown={handlePointer} onPointerLeave={() => setActive(null)}
            onKeyDown={handleKey} onBlur={() => setActive(null)}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={SPACE.left} x2={width - SPACE.right} y1={y(tick)} y2={y(tick)} className="stroke-line" />
                <text x={SPACE.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted text-xs tabular-nums">{tick}</text>
              </g>
            ))}
            {rows.map(({ label }, index) => (rows.length - 1 - index) % labelEvery === 0 && x(index) > SPACE.left + 12 && (
              <text key={label} x={x(index)} y={HEIGHT - 8} textAnchor={index === rows.length - 1 ? 'end' : 'middle'} className="fill-muted text-xs">{label}</text>
            ))}
            {active !== null && <line x1={x(active)} x2={x(active)} y1={SPACE.top} y2={HEIGHT - SPACE.bottom} className="stroke-control" />}
            {series.map((name, line) => (
              <g key={name}>
                <polyline
                  points={rows.map(({ values }, index) => `${x(index)},${y(values[line])}`).join(' ')}
                  fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className={LOOKS[line].line}
                />
                {active !== null && <circle cx={x(active)} cy={y(rows[active].values[line])} r="5" strokeWidth="2" className={`stroke-surface ${LOOKS[line].dot}`} />}
              </g>
            ))}
          </svg>
        )}
        {active !== null && (
          <Tooltip
            x={x(active)} width={width} title={rows[active].title ?? rows[active].label}
            lines={series.map((name, index) => ({ name, value: rows[active].values[index], swatch: LOOKS[index].swatch }))}
          />
        )}
      </div>
    </div>
  );
};

export default LineChart;

import { useLayoutEffect, useRef, useState } from 'react';

// The width of an element, kept up to date, so a chart is drawn in real pixels.
export const useWidth = () => {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
};

// Round numbers for the axis, from zero to just above the highest value.
export const ticksFor = (highest, count = 4) => {
  const rough = Math.max(highest, 1) / count;
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].find((factor) => factor * size >= rough) * size);
  const steps = Math.max(1, Math.ceil(highest / step));
  return Array.from({ length: steps + 1 }, (_, index) => index * step);
};

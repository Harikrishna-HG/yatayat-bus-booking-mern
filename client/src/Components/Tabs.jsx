import { useId, useLayoutEffect, useRef, useState } from 'react';

// Tabs with a marker that slides to the chosen one. The content glides in from the same side.
// tabs: [{ id, label }]. Arrow keys move between tabs.
const Tabs = ({ label, tabs, active, onChange, children }) => {
  const baseId = useId();
  const listRef = useRef(null);
  const [marker, setMarker] = useState(null);
  const index = tabs.findIndex(({ id }) => id === active);
  const previousIndex = useRef(index);
  const direction = index >= previousIndex.current ? 1 : -1;

  useLayoutEffect(() => {
    previousIndex.current = index;
    const measure = () => {
      const tab = listRef.current?.querySelector('[aria-selected="true"]');
      if (tab) setMarker({ left: tab.offsetLeft, width: tab.offsetWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(listRef.current);
    return () => observer.disconnect();
  }, [index, tabs.length]);

  const handleKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    onChange(next.id);
    document.getElementById(`${baseId}-${next.id}`)?.focus();
  };

  return (
    <div>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        onKeyDown={handleKeyDown}
        className="glass relative mb-6 flex max-w-full gap-1 overflow-x-auto p-1 sm:inline-flex"
      >
        {marker && (
          <span
            aria-hidden="true"
            className="absolute inset-y-1 left-0 rounded-xl bg-brand transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: marker.width, transform: `translateX(${marker.left}px)` }}
          />
        )}
        {tabs.map(({ id, label: text }) => (
          <button
            key={id}
            id={`${baseId}-${id}`}
            type="button"
            role="tab"
            aria-selected={id === active}
            aria-controls={`${baseId}-panel`}
            tabIndex={id === active ? 0 : -1}
            onClick={() => onChange(id)}
            className={`relative min-h-[40px] flex-1 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-colors duration-300 ${
              id === active ? 'text-white' : 'text-muted hover:text-ink'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
      <div
        key={active}
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-${active}`}
        className="glide-in"
        style={{ '--from': direction }}
      >
        {children}
      </div>
    </div>
  );
};

export default Tabs;

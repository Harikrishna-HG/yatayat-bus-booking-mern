import { useEffect, useId, useRef } from 'react';
import Icon from './Icon';
import SearchForm from './SearchForm';

// A search that is one line until it is needed, then opens into the full form.
// `summary` is what the closed line says.
const ExpandableSearch = ({ summary, initial, isOpen, setIsOpen }) => {
  const panelId = useId();
  const buttonRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (isOpen) panelRef.current?.querySelector('input[name="from"]')?.focus();
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <search className="glass block" onKeyDown={(event) => event.key === 'Escape' && isOpen && close()}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl px-4 text-left sm:px-5"
      >
        <Icon name="magnifying-glass" className="text-accent-ink" />
        <span className="min-w-0 flex-1 truncate font-semibold">{summary}</span>
        <span className="hidden text-sm text-muted sm:inline">{isOpen ? 'Close' : 'Change'}</span>
        <Icon name="chevron-down" className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      <div id={panelId} className="expander" data-open={isOpen}>
        <div ref={panelRef}>
          <div className="border-t border-line p-4 sm:p-5">
            <SearchForm key={JSON.stringify(initial)} initial={initial} onSearch={() => setIsOpen(false)} />
          </div>
        </div>
      </div>
    </search>
  );
};

export default ExpandableSearch;

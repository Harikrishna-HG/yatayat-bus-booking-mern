import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const WAIT_MS = 300;

// A round button that widens into a search field. It stays open while there is something in it.
const SearchBox = ({ label, value, onSearch }) => {
  const [isOpen, setIsOpen] = useState(Boolean(value));
  const [text, setText] = useState(value);
  const inputRef = useRef(null);

  // Somebody can also search from the top of the page.
  useEffect(() => {
    setText(value);
    if (value) setIsOpen(true);
  }, [value]);

  // Wait until the typing stops.
  useEffect(() => {
    if (text.trim() === value) return undefined;
    const timer = setTimeout(() => onSearch(text.trim()), WAIT_MS);
    return () => clearTimeout(timer);
  }, [text, value, onSearch]);

  const toggle = () => {
    if (isOpen) {
      setText('');
      onSearch('');
      setIsOpen(false);
    } else {
      setIsOpen(true);
      inputRef.current.focus();
    }
  };

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(text.trim());
      }}
      className={`flex h-11 max-w-full items-center overflow-hidden rounded-xl border bg-surface transition-[width,border-color] duration-300 ease-out focus-within:border-link ${
        isOpen ? 'w-72 border-control' : 'w-11 border-line'
      }`}
    >
      <button
        type="button" onClick={toggle} aria-expanded={isOpen} aria-label={isOpen ? 'Close search' : label}
        className="btn h-11 w-11 flex-none rounded-none px-0 -outline-offset-2"
      >
        <Icon name={isOpen ? 'xmark' : 'magnifying-glass'} />
      </button>
      <input
        ref={inputRef} type="search" aria-label={label} placeholder={label} value={text} maxLength={100}
        tabIndex={isOpen ? 0 : -1} aria-hidden={!isOpen}
        onChange={(event) => setText(event.target.value)}
        onFocus={() => setIsOpen(true)}
        onKeyDown={(event) => event.key === 'Escape' && toggle()}
        className="h-full min-w-0 flex-1 bg-transparent pr-3 text-ink placeholder:text-muted focus-visible:outline-none"
      />
    </form>
  );
};

export default SearchBox;

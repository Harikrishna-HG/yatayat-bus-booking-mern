import { useEffect, useId, useRef } from 'react';

// The browser's own dialog: it keeps the focus inside, closes with Escape and gives the focus back.
const SIZES = { md: 'w-[min(28rem,calc(100vw-2rem))]', lg: 'w-[min(44rem,calc(100vw-2rem))]' };

const Dialog = ({ title, onClose, size = 'md', children }) => {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`glass max-h-[calc(100dvh-2rem)] overflow-y-auto whitespace-normal p-5 text-left text-base text-ink backdrop:bg-black/60 sm:p-6 ${SIZES[size]}`}
    >
      <h2 id={titleId} className="mb-3 text-xl">{title}</h2>
      {children}
    </dialog>
  );
};

export default Dialog;

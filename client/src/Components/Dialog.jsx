import { useEffect, useId, useRef } from 'react';

// The browser's own dialog: it keeps the focus inside, closes with Escape and gives the focus back.
const Dialog = ({ title, onClose, children }) => {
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
      className="glass w-[min(28rem,calc(100vw-2rem))] p-6 text-ink backdrop:bg-black/60"
    >
      <h2 id={titleId} className="mb-3 text-xl">{title}</h2>
      {children}
    </dialog>
  );
};

export default Dialog;

import { useState } from 'react';
import Dialog from './Dialog';

// A button that asks before it acts. onConfirm may return a promise.
const ConfirmButton = ({ label, question, explanation, confirmLabel, description, onConfirm, disabled, className = 'text-action text-danger' }) => {
  const [isAsking, setIsAsking] = useState(false);

  const handleConfirm = async () => {
    await onConfirm();
    setIsAsking(false);
  };

  return (
    <>
      <button type="button" onClick={() => setIsAsking(true)} aria-label={description} className={className}>{label}</button>
      {isAsking && (
        <Dialog title={question} onClose={() => setIsAsking(false)}>
          {explanation && <p className="text-left font-normal text-muted">{explanation}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setIsAsking(false)} className="btn-plain">Go back</button>
            <button type="button" onClick={handleConfirm} disabled={disabled} className="btn-danger">{confirmLabel}</button>
          </div>
        </Dialog>
      )}
    </>
  );
};

export default ConfirmButton;

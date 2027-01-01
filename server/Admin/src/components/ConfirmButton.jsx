import React, { useState } from 'react';

// A text button that asks for confirmation before it acts.
const ConfirmButton = ({ label, question, confirmLabel, description, onConfirm, disabled }) => {
  const [isAsking, setIsAsking] = useState(false);

  if (!isAsking) {
    return (
      <button
        onClick={() => setIsAsking(true)}
        aria-label={description}
        className="text-red-600 hover:underline"
      >
        {label}
      </button>
    );
  }

  const handleConfirm = async () => {
    await onConfirm();
    setIsAsking(false);
  };

  return (
    <span className="whitespace-nowrap space-x-3">
      <span>{question}</span>
      <button onClick={handleConfirm} disabled={disabled} className="text-red-600 font-semibold hover:underline disabled:opacity-50">
        {confirmLabel}
      </button>
      <button onClick={() => setIsAsking(false)} disabled={disabled} className="hover:underline disabled:opacity-50">
        Go back
      </button>
    </span>
  );
};

export default ConfirmButton;

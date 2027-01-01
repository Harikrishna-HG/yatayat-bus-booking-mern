import { useId } from 'react';

// A labelled input. Extra props go to the input itself.
const Field = ({ label, hint, as: Input = 'input', className = '', children, ...props }) => {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <Input id={id} aria-describedby={hintId} className="field" {...props}>{children}</Input>
      {hint && <p id={hintId} className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
};

export default Field;

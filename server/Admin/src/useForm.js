import { useState } from 'react';

// Keeps the values of a form, and the state of sending it.
export const useForm = (initial, send) => {
  const [values, setValues] = useState(initial);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const handleInput = ({ target }) =>
    setValues((previous) => ({ ...previous, [target.name]: target.type === 'checkbox' ? target.checked : target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsBusy(true);
    try {
      await send(values);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsBusy(false);
    }
  };

  const field = (name) => ({ name, value: values[name], onChange: handleInput });
  return { values, setValues, field, handleSubmit, isBusy, error, setError };
};

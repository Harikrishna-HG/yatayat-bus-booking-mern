import { useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { nepalDate } from '../format';
import { useApi } from '../useApi';
import Field from './Field';
import Icon from './Icon';

const MAX_PASSENGERS = 6;

// The bus search. Everything it asks ends up in the address, so a search can be shared or saved.
const SearchForm = ({ initial = {}, onSearch }) => {
  const navigate = useNavigate();
  const listId = useId();
  const { data: routes } = useApi('/api/routes', { cached: true });
  const [form, setForm] = useState({
    from: initial.from ?? '', to: initial.to ?? '', date: initial.date ?? '',
    returnDate: initial.returnDate ?? '', passengers: initial.passengers ?? '1',
  });
  const [isRoundTrip, setIsRoundTrip] = useState(Boolean(initial.returnDate));

  const places = useMemo(
    () => [...new Set((routes ?? []).flatMap(({ from, to }) => [from, to]))].sort((a, b) => a.localeCompare(b)),
    [routes],
  );

  const handleInput = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const swap = () => setForm({ ...form, from: form.to, to: form.from });

  const handleSubmit = (event) => {
    event.preventDefault();
    const { returnDate, ...search } = form;
    navigate(`/booknow?${new URLSearchParams(isRoundTrip ? { ...search, returnDate } : search)}`);
    onSearch?.();
  };

  const today = nepalDate();
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <fieldset className="flex gap-5 text-sm font-semibold">
        <legend className="sr-only">Kind of trip</legend>
        {[[false, 'One way'], [true, 'Round trip']].map(([value, label]) => (
          <label key={label} className="flex min-h-[24px] cursor-pointer items-center gap-2">
            <input
              type="radio" name={`${listId}-trip`} checked={isRoundTrip === value} onChange={() => setIsRoundTrip(value)}
              className="h-4 w-4 accent-accent"
            />
            {label}
          </label>
        ))}
      </fieldset>

      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${isRoundTrip ? 'lg:grid-cols-[1fr_auto_1fr_1fr_1fr_auto]' : 'lg:grid-cols-[1.2fr_auto_1.2fr_1fr_auto_auto]'} lg:items-end`}>
        <Field label="From" name="from" list={listId} value={form.from} onChange={handleInput} required maxLength={100} placeholder="Kathmandu" autoComplete="off" />
        <button
          type="button" onClick={swap} aria-label="Swap from and to"
          className="btn-plain hidden h-11 w-11 self-end px-0 lg:inline-flex"
        >
          <Icon name="arrow-right-arrow-left" />
        </button>
        <Field label="To" name="to" list={listId} value={form.to} onChange={handleInput} required maxLength={100} placeholder="Pokhara" autoComplete="off" />
        <Field label="Day of travel" name="date" type="date" min={today} value={form.date} onChange={handleInput} required />
        {isRoundTrip && (
          <Field label="Return" name="returnDate" type="date" min={form.date || today} value={form.returnDate} onChange={handleInput} required />
        )}
        <Field label="Passengers" name="passengers" as="select" value={form.passengers} onChange={handleInput} className={isRoundTrip ? 'lg:col-start-1' : ''}>
          {Array.from({ length: MAX_PASSENGERS }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
        </Field>
        <button type="submit" className={`btn-primary ${isRoundTrip ? 'lg:col-span-2 lg:col-start-3' : ''}`}>
          <Icon name="magnifying-glass" />
          Search buses
        </button>
      </div>
      <datalist id={listId}>{places.map((place) => <option key={place} value={place} />)}</datalist>
    </form>
  );
};

export default SearchForm;

import { useEffect, useState } from 'react';
import { api } from '../api';
import { fromLines, nepalDate, plural, toLines } from '../format';
import { notify } from '../notify';
import { useForm } from '../useForm';
import Dialog from './Dialog';
import Field from './Field';
import Notice from './Notice';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const fetchAllBuses = async (signal) => {
  const buses = [];
  for (let page = 1; ; page += 1) {
    const { data } = await api(`/api/admin/buses?page=${page}&limit=100`, { signal });
    buses.push(...data);
    if (data.length < 100) return buses.filter((bus) => bus.status !== 'maintenance' && bus.status !== 'retired');
  }
};

// Travel time is typed as hours and minutes, and stored in minutes.
const splitMinutes = (minutes) => ({ hours: minutes ? String(Math.floor(minutes / 60)) : '', minutes: minutes ? String(minutes % 60) : '' });
const joinMinutes = ({ hours, minutes }) => Number(hours || 0) * 60 + Number(minutes || 0) || undefined;

// Adds one trip or a series, or changes the one passed as `trip`.
const TripForm = ({ trip, onSaved, onClose }) => {
  const [options, setOptions] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);

  const form = useForm(
    {
      busId: '', routeId: '', date: trip?.date ?? '', time: trip?.time ?? '', price: trip ? String(trip.price) : '', repeats: false, until: '',
      boardingPoints: toLines(trip?.boardingPoints), ...splitMinutes(trip?.arrivalAt && (new Date(trip.arrivalAt) - new Date(trip.departureAt)) / 60_000),
    },
    async (values) => {
      const body = {
        date: values.date, time: values.time, price: values.price, durationMinutes: joinMinutes(values), boardingPoints: fromLines(values.boardingPoints),
        ...(!trip && { busId: values.busId, routeId: values.routeId, ...(values.repeats && { repeat: { until: values.until, days } }) }),
      };
      const { data } = await api(trip ? `/api/trips/${trip._id}` : '/api/trips', { method: trip ? 'PUT' : 'POST', body });
      if (data.created?.length === 0) throw new Error(`No trip was added. ${data.skipped[0].reason}.`);
      if (data.created) notify(`${plural(data.created.length, 'trip')} added.${data.skipped.length ? ` ${data.skipped.length} skipped: ${data.skipped[0].reason}.` : ''}`);
      else notify(trip ? 'Trip changed' : 'Trip added');
      onSaved();
    },
  );
  const { setValues } = form;

  useEffect(() => {
    if (trip) return undefined;
    const controller = new AbortController();
    Promise.all([fetchAllBuses(controller.signal), api('/api/routes', { signal: controller.signal })])
      .then(([buses, { data: routes }]) => setOptions({ buses, routes: routes.filter((route) => route.status !== 'inactive') }))
      .catch((error) => error.name !== 'AbortError' && setLoadError(error.message));
    return () => controller.abort();
  }, [trip]);

  // Start from the usual price of the bus and the usual details of the route. Both can be changed.
  const chooseBus = ({ target }) => setValues((values) => ({ ...values, busId: target.value, price: String(options.buses.find((bus) => bus._id === target.value)?.price ?? '') }));
  const chooseRoute = ({ target }) => {
    const route = options.routes.find((item) => item._id === target.value);
    setValues((values) => ({ ...values, routeId: target.value, boardingPoints: toLines(route?.boardingPoints), ...splitMinutes(route?.durationMinutes) }));
  };
  const toggleDay = (day) => setDays((list) => (list.includes(day) ? list.filter((item) => item !== day) : [...list, day]));

  const isEmpty = options && (options.buses.length === 0 || options.routes.length === 0);

  return (
    <Dialog title={trip ? 'Change trip' : 'Add a trip'} onClose={onClose} size="lg">
      {loadError && <Notice tone="bad">{loadError}</Notice>}
      {isEmpty ? <p className="text-muted">Add at least one bus and one route first.</p> : (
        <form onSubmit={form.handleSubmit} className="space-y-4">
          {form.error && <Notice tone="bad">{form.error}</Notice>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {!trip && (
              <>
                <Field label="Route" as="select" required disabled={!options} value={form.values.routeId} onChange={chooseRoute}>
                  <option value="">Choose a route</option>
                  {options?.routes.map((route) => <option key={route._id} value={route._id}>{route.from} to {route.to}</option>)}
                </Field>
                <Field label="Bus" as="select" required disabled={!options} value={form.values.busId} onChange={chooseBus}>
                  <option value="">Choose a bus</option>
                  {options?.buses.map((bus) => <option key={bus._id} value={bus._id}>{bus.busnumber} ({bus.seats} seats)</option>)}
                </Field>
              </>
            )}
            <Field label={form.values.repeats ? 'First day' : 'Day'} type="date" required min={nepalDate()} {...form.field('date')} />
            <Field label="Leaves at (Nepal time)" type="time" required {...form.field('time')} />
            <Field label="Price per seat (Rs.)" type="number" required min="0" step="any" {...form.field('price')} />
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Travel time</legend>
              <div className="flex items-center gap-2">
                <input aria-label="Hours" type="number" min="0" max="119" className="field" {...form.field('hours')} /><span>h</span>
                <input aria-label="Minutes" type="number" min="0" max="59" className="field" {...form.field('minutes')} /><span>min</span>
              </div>
            </fieldset>
          </div>
          <Field label="Where people can get on" as="textarea" rows={3} hint="One place per line." {...form.field('boardingPoints')} />
          {!trip && (
            <label className="flex min-h-[44px] items-center gap-3 font-semibold">
              <input type="checkbox" name="repeats" checked={form.values.repeats} onChange={form.field('repeats').onChange} className="h-5 w-5 accent-accent" />Repeat this trip
            </label>
          )}
          <div className="expander" data-open={form.values.repeats}>
            <div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Last day" type="date" min={form.values.date || nepalDate()} required={form.values.repeats} {...form.field('until')} />
                <fieldset>
                  <legend className="mb-1.5 text-sm font-semibold">On these days</legend>
                  <div className="flex flex-wrap gap-1">
                    {DAYS.map((name, day) => (
                      <button key={name} type="button" aria-pressed={days.includes(day)} onClick={() => toggleDay(day)} className={`h-10 rounded-lg border px-2 text-sm font-semibold transition-colors ${days.includes(day) ? 'border-accent bg-accent text-white' : 'border-control bg-surface'}`}>{name}</button>
                    ))}
                  </div>
                </fieldset>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-plain">Go back</button>
            <button type="submit" disabled={form.isBusy || (!trip && !options)} className="btn-primary">{form.isBusy ? 'Saving' : 'Save'}</button>
          </div>
        </form>
      )}
    </Dialog>
  );
};

export default TripForm;

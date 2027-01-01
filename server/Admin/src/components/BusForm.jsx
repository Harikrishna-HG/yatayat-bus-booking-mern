import { useState } from 'react';
import { api } from '../api';
import { fromLines, toLines } from '../format';
import { notify } from '../notify';
import { buildDecks, decksToText, textToDecks } from '../seatLayout';
import { useSession } from '../session';
import { useApi } from '../useApi';
import { useForm } from '../useForm';
import Field from './Field';
import Notice from './Notice';
import PageHead from './PageHead';
import SeatMap, { SeatLegend } from './SeatMap';

const AMENITIES = ['AC', 'WiFi', 'Charging', 'Water', 'Blanket', 'TV', 'Toilet'];
const TEMPLATES = [['2+2', 'Two and two'], ['2+1', 'Two and one'], ['sleeper', 'Sleeper, two decks'], ['custom', 'Drawn by hand']];
const STATUSES = [['active', 'In service'], ['maintenance', 'Being repaired'], ['retired', 'No longer used']];

const startValues = (bus) => ({
  busnumber: bus?.busnumber ?? '', name: bus?.name ?? '', bustype: bus?.bustype ?? 'Coach', category: bus?.category ?? '', price: String(bus?.price ?? ''),
  contact: String(bus?.contact ?? ''), seats: String(bus?.seats ?? ''), operator: bus?.operator?._id ?? '', status: bus?.status ?? 'active',
  template: bus?.layout?.template ?? '2+2', drawing: bus?.layout?.template === 'custom' ? decksToText(bus.layout.decks) : '',
  images: toLines(bus?.images), otherAmenities: toLines(bus?.amenities?.filter((name) => !AMENITIES.includes(name))),
});

// Adds a new bus, or changes the one passed as `bus`.
const BusForm = ({ bus, onSaved, onCancel }) => {
  const { isAdmin } = useSession();
  const { data: settings } = useApi('/api/settings');
  const { data: operators } = useApi(isAdmin ? '/api/admin/operators?limit=100' : null);
  const [amenities, setAmenities] = useState(bus?.amenities?.filter((name) => AMENITIES.includes(name)) ?? []);
  const [disabledSeats, setDisabledSeats] = useState(bus?.disabledSeats ?? []);

  const form = useForm(startValues(bus), async ({ drawing, images, otherAmenities, operator, ...fields }) => {
    const body = {
      ...fields, disabledSeats, images: fromLines(images), amenities: [...amenities, ...fromLines(otherAmenities)],
      ...(isAdmin && { operator: operator || null }), ...(fields.template === 'custom' && { decks: textToDecks(drawing) }),
    };
    await api(bus ? `/api/bus/${bus._id}` : '/api/bus', { method: bus ? 'PUT' : 'POST', body });
    notify(bus ? 'Bus changed' : 'Bus added');
    onSaved();
  });
  const { values, field, setValues } = form;

  const seats = Math.min(200, Math.max(0, Math.floor(Number(values.seats)) || 0));
  const decks = values.template === 'custom' ? textToDecks(values.drawing) : buildDecks(values.template, seats);
  const categories = [...new Set([...(settings?.busCategories ?? []), values.category].filter(Boolean))];

  const chooseTemplate = ({ target }) => setValues((previous) => ({
    ...previous, template: target.value,
    // Drawing starts from the seats that are on screen.
    ...(target.value === 'custom' && !previous.drawing && { drawing: decksToText(buildDecks(previous.template, seats)) }),
  }));
  const toggle = (setList, value) => setList((list) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]));

  return (
    <form onSubmit={form.handleSubmit}>
      <PageHead title={bus ? `Change ${bus.busnumber}` : 'Add a bus'}>
        <button type="button" onClick={onCancel} className="btn-plain">Go back</button>
        <button type="submit" disabled={form.isBusy} className="btn-primary">{form.isBusy ? 'Saving' : 'Save bus'}</button>
      </PageHead>
      {form.error && <div className="mb-4"><Notice tone="bad">{form.error}</Notice></div>}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <section aria-label="Details" className="card grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <Field label="Number plate" required maxLength={100} {...field('busnumber')} />
          <Field label="Name" maxLength={100} hint="What passengers see." {...field('name')} />
          {isAdmin && (
            <Field label="Bus company" as="select" {...field('operator')}>
              <option value="">Own bus</option>
              {operators?.map((operator) => <option key={operator._id} value={operator._id}>{operator.name}</option>)}
            </Field>
          )}
          <Field label="Type" required maxLength={100} {...field('bustype')} />
          <Field label="Category" as="select" required {...field('category')}>
            <option value="">Choose a category</option>
            {categories.map((name) => <option key={name}>{name}</option>)}
          </Field>
          <Field label="Usual price per seat (Rs.)" type="number" required min="0" step="any" {...field('price')} />
          <Field label="Contact number" type="number" required min="100000" {...field('contact')} />
          <Field label="Status" as="select" {...field('status')}>{STATUSES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</Field>
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-semibold">On board</legend>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((name) => (
                <button key={name} type="button" aria-pressed={amenities.includes(name)} onClick={() => toggle(setAmenities, name)} className={`min-h-[40px] rounded-full border px-4 text-sm font-semibold transition-colors ${amenities.includes(name) ? 'border-accent bg-accent text-white' : 'border-control bg-surface'}`}>{name}</button>
              ))}
            </div>
          </fieldset>
          <Field label="Anything else on board" as="textarea" rows={2} hint="One per line." {...field('otherAmenities')} />
          <Field label="Links to photos" as="textarea" rows={2} hint="One https:// link per line." {...field('images')} />
        </section>

        <section aria-label="Seats" className="card space-y-5 p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Number of seats" type="number" required min="0" max="200" {...field('seats')} />
            <Field label="Seat arrangement" as="select" value={values.template} onChange={chooseTemplate}>{TEMPLATES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</Field>
          </div>
          {values.template === 'custom' && (
            <Field label="Drawing" as="textarea" rows={8} className="font-mono" hint="One line per row. Use a dash for a gap, and an empty line before the upper deck. Every seat number must be there once." {...field('drawing')} />
          )}
          {decks.some(({ rows }) => rows.length > 0) ? (
            <>
              <p className="text-sm text-muted">Tap a seat that you do not want to sell. Trips that are already on sale keep their seats.</p>
              <SeatLegend items={[['free', 'For sale'], ['closed', 'Not for sale']]} />
              <SeatMap decks={decks} onToggle={(seat) => toggle(setDisabledSeats, seat)} stateOf={(seat) => (disabledSeats.includes(seat) ? { look: 'closed', title: 'not for sale' } : { look: 'free', title: 'for sale' })} />
            </>
          ) : <p className="text-muted">Fill in the number of seats to see them here.</p>}
        </section>
      </div>
    </form>
  );
};

export default BusForm;

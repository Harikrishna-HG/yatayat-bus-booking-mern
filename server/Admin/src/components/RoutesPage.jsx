import { useState } from 'react';
import { api } from '../api';
import { duration, fromLines, toLines } from '../format';
import { notify } from '../notify';
import { useSession } from '../session';
import { useAction } from '../useAction';
import { useApi } from '../useApi';
import { useForm } from '../useForm';
import Badge from './Badge';
import ConfirmButton from './ConfirmButton';
import DataTable from './DataTable';
import Dialog from './Dialog';
import Field from './Field';
import Icon from './Icon';
import LoadState from './LoadState';
import Notice from './Notice';
import PageHead from './PageHead';
import SearchBox from './SearchBox';
import { TableSkeleton } from './Skeletons';

const RouteForm = ({ route, onSaved, onClose }) => {
  const form = useForm(
    {
      from: route?.from ?? '', to: route?.to ?? '', distanceKm: String(route?.distanceKm ?? ''), hours: route?.durationMinutes ? String(Math.floor(route.durationMinutes / 60)) : '',
      minutes: route?.durationMinutes ? String(route.durationMinutes % 60) : '', stops: toLines(route?.stops), boardingPoints: toLines(route?.boardingPoints), status: route?.status ?? 'active',
    },
    async ({ hours, minutes, stops, boardingPoints, distanceKm, ...fields }) => {
      const body = {
        ...fields, stops: fromLines(stops), boardingPoints: fromLines(boardingPoints), ...(distanceKm && { distanceKm }),
        durationMinutes: Number(hours || 0) * 60 + Number(minutes || 0) || undefined,
      };
      await api(route ? `/api/routes/${route._id}` : '/api/routes', { method: route ? 'PUT' : 'POST', body });
      notify(route ? 'Route changed' : 'Route added');
      onSaved();
    },
  );
  return (
    <Dialog title={route ? 'Change route' : 'Add a route'} onClose={onClose} size="lg">
      <form onSubmit={form.handleSubmit} className="space-y-4">
        {form.error && <Notice tone="bad">{form.error}</Notice>}
        {route && <p className="text-sm text-muted">Trips that are already on sale keep their details.</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="From" required maxLength={100} {...form.field('from')} />
          <Field label="To" required maxLength={100} {...form.field('to')} />
          <Field label="Distance (km)" type="number" min="1" max="5000" {...form.field('distanceKm')} />
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Travel time</legend>
            <div className="flex items-center gap-2">
              <input aria-label="Hours" type="number" min="0" max="119" className="field" {...form.field('hours')} /><span>h</span>
              <input aria-label="Minutes" type="number" min="0" max="59" className="field" {...form.field('minutes')} /><span>min</span>
            </div>
          </fieldset>
          <Field label="Stops on the way" as="textarea" rows={4} hint="One per line, in order." {...form.field('stops')} />
          <Field label="Where people can get on" as="textarea" rows={4} hint="One place per line." {...form.field('boardingPoints')} />
          <Field label="Status" as="select" {...form.field('status')}><option value="active">In use</option><option value="inactive">Not in use</option></Field>
        </div>
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-plain">Go back</button>
          <button type="submit" disabled={form.isBusy} className="btn-primary">{form.isBusy ? 'Saving' : 'Save'}</button>
        </div>
      </form>
    </Dialog>
  );
};

const RoutesPage = () => {
  const { isAdmin } = useSession();
  const { data: routes, loading, error, reload } = useApi('/api/routes');
  const { run, isBusy } = useAction();
  const [editing, setEditing] = useState(null); // a route, or {} for a new one
  const [search, setSearch] = useState('');

  const remove = async (id) => {
    if (await run(() => api(`/api/routes/${id}`, { method: 'DELETE' }), 'Route deleted')) reload();
  };

  const columns = [
    { title: 'Route', render: (route) => <><span className="block font-semibold">{route.from} to {route.to}</span><span className="text-muted">{route.stops?.length ? `via ${route.stops.join(', ')}` : ''}</span></> },
    { title: 'Distance', align: 'right', render: (route) => (route.distanceKm ? `${route.distanceKm} km` : '-') },
    { title: 'Travel time', align: 'right', render: (route) => (route.durationMinutes ? duration(route.durationMinutes) : '-') },
    { title: 'People get on at', render: (route) => route.boardingPoints?.join(', ') || '-' },
    { title: 'Status', render: (route) => (route.status === 'inactive' ? <Badge label="Not in use" /> : <Badge tone="good" icon="check" label="In use" />) },
    ...(isAdmin ? [{
      title: 'Actions',
      render: (route) => (
        <span className="flex gap-4">
          <button type="button" onClick={() => setEditing(route)} aria-label={`Change ${route.from} to ${route.to}`} className="text-action">Change</button>
          <ConfirmButton label="Delete" description={`Delete ${route.from} to ${route.to}`} question={`Delete ${route.from} to ${route.to}?`} confirmLabel="Yes, delete it" onConfirm={() => remove(route._id)} disabled={isBusy} />
        </span>
      ),
    }] : []),
  ];

  const shown = routes?.filter(({ from, to }) => `${from} ${to}`.toLowerCase().includes(search.toLowerCase())) ?? [];
  return (
    <>
      <PageHead title="Routes" intro={isAdmin ? 'For a return service, add both directions.' : 'Ask an administrator when a route is missing.'}>
        <SearchBox label="Find a place" value={search} onSearch={setSearch} />
        {isAdmin && <button type="button" onClick={() => setEditing({})} className="btn-primary"><Icon name="plus" />Add route</button>}
      </PageHead>
      {!routes ? <LoadState loading={loading} error={error} onRetry={reload} skeleton={<TableSkeleton />} />
        : shown.length ? <DataTable label="Routes" columns={columns} rows={shown} />
          : <p className="card p-8 text-center text-muted">{search ? 'No routes match.' : 'No routes yet.'}</p>}
      {editing && <RouteForm route={editing._id ? editing : undefined} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
};

export default RoutesPage;

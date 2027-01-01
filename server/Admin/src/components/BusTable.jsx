import { useState } from 'react';
import { api } from '../api';
import { rupees } from '../format';
import { useAction } from '../useAction';
import { usePagedList } from '../usePagedList';
import Badge from './Badge';
import BusForm from './BusForm';
import ConfirmButton from './ConfirmButton';
import Icon from './Icon';
import PagedTable from './PagedTable';
import PageHead from './PageHead';
import SearchBox from './SearchBox';

const STATUS = {
  active: { tone: 'good', icon: 'check', label: 'In service' },
  maintenance: { tone: 'warn', icon: 'triangle-exclamation', label: 'Being repaired' },
  retired: { label: 'No longer used' },
};

const BusTable = () => {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // a bus, or {} for a new one
  const list = usePagedList(`/api/admin/buses?${new URLSearchParams(search && { search })}`);
  const { run, isBusy } = useAction();

  if (editing) {
    return (
      <BusForm
        bus={editing._id ? editing : undefined} onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          list.reload();
        }}
      />
    );
  }

  const remove = async (id) => {
    if (await run(() => api(`/api/bus/${id}`, { method: 'DELETE' }), 'Bus deleted')) list.reload();
  };

  const columns = [
    { title: 'Bus', render: (bus) => <><span className="block font-semibold">{bus.busnumber}</span><span className="text-muted">{bus.name}</span></> },
    { title: 'Company', render: (bus) => bus.operator?.name ?? 'Own bus' },
    { title: 'Category', render: (bus) => `${bus.category}, ${bus.bustype}` },
    { title: 'Seats', align: 'right', render: (bus) => bus.seats },
    { title: 'Price', align: 'right', render: (bus) => rupees(bus.price) },
    { title: 'Status', render: (bus) => <Badge {...STATUS[bus.status ?? 'active']} /> },
    {
      title: 'Actions',
      render: (bus) => (
        <span className="flex gap-4">
          <button type="button" onClick={() => setEditing(bus)} aria-label={`Change ${bus.busnumber}`} className="text-action">Change</button>
          <ConfirmButton
            label="Delete" description={`Delete ${bus.busnumber}`} question={`Delete ${bus.busnumber}?`} confirmLabel="Yes, delete it" onConfirm={() => remove(bus._id)} disabled={isBusy}
            explanation="Past trips and bookings stay. If the bus may come back, set it to “No longer used” instead."
          />
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHead title="Buses" intro={list.isReady ? `${list.total} found` : undefined}>
        <SearchBox label="Number plate or name" value={search} onSearch={setSearch} />
        <button type="button" onClick={() => setEditing({})} className="btn-primary"><Icon name="plus" />Add bus</button>
      </PageHead>
      <PagedTable list={list} label="Buses" columns={columns} emptyText={search ? 'No buses match.' : 'No buses yet. Add the first one.'} />
    </>
  );
};

export default BusTable;

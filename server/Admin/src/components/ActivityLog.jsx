import { useState } from 'react';
import { dateTime } from '../format';
import { usePagedList } from '../usePagedList';
import PagedTable from './PagedTable';
import PageHead from './PageHead';

const SUBJECTS = {
  booking: 'Bookings', payment: 'Payments', refund: 'Refunds', bus: 'Buses', trip: 'Trips', route: 'Routes', user: 'Users', operator: 'Bus companies', review: 'Reviews', settings: 'Settings',
};
const write = (value) => (Array.isArray(value) ? value.join(', ') : typeof value === 'object' ? JSON.stringify(value) : String(value));

const COLUMNS = [
  { title: 'When', render: (entry) => dateTime(entry.createdAt) },
  { title: 'Who', render: (entry) => entry.actor?.username ?? 'Deleted account' },
  { title: 'What', render: (entry) => <><span className="block font-semibold">{entry.action} {entry.entity}</span><span className="break-all text-xs text-muted">{entry.entityId}</span></> },
  { title: 'Details', render: (entry) => Object.entries(entry.details ?? {}).filter(([, value]) => value !== null && value !== '').map(([name, value]) => `${name}: ${write(value)}`).join(', ') || '-' },
];

// Who changed what. Nobody can change or delete these lines here.
const ActivityLog = () => {
  const [entity, setEntity] = useState('');
  const list = usePagedList(`/api/admin/audit-log?${new URLSearchParams(entity && { entity })}`);
  return (
    <>
      <PageHead title="Activity log" intro="Every change made by staff.">
        <select aria-label="About" value={entity} onChange={(event) => setEntity(event.target.value)} className="field w-auto">
          <option value="">Everything</option>
          {Object.entries(SUBJECTS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </PageHead>
      <PagedTable list={list} label="Activity" columns={COLUMNS} emptyText="Nothing yet." />
    </>
  );
};

export default ActivityLog;

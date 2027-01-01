import { useState } from 'react';
import { api } from '../api';
import { PROVIDER, REFUND_STATUS, dateTime, rupees } from '../format';
import { linkTo } from '../navigation';
import { notify } from '../notify';
import { useSession } from '../session';
import { useForm } from '../useForm';
import { usePagedList } from '../usePagedList';
import Badge from './Badge';
import Dialog from './Dialog';
import Facts from './Facts';
import Field from './Field';
import Notice from './Notice';
import PagedTable from './PagedTable';
import PageHead from './PageHead';
import Tabs from './Tabs';

const VIEWS = [{ id: 'requested', label: 'To pay back' }, { id: 'completed', label: 'Paid back' }, { id: 'rejected', label: 'Rejected' }];

const RefundForm = ({ refund, onSaved, onClose }) => {
  const form = useForm({ status: 'completed', reference: '' }, async (body) => {
    await api(`/api/admin/refunds/${refund._id}`, { method: 'POST', body });
    notify(body.status === 'completed' ? 'Refund saved as paid back' : 'Refund rejected');
    onSaved();
  });
  const isPaid = form.values.status === 'completed';
  return (
    <Dialog title={`Refund of ${rupees(refund.amount)}`} onClose={onClose}>
      <form onSubmit={form.handleSubmit} className="space-y-4">
        {form.error && <Notice tone="bad">{form.error}</Notice>}
        <Facts
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          items={[['Passenger', refund.booking?.passengerName], ['Paid with', PROVIDER[refund.payment?.provider]], ['Amount paid', refund.payment && rupees(refund.payment.amount)], ['Gateway id', refund.payment?.providerRef]]}
        />
        <Notice tone="warn">This page does not move money. Send it back in the {PROVIDER[refund.payment?.provider] ?? 'gateway'} dashboard or in cash first, then save it here.</Notice>
        <Field label="What happened" as="select" {...form.field('status')}><option value="completed">The money was sent back</option><option value="rejected">The refund is rejected</option></Field>
        <Field label={isPaid ? 'Refund id or receipt number' : 'Why'} required maxLength={200} {...form.field('reference')} />
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-plain">Go back</button>
          <button type="submit" disabled={form.isBusy} className={isPaid ? 'btn-primary' : 'btn-danger'}>Save</button>
        </div>
      </form>
    </Dialog>
  );
};

const RefundsPage = () => {
  const { isAdmin } = useSession();
  const [view, setView] = useState('requested');
  const [closing, setClosing] = useState(null);
  const list = usePagedList(`/api/admin/refunds?status=${view}`);

  const columns = [
    { title: 'Opened', render: (refund) => dateTime(refund.createdAt) },
    { title: 'Booking', render: (refund) => (refund.booking ? <a href={linkTo(`bookings/${refund.booking._id}`)} className="text-action">{refund.booking.reference ?? 'Open'}</a> : 'Deleted') },
    { title: 'Passenger', render: (refund) => refund.booking?.passengerName ?? '-' },
    { title: 'Reason', render: (refund) => refund.reason },
    { title: 'Paid with', render: (refund) => PROVIDER[refund.payment?.provider] ?? '-' },
    { title: 'Amount', align: 'right', render: (refund) => rupees(refund.amount) },
    view === 'requested'
      ? { title: 'Status', render: (refund) => (isAdmin ? <button type="button" onClick={() => setClosing(refund)} aria-label={`Close it, refund of ${refund.booking?.reference ?? rupees(refund.amount)}`} className="text-action">Close it</button> : <Badge {...REFUND_STATUS[refund.status]} />) }
      : { title: 'Reference', render: (refund) => <><span className="block">{refund.reference}</span><span className="text-muted">{refund.processedAt && dateTime(refund.processedAt)}</span></> },
  ];

  return (
    <>
      <PageHead title="Refunds" />
      <Tabs label="Refunds" tabs={VIEWS} active={view} onChange={setView}>
        <PagedTable list={list} label="Refunds" columns={columns} emptyText={view === 'requested' ? 'Nothing to pay back.' : 'Nothing here.'} />
      </Tabs>
      {closing && <RefundForm refund={closing} onClose={() => setClosing(null)} onSaved={() => { setClosing(null); list.reload(); }} />}
    </>
  );
};

export default RefundsPage;

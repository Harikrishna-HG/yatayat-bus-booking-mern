import { api } from '../api';
import { PAYMENT_STATUS, PROVIDER, dateTime, rupees } from '../format';
import { go, linkTo } from '../navigation';
import { useSession } from '../session';
import { useAction } from '../useAction';
import { usePagedList } from '../usePagedList';
import Badge from './Badge';
import PagedTable from './PagedTable';
import PageHead from './PageHead';
import Tabs from './Tabs';

const VIEWS = [
  { id: 'all', label: 'All', query: '' }, { id: 'success', label: 'Paid', query: 'status=success' }, { id: 'initiated', label: 'Waiting', query: 'status=initiated' },
  { id: 'failed', label: 'Failed', query: 'status=failed' }, { id: 'refunded', label: 'Refunded', query: 'status=refunded' }, { id: 'review', label: 'Needs a look', query: 'review=true' },
];

const PaymentsPage = ({ params }) => {
  const { isAdmin } = useSession();
  const { run, isBusy } = useAction();
  const active = params.get('review') ? 'review' : params.get('status') ?? 'all';
  const view = VIEWS.find(({ id }) => id === active) ?? VIEWS[0];
  const list = usePagedList(`/api/admin/payments?${view.query}`);

  const recheck = async (id) => {
    if (await run(() => api(`/api/admin/payments/${id}/check`, { method: 'POST' }), 'Checked with the gateway')) list.reload();
  };

  const columns = [
    { title: 'Started', render: (payment) => dateTime(payment.createdAt) },
    { title: 'Booking', render: (payment) => (payment.booking ? <a href={linkTo(`bookings/${payment.booking._id}`)} className="text-action">{payment.booking.reference ?? 'Open'}</a> : 'Deleted') },
    { title: 'Method', render: (payment) => PROVIDER[payment.provider] },
    { title: 'Ids', render: (payment) => <span className="block max-w-[16rem] text-xs text-muted"><span className="block break-all">{payment.transactionId}</span>{payment.providerRef && <span className="block break-all">{payment.providerRef}</span>}</span> },
    { title: 'Amount', align: 'right', render: (payment) => rupees(payment.amount) },
    { title: 'Status', render: (payment) => <><Badge {...PAYMENT_STATUS[payment.status]} />{payment.needsReview && <span className="mt-1 block text-danger">{payment.note}</span>}</> },
    ...(isAdmin ? [{
      title: 'Actions',
      render: (payment) => payment.provider !== 'cash' && !['success', 'refunded'].includes(payment.status) && (
        <button type="button" onClick={() => recheck(payment._id)} disabled={isBusy} aria-label={`Ask gateway ${PROVIDER[payment.provider]} about ${payment.booking?.reference ?? 'this payment'}`} className="text-action">Ask gateway</button>
      ),
    }] : []),
  ];

  return (
    <>
      <PageHead title="Payments" intro="Only the payment gateway, or staff recording cash, can mark a payment as paid." />
      <Tabs label="Status" tabs={VIEWS} active={view.id} onChange={(id) => go(`payments?${VIEWS.find((item) => item.id === id).query}`)}>
        <PagedTable list={list} label="Payments" columns={columns} emptyText={view.id === 'review' ? 'Nothing needs a look.' : 'No payments here.'} />
      </Tabs>
    </>
  );
};

export default PaymentsPage;

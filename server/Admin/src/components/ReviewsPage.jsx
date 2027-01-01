import { api } from '../api';
import { dateTime } from '../format';
import { useSession } from '../session';
import { useAction } from '../useAction';
import { usePagedList } from '../usePagedList';
import Badge from './Badge';
import Icon from './Icon';
import PagedTable from './PagedTable';
import PageHead from './PageHead';

const ReviewsPage = () => {
  const { isAdmin } = useSession();
  const { run, isBusy } = useAction();
  const list = usePagedList('/api/admin/reviews');

  const setHidden = async (review) => {
    const hidden = !review.hidden;
    if (await run(() => api(`/api/admin/reviews/${review._id}`, { method: 'PUT', body: { hidden } }), hidden ? 'Review hidden' : 'Review shown again')) list.reload();
  };

  const columns = [
    { title: 'When', render: (review) => dateTime(review.createdAt) },
    { title: 'Bus', render: (review) => review.bus?.busnumber ?? 'Deleted bus' },
    { title: 'Rating', render: (review) => <span className="inline-flex items-center gap-1 font-semibold"><Icon name="star" className="text-warn" />{review.rating} of 5</span> },
    { title: 'Comment', render: (review) => <><span className="block max-w-md whitespace-pre-wrap">{review.comment || '-'}</span><span className="text-muted">{review.user?.username ?? 'Deleted account'}</span></> },
    { title: 'Status', render: (review) => (review.hidden ? <Badge icon="eye-slash" label="Hidden" /> : <Badge tone="good" icon="eye" label="Visible" />) },
    ...(isAdmin ? [{ title: 'Actions', render: (review) => <button type="button" onClick={() => setHidden(review)} disabled={isBusy} className="text-action">{review.hidden ? 'Show' : 'Hide'}</button> }] : []),
  ];
  return (
    <>
      <PageHead title="Reviews" intro="Hidden reviews do not count in the rating of a bus." />
      <PagedTable list={list} label="Reviews" columns={columns} emptyText="No reviews yet. Passengers can write one after their trip." />
    </>
  );
};

export default ReviewsPage;

import { dateTime } from '../format';
import { usePagedList } from '../usePagedList';
import LoadState from './LoadState';
import PageHead from './PageHead';
import Pager from './Pager';
import { TableSkeleton } from './Skeletons';

// What people sent with the contact form.
const ContactInfo = () => {
  const { items, isReady, total, loading, error, page, pageCount, setPage, reload } = usePagedList('/api/form/contact');
  return (
    <>
      <PageHead title="Messages" intro={isReady ? `${total} from the contact form` : undefined} />
      {error || !isReady ? <LoadState loading={loading} error={error} onRetry={reload} skeleton={<TableSkeleton />} />
        : items.length === 0 ? <p className="card p-8 text-center text-muted">No messages yet.</p> : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((contact) => (
              <li key={contact._id} className="card p-5">
                <h2 className="break-words text-lg">{contact.username}</h2>
                <p className="text-sm text-muted">{dateTime(contact.createdAt)}</p>
                <a href={`mailto:${contact.email}`} className="inline-link break-all text-sm">{contact.email}</a>
                <p className="mt-3 whitespace-pre-wrap break-words">{contact.message}</p>
              </li>
            ))}
          </ul>
        )}
      <Pager page={page} pageCount={pageCount} setPage={setPage} disabled={loading} />
    </>
  );
};

export default ContactInfo;

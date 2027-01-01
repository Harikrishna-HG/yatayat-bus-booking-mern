import React from 'react';
import { usePagedList } from '../usePagedList';
import Pager from './Pager';

const ContactInfo = ({ onSessionExpired }) => {
  const { items: contacts, total, loading, error, page, pageCount, setPage } =
    usePagedList('/api/form/contact', onSessionExpired);

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-700 mb-4">Contact Messages ({total})</h2>
      {error && <p role="alert" className="mb-2 text-sm text-red-600">{error}</p>}
      {loading && <p role="status" className="mb-2 text-sm text-gray-500">Loading...</p>}
      {!loading && !error && contacts.length === 0 && <p className="text-gray-500">No messages yet.</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {contacts.map((contact) => (
          <div key={contact._id} className="bg-white p-4 rounded shadow-md">
            <h3 className="text-lg font-semibold text-purple-700 break-words">{contact.username}</h3>
            <p className="text-xs text-gray-500">{new Date(contact.createdAt).toLocaleString()}</p>
            <a href={`mailto:${contact.email}`} className="text-sm text-blue-600 hover:underline break-all">{contact.email}</a>
            <p className="mt-2 text-gray-700 whitespace-pre-wrap break-words">{contact.message}</p>
          </div>
        ))}
      </div>
      <Pager page={page} pageCount={pageCount} setPage={setPage} disabled={loading} />
    </div>
  );
};

export default ContactInfo;

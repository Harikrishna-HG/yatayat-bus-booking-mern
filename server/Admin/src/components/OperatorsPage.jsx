import { useState } from 'react';
import { api } from '../api';
import { notify } from '../notify';
import { useForm } from '../useForm';
import { usePagedList } from '../usePagedList';
import Badge from './Badge';
import Dialog from './Dialog';
import Field from './Field';
import Icon from './Icon';
import Notice from './Notice';
import PagedTable from './PagedTable';
import PageHead from './PageHead';

const OperatorForm = ({ operator, onSaved, onClose }) => {
  const form = useForm({ name: operator?.name ?? '', phone: operator?.phone ?? '', email: operator?.email ?? '', status: operator?.status ?? 'active' }, async (body) => {
    await api(operator ? `/api/admin/operators/${operator._id}` : '/api/admin/operators', { method: operator ? 'PUT' : 'POST', body });
    notify(operator ? 'Company changed' : 'Company added');
    onSaved();
  });
  return (
    <Dialog title={operator ? 'Change company' : 'Add a bus company'} onClose={onClose}>
      <form onSubmit={form.handleSubmit} className="space-y-4">
        {form.error && <Notice tone="bad">{form.error}</Notice>}
        <Field label="Name" required maxLength={100} {...form.field('name')} />
        <Field label="Phone" type="tel" required minLength={10} maxLength={20} {...form.field('phone')} />
        <Field label="Email" type="email" maxLength={255} {...form.field('email')} />
        <Field label="Status" as="select" {...form.field('status')}><option value="active">Active</option><option value="suspended">Suspended</option></Field>
        {form.values.status === 'suspended' && <Notice tone="warn">Its staff cannot log in and its trips are not sold. Tickets that were sold stay valid.</Notice>}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-plain">Go back</button>
          <button type="submit" disabled={form.isBusy} className="btn-primary">Save</button>
        </div>
      </form>
    </Dialog>
  );
};

const OperatorsPage = () => {
  const list = usePagedList('/api/admin/operators');
  const [editing, setEditing] = useState(null); // a company, or {} for a new one
  const columns = [
    { title: 'Name', render: (operator) => <span className="font-semibold">{operator.name}</span> },
    { title: 'Phone', render: (operator) => operator.phone },
    { title: 'Email', render: (operator) => operator.email || '-' },
    { title: 'Status', render: (operator) => (operator.status === 'suspended' ? <Badge tone="bad" icon="ban" label="Suspended" /> : <Badge tone="good" icon="check" label="Active" />) },
    { title: 'Actions', render: (operator) => <button type="button" onClick={() => setEditing(operator)} aria-label={`Change ${operator.name}`} className="text-action">Change</button> },
  ];
  return (
    <>
      <PageHead title="Bus companies" intro="To give someone access to a company, change their role on the Users page.">
        <button type="button" onClick={() => setEditing({})} className="btn-primary"><Icon name="plus" />Add company</button>
      </PageHead>
      <PagedTable list={list} label="Bus companies" columns={columns} emptyText="No companies yet. Buses without one are your own." />
      {editing && <OperatorForm operator={editing._id ? editing : undefined} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} />}
    </>
  );
};

export default OperatorsPage;

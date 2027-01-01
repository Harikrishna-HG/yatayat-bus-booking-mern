import { useState } from 'react';
import { api } from '../api';
import { ROLE } from '../format';
import { notify } from '../notify';
import { useSession } from '../session';
import { useApi } from '../useApi';
import { useForm } from '../useForm';
import { usePagedList } from '../usePagedList';
import Badge from './Badge';
import Dialog from './Dialog';
import Field from './Field';
import Notice from './Notice';
import PagedTable from './PagedTable';
import PageHead from './PageHead';
import SearchBox from './SearchBox';
import Tabs from './Tabs';

const VIEWS = [{ id: 'all', label: 'Everyone' }, { id: 'customer', label: 'Customers' }, { id: 'operator', label: 'Company staff' }, { id: 'admin', label: 'Administrators' }];
const roleOf = (user) => (user.isAdmin ? 'admin' : user.operator ? 'operator' : 'customer');

const UserForm = ({ user, onSaved, onClose }) => {
  const { data: operators } = useApi('/api/admin/operators?limit=100');
  const form = useForm({ role: roleOf(user), operator: user.operator?._id ?? '', status: user.status ?? 'active' }, async ({ role, operator, status }) => {
    await api(`/api/admin/users/${user._id}`, { method: 'PUT', body: { role, status, operator: role === 'operator' ? operator || null : null } });
    notify('Saved. They have to log in again.');
    onSaved();
  });
  return (
    <Dialog title={user.username} onClose={onClose}>
      <form onSubmit={form.handleSubmit} className="space-y-4">
        {form.error && <Notice tone="bad">{form.error}</Notice>}
        <Field label="Role" as="select" {...form.field('role')}>{Object.entries(ROLE).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</Field>
        {form.values.role === 'operator' && (
          <Field label="Bus company" as="select" required {...form.field('operator')}>
            <option value="">Choose a company</option>
            {operators?.map((operator) => <option key={operator._id} value={operator._id}>{operator.name}</option>)}
          </Field>
        )}
        {form.values.role === 'admin' && <Notice tone="warn">Administrators can see and change everything.</Notice>}
        <Field label="Status" as="select" {...form.field('status')}><option value="active">Can log in</option><option value="suspended">Blocked</option></Field>
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-plain">Go back</button>
          <button type="submit" disabled={form.isBusy} className="btn-primary">Save</button>
        </div>
      </form>
    </Dialog>
  );
};

const UsersPage = () => {
  const { user: me } = useSession();
  const [view, setView] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const list = usePagedList(`/api/admin/users?${new URLSearchParams({ ...(view !== 'all' && { role: view }), ...(search && { search }) })}`);

  const columns = [
    { title: 'Name', render: (user) => <span className="font-semibold">{user.username}</span> },
    { title: 'Contact', render: (user) => <><span className="block break-all">{user.email}</span><span className="text-muted">{user.phone}</span></> },
    { title: 'Role', render: (user) => <><span className="block">{ROLE[roleOf(user)]}</span><span className="text-muted">{!user.isAdmin && user.operator?.name}</span></> },
    { title: 'Two-step login', render: (user) => (user.mfaEnabled ? 'On' : 'Off') },
    { title: 'Status', render: (user) => (user.status === 'suspended' ? <Badge tone="bad" icon="ban" label="Blocked" /> : <Badge tone="good" icon="check" label="Active" />) },
    { title: 'Actions', render: (user) => (user._id === me.id ? <span className="text-muted">You</span> : <button type="button" onClick={() => setEditing(user)} aria-label={`Change ${user.username}`} className="text-action">Change</button>) },
  ];

  return (
    <>
      <PageHead title="Users" intro={list.isReady ? `${list.total} found` : undefined}><SearchBox label="Name, email or phone" value={search} onSearch={setSearch} /></PageHead>
      <Tabs label="Role" tabs={VIEWS} active={view} onChange={setView}><PagedTable list={list} label="Users" columns={columns} emptyText="No users match." /></Tabs>
      {editing && <UserForm user={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} />}
    </>
  );
};

export default UsersPage;

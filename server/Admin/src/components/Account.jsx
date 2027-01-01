import { useState } from 'react';
import { api } from '../api';
import { ROLE } from '../format';
import { notify } from '../notify';
import { useSession } from '../session';
import { useAction } from '../useAction';
import { useForm } from '../useForm';
import Facts from './Facts';
import Field from './Field';
import Notice from './Notice';
import PageHead from './PageHead';

const Password = () => {
  const empty = { currentPassword: '', newPassword: '' };
  const form = useForm(empty, async (body) => {
    await api('/api/auth/password', { method: 'POST', body });
    form.setValues(empty);
    notify('Password changed. Other devices were logged out.');
  });
  return (
    <form onSubmit={form.handleSubmit} className="card space-y-4 p-5 sm:p-6">
      <h2 className="text-lg">Change password</h2>
      {form.error && <Notice tone="bad">{form.error}</Notice>}
      <Field label="Current password" type="password" required autoComplete="current-password" {...form.field('currentPassword')} />
      <Field label="New password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters." {...form.field('newPassword')} />
      <button type="submit" disabled={form.isBusy} className="btn-primary">Change password</button>
    </form>
  );
};

const TwoStep = () => {
  const { user, changeUser } = useSession();
  const [setup, setSetup] = useState(null);
  const start = useForm({ password: '' }, async (body) => {
    setSetup((await api('/api/auth/mfa/start', { method: 'POST', body })).data);
  });
  const confirm = useForm({ code: '' }, async ({ code }) => {
    const { data } = await api('/api/auth/mfa', { method: 'POST', body: { code, enabled: !user.mfaEnabled } });
    confirm.setValues({ code: '' });
    setSetup(null);
    changeUser({ ...user, mfaEnabled: !user.mfaEnabled });
    notify(data.message);
  });

  return (
    <section className="card space-y-4 p-5 sm:p-6">
      <h2 className="text-lg">Two-step login</h2>
      <p className="text-muted">{user.mfaEnabled ? 'It is on. Enter a code to turn it off.' : 'Besides your password, you enter a code from an app on your phone. A stolen password alone is then useless.'}</p>
      {!user.mfaEnabled && !setup ? (
        <form onSubmit={start.handleSubmit} className="space-y-4">
          {start.error && <Notice tone="bad">{start.error}</Notice>}
          <Field label="Your password" type="password" required autoComplete="current-password" {...start.field('password')} />
          <button type="submit" disabled={start.isBusy} className="btn-primary">Set it up</button>
        </form>
      ) : (
        <form onSubmit={confirm.handleSubmit} className="space-y-4">
          {setup && (
            <>
              <p>Scan this with an authenticator app, then enter the code it shows.</p>
              <img src={setup.qr} alt="Code for your authenticator app" width="176" height="176" className="rounded-xl bg-white p-2" />
              <p className="break-all text-sm text-muted">Cannot scan it? Type this key into the app: <strong className="text-ink">{setup.secret}</strong></p>
            </>
          )}
          {confirm.error && <Notice tone="bad">{confirm.error}</Notice>}
          <Field label="6-digit code" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="one-time-code" {...confirm.field('code')} />
          <button type="submit" disabled={confirm.isBusy} className={user.mfaEnabled ? 'btn-danger' : 'btn-primary'}>{user.mfaEnabled ? 'Turn off' : 'Turn on'}</button>
        </form>
      )}
    </section>
  );
};

const Account = () => {
  const { user, changeUser } = useSession();
  const { run, isBusy } = useAction();
  const logOutEverywhere = () => run(async () => {
    await api('/api/auth/logout-all', { method: 'POST' });
    changeUser(null);
  });
  return (
    <>
      <PageHead title="Your account" />
      <div className="grid grid-cols-1 max-w-5xl items-start gap-6 lg:grid-cols-2">
        <section aria-label="You" className="card space-y-5 p-5 sm:p-6 lg:col-span-2">
          <Facts items={[['Name', user.username], ['Email', user.email], ['Role', ROLE[user.role]]]} />
          <button type="button" onClick={logOutEverywhere} disabled={isBusy} className="btn-danger">Log out on all devices</button>
        </section>
        <Password />
        <TwoStep />
      </div>
    </>
  );
};

export default Account;

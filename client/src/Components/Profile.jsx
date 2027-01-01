import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { api } from '../api';
import { useSession } from '../session';
import { useForm } from '../useForm';
import Field from './Field';
import Notice from './Notice';
import Tabs from './Tabs';

const Details = () => {
  const { user, changeUser } = useSession();
  const form = useForm({ username: user.username, phone: user.phone }, async (body) => {
    const { data } = await api('/api/auth/profile', { method: 'PUT', body });
    changeUser(data.user);
    toast.success('Saved');
  });
  const sendLink = async () => {
    try {
      const { data } = await api('/api/auth/verify-email/send', { method: 'POST' });
      toast.success(data.message);
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <form onSubmit={form.handleSubmit} className="card max-w-xl space-y-4 p-5 sm:p-6">
      {form.error && <Notice tone="bad">{form.error}</Notice>}
      {!user.emailVerified && (
        <Notice tone="warn" action={<button type="button" onClick={sendLink} className="btn-plain">Send link</button>}>
          Your email address is not confirmed yet.
        </Notice>
      )}
      <Field label="Full name" required minLength={3} maxLength={255} autoComplete="name" {...form.field('username')} />
      <Field label="Mobile number" type="tel" required minLength={10} maxLength={20} autoComplete="tel" {...form.field('phone')} />
      <Field label="Email" value={user.email} readOnly hint="To change it, please contact us." />
      <button type="submit" disabled={form.isBusy} className="btn-primary">Save</button>
    </form>
  );
};

const Password = () => {
  const navigate = useNavigate();
  const { changeUser } = useSession();
  const empty = { currentPassword: '', newPassword: '' };
  const form = useForm(empty, async (body) => {
    await api('/api/auth/password', { method: 'POST', body });
    form.setValues(empty);
    toast.success('Password changed. Other devices were logged out.');
  });
  const logOutEverywhere = async () => {
    try {
      await api('/api/auth/logout-all', { method: 'POST' });
      changeUser(null);
      navigate('/login', { state: { notice: 'You are logged out on all devices.' } });
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <div className="max-w-xl space-y-6">
      <form onSubmit={form.handleSubmit} className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-lg">Change password</h2>
        {form.error && <Notice tone="bad">{form.error}</Notice>}
        <Field label="Current password" type="password" required autoComplete="current-password" {...form.field('currentPassword')} />
        <Field label="New password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters." {...form.field('newPassword')} />
        <button type="submit" disabled={form.isBusy} className="btn-primary">Change password</button>
      </form>
      <section className="card space-y-3 p-5 sm:p-6">
        <h2 className="text-lg">Lost a phone?</h2>
        <p className="text-muted">Log out everywhere, including here.</p>
        <button type="button" onClick={logOutEverywhere} className="btn-danger">Log out on all devices</button>
      </section>
    </div>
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
    changeUser({ ...user, mfaEnabled: !user.mfaEnabled });
    setSetup(null);
    toast.success(data.message);
  });

  return (
    <section className="card max-w-xl space-y-4 p-5 sm:p-6">
      <h2 className="text-lg">Two-step login</h2>
      <p className="text-muted">{user.mfaEnabled ? 'It is on. Enter a code to turn it off.' : 'Besides your password, you enter a code from an app on your phone. We recommend it for everyone who manages buses.'}</p>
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

const PANELS = { details: Details, password: Password, twostep: TwoStep };

const Profile = () => {
  const { user } = useSession();
  const [active, setActive] = useState('details');
  const Panel = PANELS[active];
  const tabs = [
    { id: 'details', label: 'Your details' }, { id: 'password', label: 'Password' },
    ...(user.role !== 'customer' || user.mfaEnabled ? [{ id: 'twostep', label: 'Two-step login' }] : []),
  ];
  return (
    <div className="page">
      <h1 className="mb-6 text-2xl sm:text-3xl">Profile</h1>
      <Tabs label="Profile" tabs={tabs} active={active} onChange={setActive}><Panel /></Tabs>
    </div>
  );
};

export default Profile;

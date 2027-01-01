import { useState } from 'react';
import { api } from '../api';
import { useForm } from '../useForm';
import Field from './Field';
import Icon from './Icon';
import Notice from './Notice';

const Login = ({ notice, onLogin }) => {
  const [needsCode, setNeedsCode] = useState(false);

  const form = useForm({ email: '', password: '', code: '' }, async ({ email, password, code }) => {
    let user;
    try {
      ({ user } = (await api('/api/auth/login', { method: 'POST', body: { email, password, ...(needsCode && { code }) } })).data);
    } catch (error) {
      if (error.details === 'MFA_REQUIRED' && !needsCode) return setNeedsCode(true);
      throw error;
    }
    if (user.role !== 'customer') return onLogin(user);
    // A customer account: do not leave its session open here.
    await api('/api/auth/logout', { method: 'POST' });
    throw new Error('This account does not have admin access.');
  });

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="glass w-full max-w-sm p-6 sm:p-8">
        <p className="mb-6 flex items-center gap-2.5 text-xl font-bold tracking-tight"><Icon name="bus" className="text-2xl text-link" />Yatayat</p>
        <h1 className="mb-5 text-2xl">Staff login</h1>
        <form onSubmit={form.handleSubmit} className="space-y-4">
          {(form.error || notice) && <Notice tone={form.error ? 'bad' : 'warn'}>{form.error || notice}</Notice>}
          <Field label="Email" type="email" required autoComplete="username" {...form.field('email')} />
          <Field label="Password" type="password" required autoComplete="current-password" {...form.field('password')} />
          {needsCode && (
            <Field label="Code from your authenticator app" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoFocus autoComplete="one-time-code" {...form.field('code')} />
          )}
          <button type="submit" disabled={form.isBusy} className="btn-brand w-full">{form.isBusy ? 'Logging in' : 'Log in'}</button>
        </form>
      </div>
    </main>
  );
};

export default Login;

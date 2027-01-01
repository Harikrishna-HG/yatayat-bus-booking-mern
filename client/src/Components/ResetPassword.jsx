import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useSession } from '../session';
import { useForm } from '../useForm';
import AuthCard from './AuthCard';
import Field from './Field';
import Notice from './Notice';

const ResetPassword = () => {
  const navigate = useNavigate();
  const { changeUser } = useSession();
  // The code is behind the # of the emailed link, so it never reaches a server log.
  const [code] = useState(() => window.location.hash.slice(1));
  const form = useForm({ password: '' }, async ({ password }) => {
    await api('/api/auth/reset-password', { method: 'POST', body: { code, password } });
    changeUser(null);
    navigate('/login', { replace: true, state: { notice: 'Your password was changed. Please log in.' } });
  });

  if (!code) {
    return (
      <AuthCard title="This link is not complete">
        <p className="text-muted">Open the link from the email again, or <Link to="/forgot-password" className="inline-link">ask for a new one</Link>.</p>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Choose a new password" intro="All devices that are logged in now will be logged out.">
      <form onSubmit={form.handleSubmit} className="space-y-4">
        {form.error && <Notice tone="bad">{form.error}</Notice>}
        <Field label="New password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters." {...form.field('password')} />
        <button type="submit" disabled={form.isBusy} className="btn-primary w-full">Save password</button>
      </form>
    </AuthCard>
  );
};

export default ResetPassword;

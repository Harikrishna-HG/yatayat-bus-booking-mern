import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useSession } from '../session';
import { useForm } from '../useForm';
import AuthCard from './AuthCard';
import Field from './Field';
import Notice from './Notice';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { changeUser } = useSession();
  const [needsCode, setNeedsCode] = useState(false);

  const form = useForm({ email: '', password: '', code: '' }, async ({ email, password, code }) => {
    try {
      const { data } = await api('/api/auth/login', { method: 'POST', body: { email, password, ...(needsCode && { code }) } });
      changeUser(data.user);
      // Go back to the page that asked for a login, if there was one.
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (error) {
      if (error.details === 'MFA_REQUIRED' && !needsCode) return setNeedsCode(true);
      throw error;
    }
  });

  return (
    <AuthCard title="Log in" intro={location.state?.from ? 'Log in to go on with your booking.' : undefined}>
      <form onSubmit={form.handleSubmit} className="space-y-4">
        {location.state?.notice && !form.error && <Notice tone="good">{location.state.notice}</Notice>}
        {form.error && <Notice tone="bad">{form.error}</Notice>}
        <Field label="Email" type="email" required autoComplete="email" {...form.field('email')} />
        <Field label="Password" type="password" required autoComplete="current-password" {...form.field('password')} />
        {needsCode && (
          <Field label="Code from your authenticator app" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoFocus autoComplete="one-time-code" {...form.field('code')} />
        )}
        <button type="submit" disabled={form.isBusy} className="btn-primary w-full">{form.isBusy ? 'Logging in' : 'Log in'}</button>
      </form>
      <p className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
        <Link to="/forgot-password" className="inline-link">Forgot your password?</Link>
        <Link to="/signup" state={location.state} className="inline-link">Create an account</Link>
      </p>
    </AuthCard>
  );
};

export default Login;

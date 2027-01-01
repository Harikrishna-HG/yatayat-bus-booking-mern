import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useForm } from '../useForm';
import AuthCard from './AuthCard';
import Field from './Field';
import Notice from './Notice';

const Signup = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const form = useForm({ username: '', email: '', phone: '', password: '' }, async (body) => {
    await api('/api/auth/register', { method: 'POST', body });
    navigate('/login', { state: { ...location.state, notice: 'Your account is ready. Please log in.' } });
  });

  return (
    <AuthCard title="Create an account" intro="You need one to book, so your tickets are always here.">
      <form onSubmit={form.handleSubmit} className="space-y-4">
        {form.error && <Notice tone="bad">{form.error}</Notice>}
        <Field label="Full name" required minLength={3} maxLength={255} autoComplete="name" {...form.field('username')} />
        <Field label="Email" type="email" required maxLength={255} autoComplete="email" {...form.field('email')} />
        <Field label="Mobile number" type="tel" required minLength={10} maxLength={20} autoComplete="tel" {...form.field('phone')} />
        <Field label="Password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters." {...form.field('password')} />
        <button type="submit" disabled={form.isBusy} className="btn-primary w-full">{form.isBusy ? 'Creating your account' : 'Create account'}</button>
      </form>
      <p className="mt-5 text-sm text-muted">
        By signing up you accept the <Link to="/terms" className="inline-link">terms</Link> and the <Link to="/privacy" className="inline-link">privacy policy</Link>.
      </p>
      <p className="mt-3 text-sm">Already have an account? <Link to="/login" state={location.state} className="inline-link">Log in</Link></p>
    </AuthCard>
  );
};

export default Signup;

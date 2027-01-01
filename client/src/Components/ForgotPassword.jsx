import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useForm } from '../useForm';
import AuthCard from './AuthCard';
import Field from './Field';
import Notice from './Notice';

const ForgotPassword = () => {
  const [message, setMessage] = useState('');
  const form = useForm({ email: '' }, async (body) => {
    const { data } = await api('/api/auth/forgot-password', { method: 'POST', body });
    setMessage(data.message);
  });
  return (
    <AuthCard title="Forgot your password?" intro="We send you a link to choose a new one. It works for one hour.">
      {message ? (
        <Notice tone="good">{message}</Notice>
      ) : (
        <form onSubmit={form.handleSubmit} className="space-y-4">
          {form.error && <Notice tone="bad">{form.error}</Notice>}
          <Field label="Email" type="email" required autoComplete="email" {...form.field('email')} />
          <button type="submit" disabled={form.isBusy} className="btn-primary w-full">Send the link</button>
        </form>
      )}
      <p className="mt-5 text-sm"><Link to="/login" className="inline-link">Back to log in</Link></p>
    </AuthCard>
  );
};

export default ForgotPassword;

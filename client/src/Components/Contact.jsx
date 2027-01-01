import { useState } from 'react';
import { api } from '../api';
import { useForm } from '../useForm';
import { useApi } from '../useApi';
import Field from './Field';
import Icon from './Icon';
import Notice from './Notice';

const EMPTY = { username: '', email: '', message: '' };

const Contact = ({ isPage = false }) => {
  const { data: settings } = useApi('/api/settings', { cached: true });
  const [isSent, setIsSent] = useState(false);
  const form = useForm(EMPTY, async (body) => {
    await api('/api/form/contact', { method: 'POST', body });
    form.setValues(EMPTY);
    setIsSent(true);
  });
  const Heading = isPage ? 'h1' : 'h2';

  return (
    <section aria-labelledby="contact" className="wrap grid grid-cols-1 gap-8 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <Heading id="contact" className="text-2xl sm:text-3xl">Talk to us</Heading>
        <p className="mt-3 max-w-sm text-muted">Something went wrong with a booking? Add its reference, so we can find it right away.</p>
        <ul className="mt-6 space-y-3">
          {settings?.supportPhone && <li><a href={`tel:${settings.supportPhone}`} className="inline-link inline-flex items-center gap-2"><Icon name="phone" />{settings.supportPhone}</a></li>}
          {settings?.supportEmail && <li><a href={`mailto:${settings.supportEmail}`} className="inline-link inline-flex items-center gap-2"><Icon name="envelope" />{settings.supportEmail}</a></li>}
        </ul>
      </div>
      <form onSubmit={form.handleSubmit} className="card space-y-4 p-5 sm:p-6">
        {form.error && <Notice tone="bad">{form.error}</Notice>}
        {isSent && !form.error && <Notice tone="good">Your message is on its way. We will answer by email.</Notice>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Your name" required maxLength={100} autoComplete="name" {...form.field('username')} />
          <Field label="Email" type="email" required maxLength={255} autoComplete="email" {...form.field('email')} />
        </div>
        <Field as="textarea" label="Message" rows={5} required maxLength={2000} {...form.field('message')} />
        <button type="submit" disabled={form.isBusy} className="btn-brand">{form.isBusy ? 'Sending' : 'Send message'}</button>
      </form>
    </section>
  );
};

export default Contact;

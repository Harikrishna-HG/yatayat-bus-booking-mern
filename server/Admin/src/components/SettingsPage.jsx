import { api } from '../api';
import { fromLines, toLines } from '../format';
import { notify } from '../notify';
import { useApi } from '../useApi';
import { useForm } from '../useForm';
import Field from './Field';
import LoadState from './LoadState';
import Notice from './Notice';
import PageHead from './PageHead';

const NUMBERS = ['holdMinutes', 'paymentMinutes', 'maxSeatsPerBooking', 'fullRefundHours', 'partialRefundHours', 'partialRefundPercent'];

const Group = ({ title, intro, children }) => (
  <section className="card p-5 sm:p-6">
    <h2 className="text-lg">{title}</h2>
    {intro && <p className="mt-1 text-sm text-muted">{intro}</p>}
    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
  </section>
);

const SettingsForm = ({ settings, gateways }) => {
  const form = useForm({ ...settings, ...Object.fromEntries(NUMBERS.map((name) => [name, String(settings[name])])), busCategories: toLines(settings.busCategories) }, async (values) => {
    const body = { ...values, ...Object.fromEntries(NUMBERS.map((name) => [name, Number(values[name])])), busCategories: fromLines(values.busCategories) };
    await api('/api/admin/settings', { method: 'PUT', body });
    notify('Settings saved');
  });
  const number = (name, label, min, max, hint) => <Field label={label} hint={hint} type="number" required min={min} max={max} {...form.field(name)} />;

  return (
    <form onSubmit={form.handleSubmit} className="max-w-4xl space-y-6">
      {form.error && <Notice tone="bad">{form.error}</Notice>}
      <Group title="Booking">
        {number('holdMinutes', 'Keep chosen seats for (minutes)', 1, 60, 'The time to start paying.')}
        {number('paymentMinutes', 'Time to finish paying (minutes)', 5, 120, 'Counted from the moment the wallet opens.')}
        {number('maxSeatsPerBooking', 'Seats one person can book on a trip', 1, 10)}
      </Group>
      <Group title="Cancelling" intro="Customers see these rules before they cancel. When staff cancel, the customer always gets everything back.">
        {number('fullRefundHours', 'Everything back until (hours before)', 0, 720)}
        {number('partialRefundHours', 'A part back until (hours before)', 0, 720)}
        {number('partialRefundPercent', 'That part (percent)', 0, 100)}
      </Group>
      <Group title="Payment methods" intro="The keys are set on the server, never here.">
        {gateways.map(({ id, name, configured }) => (
          <label key={id} className="flex min-h-[44px] items-center gap-3">
            <input type="checkbox" name={`${id}Enabled`} checked={form.values[`${id}Enabled`]} onChange={form.field(`${id}Enabled`).onChange} className="h-5 w-5 accent-accent" />
            <span><span className="block font-semibold">{name}</span><span className="text-sm text-muted">{configured ? 'Keys are set' : 'No keys on the server yet'}</span></span>
          </label>
        ))}
      </Group>
      <Group title="Support and buses">
        <Field label="Support phone" type="tel" maxLength={30} {...form.field('supportPhone')} />
        <Field label="Support email" type="email" {...form.field('supportEmail')} />
        <Field label="Bus categories" as="textarea" rows={5} required hint="One per line." {...form.field('busCategories')} />
      </Group>
      <button type="submit" disabled={form.isBusy} className="btn-primary">{form.isBusy ? 'Saving' : 'Save settings'}</button>
    </form>
  );
};

const SettingsPage = () => {
  const settings = useApi('/api/admin/settings');
  const system = useApi('/api/admin/system');
  const isReady = settings.data && system.data;
  return (
    <>
      <PageHead title="Settings" />
      {isReady ? <SettingsForm settings={settings.data} gateways={system.data.gateways} />
        : <LoadState loading error={settings.error ?? system.error} onRetry={() => { settings.reload(); system.reload(); }} />}
    </>
  );
};

export default SettingsPage;

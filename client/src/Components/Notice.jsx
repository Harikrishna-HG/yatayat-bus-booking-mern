import Icon from './Icon';

const TONES = {
  info: 'bg-brand-soft text-ink',
  good: 'bg-accent-soft text-accent-ink',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-danger-soft text-danger',
};

// A short message inside the page. Errors are read out at once by screen readers.
const Notice = ({ tone = 'info', children, action }) => (
  <div role={tone === 'bad' ? 'alert' : 'status'} className={`flex flex-wrap items-center gap-3 rounded-xl px-4 py-3 ${TONES[tone]}`}>
    <Icon name={tone === 'good' ? 'check' : tone === 'info' ? 'circle-info' : 'triangle-exclamation'} />
    <div className="min-w-0 flex-1">{children}</div>
    {action}
  </div>
);

export default Notice;

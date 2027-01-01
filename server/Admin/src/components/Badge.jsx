import Icon from './Icon';

const TONES = {
  good: 'bg-accent-soft text-accent-ink',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-danger-soft text-danger',
  plain: 'bg-brand-soft text-ink',
};

const Badge = ({ tone = 'plain', icon, label }) => (
  <span className={`chip ${TONES[tone]}`}>
    {icon && <Icon name={icon} />}
    {label}
  </span>
);

export default Badge;

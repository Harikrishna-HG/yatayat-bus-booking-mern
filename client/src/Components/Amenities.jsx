import Icon from './Icon';

const ICONS = [
  [/wi-?fi|internet/i, 'wifi'], [/\bac\b|air/i, 'snowflake'], [/charg|plug|usb|power/i, 'plug'],
  [/water/i, 'bottle-water'], [/tv|movie|film|music/i, 'film'], [/toilet|washroom/i, 'toilet'],
];

const Amenities = ({ items }) =>
  items.length > 0 && (
    <ul aria-label="On board" className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className="chip bg-brand-soft text-ink">
          <Icon name={ICONS.find(([pattern]) => pattern.test(item))?.[1] ?? 'check'} />
          {item}
        </li>
      ))}
    </ul>
  );

export default Amenities;

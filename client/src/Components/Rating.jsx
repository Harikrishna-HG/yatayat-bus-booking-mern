import Icon from './Icon';

const Rating = ({ rating, count }) =>
  count > 0 ? (
    <span className="inline-flex items-center gap-1 text-sm font-semibold">
      <Icon name="star" className="text-amber-500" />
      <span>{rating.toFixed(1)}<span className="sr-only"> out of 5</span></span>
      <span className="font-normal text-muted">({count})</span>
    </span>
  ) : (
    <span className="text-sm text-muted">No reviews yet</span>
  );

export default Rating;

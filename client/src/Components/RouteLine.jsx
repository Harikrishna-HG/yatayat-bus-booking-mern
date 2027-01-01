import { daysLater, duration, minutesBetween, nepalTime } from '../format';

// Departure and arrival joined by a line, the way a route looks on a map.
const RouteLine = ({ from, to, time, departureAt, arrivalAt }) => {
  const extraDays = arrivalAt ? daysLater(departureAt, arrivalAt) : 0;
  return (
    <div className="flex items-start gap-3">
      <div>
        <p className="text-2xl font-bold tabular-nums leading-none">{time}</p>
        <p className="mt-1.5 text-sm text-muted">{from}</p>
      </div>
      <div className="mt-0.5 min-w-[4rem] flex-1 text-center text-xs text-muted">
        <span className="flex items-center" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-link" />
          <span className="h-0.5 flex-1 bg-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-accent" />
        </span>
        <span className="mt-1 block">{arrivalAt ? duration(minutesBetween(departureAt, arrivalAt)) : 'Time not given'}</span>
      </div>
      <div className="text-right">
        <p className="text-2xl font-bold tabular-nums leading-none">
          {arrivalAt ? nepalTime(arrivalAt) : '--:--'}
          {extraDays > 0 && <sup className="ml-1 text-xs font-semibold text-muted">+{extraDays}<span className="sr-only"> day later</span></sup>}
        </p>
        <p className="mt-1.5 text-sm text-muted">{to}</p>
      </div>
    </div>
  );
};

export default RouteLine;

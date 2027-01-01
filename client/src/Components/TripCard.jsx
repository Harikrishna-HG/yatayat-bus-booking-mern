import { Link } from 'react-router-dom';
import { plural, rupees } from '../format';
import Amenities from './Amenities';
import Icon from './Icon';
import Rating from './Rating';
import RouteLine from './RouteLine';

const TripCard = ({ trip, passengers }) => {
  const { bus, operator } = trip;
  return (
    <article className="card grid grid-cols-1 gap-5 p-5 transition-shadow duration-300 hover:shadow-lift md:grid-cols-[1fr_auto] md:gap-10">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h2 className="text-lg">{bus?.name || bus?.busnumber || 'Bus'}</h2>
          <span className="text-sm text-muted">{[operator?.name, bus?.category, bus?.bustype].filter(Boolean).join(', ')}</span>
          {bus && <Rating rating={bus.rating ?? 0} count={bus.ratingCount ?? 0} />}
        </div>
        <RouteLine {...trip} />
        <Amenities items={trip.amenities} />
      </div>
      <div className="flex items-end justify-between gap-4 border-t border-dashed border-line pt-4 md:flex-col md:items-end md:justify-center md:border-l md:border-t-0 md:pl-8 md:pt-0">
        <div className="md:text-right">
          <p className="text-2xl font-bold">{rupees(trip.price)}</p>
          <p className={`mt-1 flex items-center gap-1.5 text-sm ${trip.availableSeats <= 5 ? 'font-semibold text-warn' : 'text-muted'}`}>
            <Icon name="couch" />
            {plural(trip.availableSeats, 'seat')} left
          </p>
        </div>
        <Link
          to={`/trips/${trip._id}?passengers=${passengers}`} className="btn-primary"
          aria-label={`Choose seats, ${bus?.name || bus?.busnumber || 'bus'} at ${trip.time}`}
        >
          Choose seats
        </Link>
      </div>
    </article>
  );
};

export default TripCard;

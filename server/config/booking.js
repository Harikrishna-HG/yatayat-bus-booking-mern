// Booking rules in one place.
module.exports = {
  // Trip dates and times are Nepal time. Nepal has no daylight saving, so the offset is fixed.
  TIME_ZONE_OFFSET: '+05:45',
  // Most seats one customer can hold on one trip.
  MAX_SEATS_PER_TRIP: 6,
};

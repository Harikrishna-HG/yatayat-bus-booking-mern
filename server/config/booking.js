// Booking rules in one place.
module.exports = {
  // Trip dates and times are Nepal time. Nepal has no daylight saving, so the offset is fixed.
  TIME_ZONE_OFFSET: '+05:45',
  // A hard limit. The platform settings can only make it smaller.
  MAX_SEATS_PER_TRIP: 10,
  // Most trips one "repeat this trip" request can create.
  MAX_REPEAT_DAYS: 62,
};

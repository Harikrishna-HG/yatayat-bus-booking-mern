const mongoose = require('mongoose');
const Bus = require('../models/bus-model');
const Route = require('../models/route-model');
const Trip = require('../models/trip-model');
const HttpError = require('../utils/http-error');
const { buildLayout } = require('../utils/seat-layout');
const { isReserved } = require('./booking-service');
const { TIME_ZONE_OFFSET, MAX_REPEAT_DAYS } = require('../config/booking');

const DUPLICATE_KEY = 11000;
const DAY = 24 * 60 * 60 * 1000;
const { trusted } = mongoose;

const departureOf = (date, time) => new Date(`${date}T${time}:00${TIME_ZONE_OFFSET}`);

const overlapFilter = (trip) => ({
  bus: trip.bus,
  status: 'scheduled',
  ...(trip._id && { _id: trusted({ $ne: trip._id }) }),
  ...(trip.arrivalAt
    ? {
        departureAt: trusted({ $lt: trip.arrivalAt }),
        $or: [
          { arrivalAt: trusted({ $gt: trip.departureAt }) },
          { arrivalAt: null, departureAt: trusted({ $gte: trip.departureAt }) },
        ],
      }
    : {
        // The travel time is unknown, so only the moment of departure can be checked.
        departureAt: trusted({ $lte: trip.departureAt }),
        $or: [{ arrivalAt: trusted({ $gt: trip.departureAt }) }, { departureAt: trip.departureAt }],
      }),
});

const busyError = () => new HttpError(409, 'This bus already has a trip at that time');

const saveTrip = async (fields) => {
  if (await Trip.exists(overlapFilter(fields))) throw busyError();
  let trip;
  try {
    trip = await Trip.create(fields);
  } catch (error) {
    if (error.code === DUPLICATE_KEY) throw busyError();
    throw error;
  }
  // Another overlapping trip may have been added between the check and the save.
  if (await Trip.exists(overlapFilter(trip))) {
    await Trip.deleteOne({ _id: trip._id, 'reservations.0': trusted({ $exists: false }) });
    throw busyError();
  }
  return trip;
};

// Every date from the first one to `until` that falls on one of the chosen weekdays (0 = Sunday).
const repeatDates = (first, { until, days }) => {
  const dates = [];
  const end = Date.parse(until);
  for (let time = Date.parse(first); time <= end && dates.length <= MAX_REPEAT_DAYS; time += DAY) {
    const day = new Date(time);
    if (days.includes(day.getUTCDay())) dates.push(day.toISOString().slice(0, 10));
  }
  if (dates.length === 0) throw new HttpError(422, 'No date matches these days');
  if (dates.length > MAX_REPEAT_DAYS) throw new HttpError(422, `At most ${MAX_REPEAT_DAYS} trips can be added at once`);
  return dates;
};

// Returns one trip, or { created, skipped } when the trip repeats.
const addTrips = async ({ busId, routeId, date, time, price, durationMinutes, boardingPoints, repeat }, scope) => {
  const [bus, route] = await Promise.all([Bus.findOne({ _id: busId, ...scope }), Route.findById(routeId)]);
  if (!bus) throw new HttpError(404, 'Bus not found');
  if (!route) throw new HttpError(404, 'Route not found');
  if (bus.status !== 'active') throw new HttpError(409, 'This bus is not in service');
  if (route.status !== 'active') throw new HttpError(409, 'This route is not in use');
  if (bus.seats < 1) throw new HttpError(422, 'This bus has no seats');

  const minutes = durationMinutes ?? route.durationMinutes;
  const fieldsFor = (day) => {
    const departureAt = departureOf(day, time);
    if (departureAt <= new Date()) throw new HttpError(422, 'The departure must be in the future');
    return {
      bus: bus._id, route: route._id, operator: bus.operator, from: route.from, to: route.to,
      stops: route.stops, boardingPoints: boardingPoints ?? route.boardingPoints, amenities: bus.amenities,
      price, seats: bus.seats, layout: bus.layout, disabledSeats: bus.disabledSeats,
      date: day, time, departureAt,
      arrivalAt: minutes ? new Date(departureAt.getTime() + minutes * 60_000) : null,
    };
  };
  if (!repeat) return saveTrip(fieldsFor(date));

  const created = [];
  const skipped = [];
  for (const day of repeatDates(date, repeat)) {
    try {
      created.push(await saveTrip(fieldsFor(day)));
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      skipped.push({ date: day, reason: error.message });
    }
  }
  return { created, skipped };
};

// The fare can change at any time: existing bookings keep their own. The time can only change
// while nobody has a seat.
const updateTrip = async (id, { price, date, time, durationMinutes, boardingPoints }, scope) => {
  const trip = await Trip.findOne({ _id: id, ...scope });
  if (!trip) throw new HttpError(404, 'Trip not found');
  if (trip.status !== 'scheduled') throw new HttpError(409, 'This trip was cancelled');
  if (trip.departureAt <= new Date()) throw new HttpError(409, 'This trip has already left');

  const changes = { price, ...(boardingPoints && { boardingPoints }) };
  const departureAt = departureOf(date, time);
  const oldMinutes = trip.arrivalAt ? (trip.arrivalAt - trip.departureAt) / 60_000 : null;
  const minutes = durationMinutes ?? oldMinutes;
  const moves = departureAt.getTime() !== trip.departureAt.getTime() || minutes !== oldMinutes;
  if (moves) {
    if (departureAt <= new Date()) throw new HttpError(422, 'The departure must be in the future');
    Object.assign(changes, {
      date, time, departureAt, arrivalAt: minutes ? new Date(departureAt.getTime() + minutes * 60_000) : null,
    });
    if (await Trip.exists(overlapFilter({ ...changes, _id: trip._id, bus: trip.bus }))) throw busyError();
  }
  const updated = await Trip.findOneAndUpdate(
    { _id: id, status: 'scheduled', ...(moves && { 'reservations.0': trusted({ $exists: false }) }) },
    changes,
    { returnDocument: 'after' },
  );
  if (!updated) throw new HttpError(409, 'Passengers have booked this trip, so its time cannot change');
  return updated;
};

const layoutOf = (trip) => (trip.layout?.decks?.length ? trip.layout : buildLayout('2+2', trip.seats));

// What anyone may see: how many seats are free, but not who holds them.
const publicTrip = (trip) => {
  const reserved = new Set(trip.reservations.filter((r) => isReserved(r)).map(({ seat }) => seat));
  const disabled = (trip.disabledSeats ?? []).filter((seat) => !reserved.has(seat));
  return {
    _id: trip._id,
    bus: trip.bus,
    operator: trip.operator ?? null,
    from: trip.from,
    to: trip.to,
    stops: trip.stops ?? [],
    boardingPoints: trip.boardingPoints ?? [],
    amenities: trip.amenities ?? [],
    date: trip.date,
    time: trip.time,
    departureAt: trip.departureAt,
    arrivalAt: trip.arrivalAt ?? null,
    price: trip.price,
    seats: trip.seats,
    availableSeats: trip.seats - reserved.size - disabled.length,
    status: trip.status,
  };
};

// The same, with what the seat map needs.
const publicTripWithSeats = (trip) => {
  const active = trip.reservations.filter((r) => isReserved(r));
  const numbers = (list) => list.map(({ seat }) => seat).sort((a, b) => a - b);
  return {
    ...publicTrip(trip),
    takenSeats: numbers(active),
    heldSeats: numbers(active.filter((r) => r.heldUntil)),
    disabledSeats: trip.disabledSeats ?? [],
    layout: layoutOf(trip),
  };
};

module.exports = { addTrips, updateTrip, publicTrip, publicTripWithSeats };

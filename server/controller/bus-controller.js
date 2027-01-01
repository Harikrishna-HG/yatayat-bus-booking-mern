const mongoose = require('mongoose');
const Bus = require('../models/bus-model');
const Operator = require('../models/operator-model');
const Review = require('../models/review-model');
const Trip = require('../models/trip-model');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');
const { buildLayout, isComplete } = require('../utils/seat-layout');
const { parseQuery, contains } = require('../utils/query');
const sendPage = require('../utils/send-page');
const audit = require('../services/audit-service');
const { busFilterSchema } = require('../validators/bus-validator');

const { trusted } = mongoose;
const withOperator = { path: 'operator', select: 'name' };

// Function to handle GET requests
const getAllBuses = (req, res) => sendPage(req, res, Bus, {}, { sort: { _id: 1 } });

const getBus = async (req, res) => {
  const bus = await Bus.findById(idParam(req, 'Bus not found')).populate(withOperator).lean();
  if (!bus) throw new HttpError(404, 'Bus not found');
  res.json({ ...bus, layout: bus.layout?.decks?.length ? bus.layout : buildLayout('2+2', bus.seats) });
};

const getBusReviews = (req, res) =>
  sendPage(req, res, Review, { bus: idParam(req, 'Bus not found'), hidden: false }, {
    populate: [{ path: 'user', select: 'username' }],
    // The first name is enough for the public.
    map: ({ _id, rating, comment, createdAt, user }) => ({
      _id, rating, comment, createdAt, name: user?.username.split(' ')[0] ?? 'Passenger',
    }),
  });

const listManagedBuses = (req, res) => {
  const { search } = parseQuery(busFilterSchema, req.query);
  const text = search && trusted(contains(search));
  return sendPage(
    req, res, Bus,
    { ...req.scope, ...(text && { $or: [{ busnumber: text }, { name: text }] }) },
    { sort: { _id: 1 }, populate: [withOperator] },
  );
};

// Turns the validated form into what is stored.
const toBus = async ({ template, decks, operator, ...fields }, scope, existing) => {
  const bus = { ...fields };
  if (scope.operator) bus.operator = scope.operator;
  else if (operator !== undefined) {
    if (operator && !(await Operator.exists({ _id: operator }))) throw new HttpError(422, 'Choose a bus company');
    bus.operator = operator;
  }

  const wanted = template ?? existing?.layout?.template ?? '2+2';
  if (wanted === 'custom') {
    const newDecks = decks ?? existing?.layout?.decks.map(({ name, rows }) => ({ name, rows }));
    if (!newDecks || !isComplete(newDecks, bus.seats)) {
      throw new HttpError(422, 'Fill the input properly', `The layout must show every seat from 1 to ${bus.seats} once`);
    }
    bus.layout = { template: 'custom', decks: newDecks };
  } else {
    bus.layout = buildLayout(wanted, bus.seats);
  }

  const disabled = bus.disabledSeats ?? existing?.disabledSeats ?? [];
  bus.disabledSeats = [...new Set(disabled)].filter((seat) => seat <= bus.seats).sort((a, b) => a - b);
  return bus;
};

// Function to handle POST requests. The body has already been validated.
const addBus = async (req, res) => {
  const savedBus = await Bus.create(await toBus(req.body, req.scope));
  await audit(req, 'add', 'bus', savedBus._id, { busnumber: savedBus.busnumber });
  res.status(201).json(savedBus);
};

const updateBus = async (req, res) => {
  const filter = { _id: idParam(req, 'Bus not found'), ...req.scope };
  const existing = await Bus.findOne(filter);
  if (!existing) throw new HttpError(404, 'Bus not found');
  const bus = await Bus.findOneAndUpdate(filter, await toBus(req.body, req.scope, existing), {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!bus) throw new HttpError(404, 'Bus not found');
  await audit(req, 'edit', 'bus', bus._id, { busnumber: bus.busnumber, status: bus.status });
  res.json(bus);
};

const deleteBus = async (req, res) => {
  const filter = { _id: idParam(req, 'Bus not found'), ...req.scope };
  if (!(await Bus.exists(filter))) throw new HttpError(404, 'Bus not found');
  const inUse = await Trip.exists({
    bus: filter._id,
    status: 'scheduled',
    departureAt: mongoose.trusted({ $gt: new Date() }),
  });
  if (inUse) throw new HttpError(409, 'This bus has upcoming trips. Cancel them first.');
  const bus = await Bus.findOneAndDelete(filter);
  if (!bus) throw new HttpError(404, 'Bus not found');
  await audit(req, 'delete', 'bus', bus._id, { busnumber: bus.busnumber });
  res.json({ message: 'Bus deleted' });
};

module.exports = { getAllBuses, getBus, getBusReviews, listManagedBuses, addBus, updateBus, deleteBus };

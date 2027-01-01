const mongoose = require('mongoose');
const Route = require('../models/route-model');
const Trip = require('../models/trip-model');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');
const audit = require('../services/audit-service');

const { PLACE_COLLATION } = Route;
const DUPLICATE_KEY = 11000;

const listRoutes = async (req, res) => {
  res.json(await Route.find({}).collation(PLACE_COLLATION).sort({ from: 1, to: 1 }).limit(1000).lean());
};

// Places people can travel between right now, most booked first.
const listPopularRoutes = async (req, res) => {
  const routes = await Trip.aggregate([
    { $match: { status: 'scheduled', departureAt: { $gt: new Date() } } },
    {
      $group: {
        _id: { from: '$from', to: '$to' },
        trips: { $sum: 1 },
        lowestPrice: { $min: '$price' },
        nextDate: { $min: '$date' },
        reserved: { $sum: { $size: '$reservations' } },
      },
    },
    { $sort: { reserved: -1, trips: -1, _id: 1 } },
    { $limit: 6 },
  ]);
  res.json(routes.map(({ _id, trips, lowestPrice, nextDate }) => ({ ..._id, trips, lowestPrice, nextDate })));
};

const addRoute = async (req, res) => {
  const { from, to } = req.body;
  if (await Route.exists({ from, to }).collation(PLACE_COLLATION)) {
    throw new HttpError(409, 'This route already exists');
  }
  try {
    const route = await Route.create(req.body);
    await audit(req, 'add', 'route', route._id, { from, to });
    res.status(201).json(route);
  } catch (error) {
    if (error.code === DUPLICATE_KEY) throw new HttpError(409, 'This route already exists');
    throw error;
  }
};

// Trips that are already on sale keep the details they were created with.
const updateRoute = async (req, res) => {
  const { from, to } = req.body;
  try {
    const route = await Route.findByIdAndUpdate(idParam(req, 'Route not found'), req.body, { returnDocument: 'after' });
    if (!route) throw new HttpError(404, 'Route not found');
    await audit(req, 'edit', 'route', route._id, { from, to, status: route.status });
    res.json(route);
  } catch (error) {
    if (error.code === DUPLICATE_KEY) throw new HttpError(409, 'This route already exists');
    throw error;
  }
};

const deleteRoute = async (req, res) => {
  const id = idParam(req, 'Route not found');
  const inUse = await Trip.exists({
    route: id,
    status: 'scheduled',
    departureAt: mongoose.trusted({ $gt: new Date() }),
  });
  if (inUse) throw new HttpError(409, 'This route has upcoming trips. Cancel them first.');
  const route = await Route.findByIdAndDelete(id);
  if (!route) throw new HttpError(404, 'Route not found');
  await audit(req, 'delete', 'route', id, { from: route.from, to: route.to });
  res.json({ message: 'Route deleted' });
};

module.exports = { listRoutes, listPopularRoutes, addRoute, updateRoute, deleteRoute };

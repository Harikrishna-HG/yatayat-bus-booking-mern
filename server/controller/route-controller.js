const mongoose = require('mongoose');
const Route = require('../models/route-model');
const Trip = require('../models/trip-model');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');

const { PLACE_COLLATION } = Route;
const DUPLICATE_KEY = 11000;

const listRoutes = async (req, res) => {
  res.json(await Route.find({}).collation(PLACE_COLLATION).sort({ from: 1, to: 1 }).limit(1000).lean());
};

const addRoute = async (req, res) => {
  const { from, to } = req.body;
  if (await Route.exists({ from, to }).collation(PLACE_COLLATION)) {
    throw new HttpError(409, 'This route already exists');
  }
  try {
    res.status(201).json(await Route.create({ from, to }));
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
  if (!(await Route.findByIdAndDelete(id))) throw new HttpError(404, 'Route not found');
  res.json({ message: 'Route deleted' });
};

module.exports = { listRoutes, addRoute, deleteRoute };

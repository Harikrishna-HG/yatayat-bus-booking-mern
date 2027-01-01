const mongoose = require('mongoose');
const Bus = require('../models/bus-model');
const Trip = require('../models/trip-model');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');
const parsePage = require('../utils/paging');

// Function to handle GET requests
const getAllBuses = async (req, res) => {
  const { skip, limit } = parsePage(req.query);

  const [buses, total] = await Promise.all([
    Bus.find({})
      .sort({ _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Bus.estimatedDocumentCount(),
  ]);

  // The body stays a plain array. The total goes in a header.
  res.set('X-Total-Count', String(total)).json(buses);
};

// Function to handle POST requests. The body has already been validated.
const addBus = async (req, res) => {
  const savedBus = await Bus.create(req.body);
  res.status(201).json(savedBus);
};

const updateBus = async (req, res) => {
  const bus = await Bus.findByIdAndUpdate(idParam(req, 'Bus not found'), req.body, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!bus) throw new HttpError(404, 'Bus not found');
  res.json(bus);
};

const deleteBus = async (req, res) => {
  const id = idParam(req, 'Bus not found');
  const inUse = await Trip.exists({
    bus: id,
    status: 'scheduled',
    departureAt: mongoose.trusted({ $gt: new Date() }),
  });
  if (inUse) throw new HttpError(409, 'This bus has upcoming trips. Cancel them first.');
  if (!(await Bus.findByIdAndDelete(id))) throw new HttpError(404, 'Bus not found');
  res.json({ message: 'Bus deleted' });
};

module.exports = {
  getAllBuses,
  addBus,
  updateBus,
  deleteBus,
};

const mongoose = require('mongoose');
const Bus = require('../models/bus-model');
const HttpError = require('../utils/http-error');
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

// Returns undefined for an id that cannot exist, so callers answer 404 for both cases.
const busId = (req) => (mongoose.isValidObjectId(req.params.id) ? req.params.id : undefined);

const updateBus = async (req, res) => {
  const id = busId(req);
  const bus = id && (await Bus.findByIdAndUpdate(id, req.body, { returnDocument: 'after', runValidators: true }));
  if (!bus) throw new HttpError(404, 'Bus not found');
  res.json(bus);
};

const deleteBus = async (req, res) => {
  const id = busId(req);
  const bus = id && (await Bus.findByIdAndDelete(id));
  if (!bus) throw new HttpError(404, 'Bus not found');
  res.json({ message: 'Bus deleted' });
};

module.exports = {
  getAllBuses,
  addBus,
  updateBus,
  deleteBus,
};

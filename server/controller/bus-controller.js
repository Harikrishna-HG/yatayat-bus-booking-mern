const Bus = require('../models/bus-model');
const HttpError = require('../utils/http-error');
const { busListSchema } = require('../validators/bus-validator');

// Function to handle GET requests
const getAllBuses = async (req, res) => {
  const query = busListSchema.safeParse(req.query);
  if (!query.success) throw new HttpError(400, 'Invalid page or limit');
  const { page, limit } = query.data;

  const [buses, total] = await Promise.all([
    Bus.find({})
      .sort({ _id: 1 })
      .skip((page - 1) * limit)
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

module.exports = {
  getAllBuses,
  addBus,
};

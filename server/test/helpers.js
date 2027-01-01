// Set before the app is loaded. Tests never read .env, so they can never reach a real database.
Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://127.0.0.1:1/unused',
  JWT_SECRET_KEY: 'test-only-secret-that-is-long-enough-0123456789',
  CLIENT_URL: 'http://localhost:5173',
  ADMIN_URL: 'http://localhost:5174',
});

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const createApp = require('../app');
const { connectDb, disconnectDb } = require('../utils/db');
const { getConfig } = require('../config/env');
const Bus = require('../models/bus-model');
const Route = require('../models/route-model');
const User = require('../models/user-model');

let mongod;

const startDb = async () => {
  mongod = await MongoMemoryServer.create();
  await connectDb(mongod.getUri('yatayat-test'));
  for (const model of Object.values(mongoose.models)) await model.createIndexes();
};

const stopDb = async () => {
  await disconnectDb();
  await mongod?.stop();
};

// Points the payment code at a stand-in gateway that runs on this computer.
const useGateway = (url) => {
  Object.assign(getConfig().payments, {
    testUrl: url,
    esewa: { productCode: 'TESTCODE', secretKey: 'esewa-test-key' },
    khalti: { secretKey: 'khalti-test-key' },
  });
};

const clearDb = async () => {
  for (const collection of await mongoose.connection.db.collections()) await collection.deleteMany({});
};

const validUser = {
  username: 'Test Rider',
  email: 'rider@example.com',
  phone: '9800000000',
  password: 'correct-horse',
};

const validBus = {
  busnumber: 'BA 1 KHA 1234',
  bustype: 'AC',
  category: 'Deluxe',
  price: '500',
  contact: '9876543210',
  seats: '20',
};

// Returns an agent that keeps the session cookie.
const loginAs = async (app, { isAdmin = false, operator, ...overrides } = {}) => {
  const user = { ...validUser, ...overrides };
  await User.create({ ...user, isAdmin, operator });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: user.email, password: user.password }).expect(200);
  return agent;
};

// The next year, so the date is always in the future.
const TRIP_DATE = `${new Date().getUTCFullYear() + 1}-03-10`;

// Adds a bus with 10 seats, a route and a trip for Rs. 500.
const addTripAs = async (staff, changes = {}, busChanges = {}) => {
  const bus = await Bus.create({ ...validBus, seats: 10, ...busChanges });
  const route =
    (await Route.findOne({ from: 'Mahendranagar' })) ?? (await Route.create({ from: 'Mahendranagar', to: 'Kathmandu' }));
  const body = { busId: String(bus._id), routeId: String(route._id), date: TRIP_DATE, time: '07:30', price: '500', ...changes };
  return { bus, route, body, trip: (await staff.post('/api/trips').send(body).expect(201)).body };
};

const passenger = { passengerName: 'Asha', phone: '9800000000' };

const book = (agent, trip, seats, extra = {}) =>
  agent.post('/api/bookings').send({ tripId: trip._id, seats, ...passenger, ...extra });

module.exports = {
  TRIP_DATE, addTripAs, book, useGateway, createApp, startDb, stopDb, clearDb, validUser, validBus, loginAs, request, User };

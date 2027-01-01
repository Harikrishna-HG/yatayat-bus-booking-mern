// Starts the API with a throw-away database, a stand-in payment gateway and sample data, for the
// browser tests in /e2e and for trying things out. It never reads .env, so it cannot reach real data.
const PORTS = { api: Number(process.env.E2E_API_PORT ?? 5100), gateway: Number(process.env.E2E_GATEWAY_PORT ?? 5101) };
const CLIENT_URL = process.env.E2E_CLIENT_URL ?? 'http://localhost:5273';
const ADMIN_URL = process.env.E2E_ADMIN_URL ?? 'http://localhost:5274';
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const createApp = require('../app');
const { startSweeper, stopSweeper } = require('../jobs/sweeper');
const Bus = require('../models/bus-model');
const Operator = require('../models/operator-model');
const Route = require('../models/route-model');
const User = require('../models/user-model');
const { addTrips } = require('../services/trip-service');
const { connectDb, disconnectDb } = require('../utils/db');
const { buildLayout } = require('../utils/seat-layout');
const { startGateway } = require('./gateway-stub');
const { useGateway } = require('./helpers');

// After helpers.js, which sets the addresses used by the unit tests.
Object.assign(process.env, { CLIENT_URL, ADMIN_URL, RATE_LIMIT_API: '100000' });

const PASSWORD = 'correct-horse';

const addSampleData = async () => {
  const [red, blue] = await Operator.create([
    { name: 'Test Red Travels', phone: '9800000001' }, { name: 'Test Blue Yatayat', phone: '9800000002' },
  ]);
  await User.create([
    { username: 'Test Admin', email: 'admin@example.com', phone: '9800000010', password: PASSWORD, isAdmin: true },
    { username: 'Red Staff', email: 'red@example.com', phone: '9800000011', password: PASSWORD, operator: red._id },
    { username: 'Blue Staff', email: 'blue@example.com', phone: '9800000012', password: PASSWORD, operator: blue._id },
    { username: 'Second Admin', email: 'second-admin@example.com', phone: '9800000013', password: PASSWORD, isAdmin: true },
    ...['asha', 'bibek', 'chandra', 'dipa', 'esha'].map((name, index) => ({
      username: `${name[0].toUpperCase()}${name.slice(1)} Test`, email: `${name}@example.com`, phone: `980000002${index}`, password: PASSWORD,
    })),
  ]);
  const routes = await Route.create([
    { from: 'Kathmandu', to: 'Pokhara', stops: ['Mugling', 'Damauli'], boardingPoints: ['Kalanki', 'Gongabu bus park'], distanceKm: 200, durationMinutes: 420 },
    { from: 'Pokhara', to: 'Kathmandu', boardingPoints: ['Prithvi Chowk'], distanceKm: 200, durationMinutes: 420 },
    { from: 'Mahendranagar', to: 'Kathmandu', boardingPoints: ['Bus park'], distanceKm: 700, durationMinutes: 960 },
  ]);
  const bus = (fields, template) => ({ contact: 9800000000, layout: buildLayout(template, fields.seats), ...fields });
  const buses = await Bus.create([
    bus({ busnumber: 'BA 1 KHA 1001', name: 'Test Himal Deluxe', operator: red._id, bustype: 'Coach', category: 'Deluxe', price: 1200, seats: 30, amenities: ['WiFi', 'Charging', 'Water'] }, '2+2'),
    bus({ busnumber: 'BA 2 KHA 2002', name: 'Test Night Sleeper', operator: blue._id, bustype: 'Coach', category: 'Sleeper', price: 2100, seats: 18, amenities: ['AC', 'Blanket'] }, 'sleeper'),
    bus({ busnumber: 'GA 1 PA 3003', name: 'Test VIP Sofa', operator: red._id, bustype: 'Coach', category: 'VIP', price: 1800, seats: 21, disabledSeats: [21], amenities: ['AC', 'WiFi', 'TV'] }, '2+1'),
  ]);
  const start = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
  const until = new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 10);
  const everyDay = { until, days: [0, 1, 2, 3, 4, 5, 6] };
  const plans = [[0, 0, '07:00', 1200], [1, 0, '20:30', 2100], [2, 0, '13:15', 1800], [2, 1, '22:30', 1700], [0, 2, '16:00', 2500]];
  for (const [busIndex, routeIndex, time, price] of plans) {
    await addTrips({ busId: buses[busIndex]._id, routeId: routes[routeIndex]._id, date: start, time, price, repeat: everyDay }, {});
  }
};

const start = async () => {
  const mongod = await MongoMemoryServer.create();
  await connectDb(mongod.getUri('yatayat-e2e'));
  for (const model of Object.values(mongoose.models)) await model.createIndexes();
  await addSampleData();
  const gateway = await startGateway(PORTS.gateway);
  useGateway(gateway.url);
  const server = createApp().listen(PORTS.api, () => console.info(`Test stack ready on port ${PORTS.api}`));
  startSweeper();

  const stop = async () => {
    server.close();
    server.closeAllConnections();
    await stopSweeper();
    await gateway.close();
    await disconnectDb();
    await mongod.stop();
    process.exit(0);
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
};

start().catch((error) => {
  console.error(error);
  process.exit(1);
});

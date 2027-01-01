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
const loginAs = async (app, { isAdmin = false, ...overrides } = {}) => {
  const user = { ...validUser, ...overrides };
  await User.create({ ...user, isAdmin });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: user.email, password: user.password }).expect(200);
  return agent;
};

module.exports = { createApp, startDb, stopDb, clearDb, validUser, validBus, loginAs, request, User };

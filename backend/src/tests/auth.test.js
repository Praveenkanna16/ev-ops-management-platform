require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const createApp = require('../app');
const User = require('../models/User');
const Dealer = require('../models/Dealer');
const Vehicle = require('../models/Vehicle');

const app = createApp();

describe('Auth & RBAC', () => {
  let adminToken;
  let dealerToken;
  let dealerId;
  let vehicleId;

  beforeAll(async () => {
    const uri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/voltpulse_test';
    await mongoose.connect(uri);
    await Promise.all([
      User.deleteMany({}),
      Dealer.deleteMany({}),
      Vehicle.deleteMany({}),
    ]);

    const dealer = await Dealer.create({
      code: 'TST-01',
      name: 'Test Dealer',
      region: 'South',
      city: 'Chennai',
      state: 'TN',
      category: 'gold',
      monthlyTarget: 10,
      monthlySales: 5,
    });
    dealerId = dealer._id;

    await User.create({
      name: 'Admin',
      email: 'admin@test.com',
      password: 'Password123!',
      role: 'admin',
    });

    await User.create({
      name: 'Dealer User',
      email: 'dealer@test.com',
      password: 'Password123!',
      role: 'dealer',
      region: 'South',
      dealer: dealerId,
    });

    const vehicle = await Vehicle.create({
      vin: 'TESTVIN0001',
      productLine: 'Montra',
      model: 'Montra Super',
      dealer: dealerId,
      region: 'South',
      customerName: 'Test Customer',
      deliveredAt: new Date('2025-01-01'),
      warrantyExpiresAt: new Date('2027-01-01'),
      latestSoh: 92,
    });
    vehicleId = vehicle._id;
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  test('login returns JWT for valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'Password123!' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    adminToken = res.body.token;
  });

  test('rejects bad password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  test('dealer token scopes vehicles to own dealership', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'dealer@test.com', password: 'Password123!' });
    dealerToken = login.body.token;

    const res = await request(app)
      .get('/api/vehicles')
      .set('Authorization', `Bearer ${dealerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].vin).toBe('TESTVIN0001');
  });

  test('unauthenticated request is rejected', async () => {
    const res = await request(app).get('/api/dealers');
    expect(res.status).toBe(401);
  });

  test('creates service ticket with auth', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${dealerToken}`)
      .send({
        vehicleId,
        title: 'Test battery issue',
        description: 'Unit test ticket',
        priority: 'high',
        category: 'battery',
      });
    expect(res.status).toBe(201);
    expect(res.body.ticketId).toMatch(/^ST-/);
    expect(res.body.priority).toBe('high');
  });

  test('Ask VoltPulse uses whitelisted tool only', async () => {
    const res = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ question: 'Which dealers are behind on target?' });
    expect(res.status).toBe(200);
    expect(res.body.validation.toolWhitelisted).toBe(true);
    expect(res.body.validation.rawQueryExecuted).toBe(false);
    expect(res.body.availableTools).toContain('dealers_behind_target');
  });
});

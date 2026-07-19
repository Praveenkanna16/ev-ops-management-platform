/**
 * Seed generator for VoltPulse.
 * Telemetry is SIMULATED — be upfront about this in interviews.
 * Real Montra vehicles ship with telematics; we generate realistic SoH
 * degradation curves so dashboards and AI tools have something to query.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Dealer = require('../models/Dealer');
const Vehicle = require('../models/Vehicle');
const TelemetryReading = require('../models/TelemetryReading');
const ServiceTicket = require('../models/ServiceTicket');
const WarrantyClaim = require('../models/WarrantyClaim');
const AIDigest = require('../models/AIDigest');
const { MODELS, PRODUCT_LINES } = require('../models/Vehicle');
const { REGIONS } = require('../models/Dealer');

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));

const DEALER_DEFS = [
  { code: 'CHN-01', name: 'Montra Ambattur Motors', region: 'South', city: 'Chennai', state: 'TN', category: 'platinum', lines: ['Montra', 'Rhino'] },
  { code: 'CBE-02', name: 'Kongu EV Hub', region: 'South', city: 'Coimbatore', state: 'TN', category: 'gold', lines: ['Montra'] },
  { code: 'BLR-03', name: 'Garden City Electrics', region: 'South', city: 'Bengaluru', state: 'KA', category: 'platinum', lines: ['Montra', 'Cellestial'] },
  { code: 'HYD-04', name: 'Deccan Clean Drive', region: 'South', city: 'Hyderabad', state: 'TS', category: 'gold', lines: ['Montra'] },
  { code: 'MUM-05', name: 'Western Fleet Partners', region: 'West', city: 'Mumbai', state: 'MH', category: 'platinum', lines: ['Montra', 'Rhino'] },
  { code: 'PUN-06', name: 'Pune Agri Electrics', region: 'West', city: 'Pune', state: 'MH', category: 'gold', lines: ['Cellestial', 'Montra'] },
  { code: 'AHM-07', name: 'Gujarat Rhino Centre', region: 'West', city: 'Ahmedabad', state: 'GJ', category: 'silver', lines: ['Rhino'] },
  { code: 'DEL-08', name: 'NCR Mobility Desk', region: 'North', city: 'New Delhi', state: 'DL', category: 'platinum', lines: ['Montra', 'Rhino'] },
  { code: 'JAI-09', name: 'Rajasthan Volt Dealers', region: 'North', city: 'Jaipur', state: 'RJ', category: 'authorized', lines: ['Montra'] },
  { code: 'LKO-10', name: 'Awadh Electric Point', region: 'North', city: 'Lucknow', state: 'UP', category: 'silver', lines: ['Montra'] },
  { code: 'KOL-11', name: 'East Bay EV Services', region: 'East', city: 'Kolkata', state: 'WB', category: 'gold', lines: ['Montra'] },
  { code: 'BBSR-12', name: 'Odisha Clean Wheels', region: 'East', city: 'Bhubaneswar', state: 'OD', category: 'authorized', lines: ['Montra'] },
  { code: 'IND-13', name: 'Central Fleet Solutions', region: 'Central', city: 'Indore', state: 'MP', category: 'gold', lines: ['Rhino', 'Montra'] },
  { code: 'NGP-14', name: 'Vidarbha Montra Hub', region: 'Central', city: 'Nagpur', state: 'MH', category: 'silver', lines: ['Montra'] },
];

const FLEETS = [
  { name: 'UltraTech Cement', type: 'enterprise', line: 'Rhino' },
  { name: 'BlueDart Logistics', type: 'fleet', line: 'Montra' },
  { name: 'Tamil Nadu Agri Co-op', type: 'fleet', line: 'Cellestial' },
  { name: 'Mahindra Logistics Pilot', type: 'fleet', line: 'Rhino' },
];

const FAULTS = ['BMS_TEMP_HIGH', 'SOC_DRIFT', 'CHARGER_COMMS', 'MOTOR_OVERHEAT', 'GPS_LOST', null, null, null];

async function seed() {
  await connectDB();
  console.log('Clearing existing VoltPulse data...');
  await Promise.all([
    User.deleteMany({}),
    Dealer.deleteMany({}),
    Vehicle.deleteMany({}),
    TelemetryReading.deleteMany({}),
    ServiceTicket.deleteMany({}),
    WarrantyClaim.deleteMany({}),
    AIDigest.deleteMany({}),
  ]);

  const dealers = await Dealer.insertMany(
    DEALER_DEFS.map((d) => ({
      ...d,
      productLines: d.lines,
      monthlyTarget: randInt(12, 40),
      monthlySales: randInt(6, 42),
      slaCompliancePct: randInt(72, 99),
      openTickets: 0,
      contactName: `${d.city} Ops Lead`,
      contactPhone: `9${randInt(100000000, 999999999)}`,
    }))
  );

  const admin = await User.create({
    name: 'Asha Krishnan',
    email: 'admin@voltpulse.in',
    password: 'Password123!',
    role: 'admin',
    region: 'South',
  });

  const rmSouth = await User.create({
    name: 'Vikram Nair',
    email: 'rm.south@voltpulse.in',
    password: 'Password123!',
    role: 'regional_manager',
    region: 'South',
  });

  const chennai = dealers.find((d) => d.code === 'CHN-01');
  const dealerUser = await User.create({
    name: 'Priya Selvan',
    email: 'dealer.chennai@voltpulse.in',
    password: 'Password123!',
    role: 'dealer',
    region: 'South',
    dealer: chennai._id,
  });

  const techUser = await User.create({
    name: 'Arjun Kumar',
    email: 'tech.chennai@voltpulse.in',
    password: 'Password123!',
    role: 'technician',
    region: 'South',
    dealer: chennai._id,
  });

  // Extra regional managers
  await User.create({
    name: 'Neha Sharma',
    email: 'rm.west@voltpulse.in',
    password: 'Password123!',
    role: 'regional_manager',
    region: 'West',
  });

  const vehicles = [];
  let vinSeq = 1000;

  for (const dealer of dealers) {
    const count = randInt(8, 16);
    for (let i = 0; i < count; i += 1) {
      const productLine = pick(dealer.productLines);
      const model = pick(MODELS[productLine]);
      const isFleet = Math.random() < 0.25;
      const fleet = isFleet ? FLEETS.find((f) => f.line === productLine) || pick(FLEETS) : null;
      const deliveredAt = new Date(Date.now() - randInt(30, 700) * 24 * 60 * 60 * 1000);
      const warrantyExpiresAt = new Date(deliveredAt);
      warrantyExpiresAt.setFullYear(warrantyExpiresAt.getFullYear() + 2);
      const amcExpiresAt = new Date(deliveredAt);
      amcExpiresAt.setFullYear(amcExpiresAt.getFullYear() + 3);

      const ageMonths = Math.max(1, (Date.now() - deliveredAt.getTime()) / (30 * 24 * 60 * 60 * 1000));
      const baseSoh = Math.max(68, 100 - ageMonths * rand(0.4, 1.1) - (Math.random() < 0.1 ? rand(5, 12) : 0));
      const cycles = Math.round(ageMonths * rand(8, 22));

      vehicles.push({
        vin: `TIC${productLine.slice(0, 1)}${vinSeq++}${dealer.code.replace('-', '')}`,
        productLine,
        model,
        dealer: dealer._id,
        region: dealer.region,
        customerName: fleet ? fleet.name : pick(['Ramesh Transport', 'Lakshmi Auto', 'City Cartage', 'Green Haul', 'Suresh Tours']),
        customerType: fleet ? fleet.type : 'individual',
        fleetAccount: fleet ? fleet.name : undefined,
        deliveredAt,
        warrantyExpiresAt,
        amcExpiresAt,
        extendedWarranty: Math.random() < 0.35,
        batteryCapacityKwh: productLine === 'Rhino' ? 175 : productLine === 'Cellestial' ? 28 : 10,
        ratedRangeKm: productLine === 'Rhino' ? 250 : productLine === 'Cellestial' ? 80 : 197,
        status: pick(['active', 'active', 'active', 'in_service', 'warranty_hold']),
        latestSoh: Math.round(baseSoh * 10) / 10,
        latestRangeKm: Math.round((productLine === 'Rhino' ? 250 : productLine === 'Cellestial' ? 80 : 197) * (baseSoh / 100)),
        chargeCycles: cycles,
        lastTelemetryAt: new Date(),
        _seedSoh: baseSoh,
      });
    }
  }

  const createdVehicles = await Vehicle.insertMany(
    vehicles.map(({ _seedSoh, ...rest }) => rest)
  );

  // Simulated telemetry history (last 12 weekly points)
  const telemetryDocs = [];
  createdVehicles.forEach((v, idx) => {
    const seedSoh = vehicles[idx]._seedSoh;
    for (let w = 11; w >= 0; w -= 1) {
      const recordedAt = new Date(Date.now() - w * 7 * 24 * 60 * 60 * 1000);
      const drift = (11 - w) * rand(0.05, 0.25);
      const soh = Math.max(60, Math.min(100, seedSoh + drift - (11 - w) * 0.15));
      telemetryDocs.push({
        vehicle: v._id,
        vin: v.vin,
        recordedAt,
        batterySoh: Math.round(soh * 10) / 10,
        stateOfCharge: randInt(20, 95),
        estimatedRangeKm: Math.round(v.ratedRangeKm * (soh / 100) * rand(0.9, 1.05)),
        chargeCycles: Math.max(0, v.chargeCycles - w * randInt(1, 3)),
        odometerKm: randInt(2000, 80000),
        ambientTempC: randInt(24, 40),
        faultCodes: [pick(FAULTS)].filter(Boolean),
        locationCity: pick(['Chennai', 'Mumbai', 'Delhi', 'Pune', 'Hyderabad', 'Indore']),
      });
    }
  });
  await TelemetryReading.insertMany(telemetryDocs);

  // Service tickets
  const ticketStatuses = ['open', 'assigned', 'in_progress', 'waiting_parts', 'resolved', 'closed'];
  const tickets = [];
  for (let i = 0; i < 60; i += 1) {
    const vehicle = pick(createdVehicles);
    const priority = pick(['low', 'medium', 'high', 'critical']);
    const status = pick(ticketStatuses);
    const createdAt = new Date(Date.now() - randInt(1, 40) * 24 * 60 * 60 * 1000);
    const hours = { critical: 8, high: 24, medium: 48, low: 72 }[priority];
    const slaDueAt = new Date(createdAt.getTime() + hours * 60 * 60 * 1000);
    const resolved =
      ['resolved', 'closed'].includes(status)
        ? new Date(createdAt.getTime() + randInt(4, 96) * 60 * 60 * 1000)
        : undefined;

    tickets.push({
      ticketId: `ST-${String(i + 1).padStart(5, '0')}`,
      vehicle: vehicle._id,
      vin: vehicle.vin,
      dealer: vehicle.dealer,
      region: vehicle.region,
      productLine: vehicle.productLine,
      title: pick([
        'Battery SoH drop reported',
        'Telematics unit offline',
        'Charging port fault',
        'Motor controller warning',
        'AMC scheduled service',
        'Roadside assistance follow-up',
      ]),
      description: 'Seeded service case for VoltPulse demo. Validate against warranty/AMC windows.',
      category: pick(['battery', 'telematics', 'charging', 'motor', 'software', 'other']),
      priority,
      status,
      createdBy: admin._id,
      assignedTo: Math.random() > 0.4 ? techUser._id : undefined,
      slaDueAt,
      resolvedAt: resolved,
      createdAt,
      updatedAt: createdAt,
    });
  }
  await ServiceTicket.insertMany(tickets);

  // Refresh open ticket counts on dealers
  for (const dealer of dealers) {
    const openTickets = await ServiceTicket.countDocuments({
      dealer: dealer._id,
      status: { $nin: ['resolved', 'closed'] },
    });
    await Dealer.findByIdAndUpdate(dealer._id, { openTickets });
  }

  const claims = [];
  for (let i = 0; i < 25; i += 1) {
    const vehicle = pick(createdVehicles.filter((v) => v.latestSoh < 92));
    claims.push({
      claimId: `WC-${String(i + 1).padStart(5, '0')}`,
      vehicle: vehicle._id,
      vin: vehicle.vin,
      dealer: vehicle.dealer,
      region: vehicle.region,
      productLine: vehicle.productLine,
      issueSummary: pick([
        'Premature battery capacity loss under warranty',
        'BMS module replacement',
        'Motor inverter failure within warranty window',
        'Charger harness damage — disputed',
      ]),
      claimAmount: randInt(15000, 280000),
      status: pick(['submitted', 'under_review', 'approved', 'rejected', 'paid']),
      submittedBy: dealerUser._id,
    });
  }
  await WarrantyClaim.insertMany(claims);

  const weekEnd = new Date();
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);
  await AIDigest.create({
    scopeType: 'region',
    scopeId: 'South',
    scopeLabel: 'South region',
    weekStart,
    weekEnd,
    content:
      'DRAFT weekly digest — South region\n• Focus SLA breaches on Montra Ambattur Motors\n• UltraTech Rhino units show healthy SoH; continue fleet QBR prep\n• Human review required before circulation',
    metricsSnapshot: {
      openTickets: 12,
      slaBreaches: 3,
      avgSoh: 88.4,
      salesVsTarget: 92,
      pendingClaims: 5,
    },
    status: 'draft',
  });

  console.log('\nVoltPulse seed complete.\n');
  console.log('Demo logins (password: Password123!):');
  console.log('  admin@voltpulse.in          — admin');
  console.log('  rm.south@voltpulse.in       — regional_manager (South)');
  console.log('  dealer.chennai@voltpulse.in — dealer (Ambattur)');
  console.log('  tech.chennai@voltpulse.in   — technician');
  console.log(`\nDealers: ${dealers.length} | Vehicles: ${createdVehicles.length} | Telemetry points: ${telemetryDocs.length}`);
  console.log('Note: TelemetryReading data is SIMULATED via this seed generator.\n');

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});

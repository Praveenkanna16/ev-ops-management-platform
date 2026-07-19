const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const errorHandler = require('./middleware/errorHandler');
const { uploadsDir } = require('./services/uploadService');

const authRoutes = require('./routes/authRoutes');
const dealerRoutes = require('./routes/dealerRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const claimRoutes = require('./routes/claimRoutes');
const aiRoutes = require('./routes/aiRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const createApp = () => {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: (process.env.CLIENT_URL || 'http://localhost:5173')
        .split(',')
        .map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan(process.env.NODE_ENV === 'test' ? 'tiny' : 'dev'));
  app.use('/uploads', express.static(uploadsDir));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      product: 'VoltPulse',
      company: 'TI Clean Mobility',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dealers', dealerRoutes);
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/tickets', ticketRoutes);
  app.use('/api/claims', claimRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  app.use(errorHandler);
  return app;
};

module.exports = createApp;

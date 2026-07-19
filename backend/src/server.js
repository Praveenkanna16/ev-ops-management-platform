require('dotenv').config();
const createApp = require('./app');
const connectDB = require('./config/db');

const start = async () => {
  await connectDB();
  const app = createApp();
  const port = process.env.PORT || 5001;
  app.listen(port, () => {
    console.log(`VoltPulse API listening on http://localhost:${port}`);
  });
};

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});

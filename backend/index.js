// backend/index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const salesRoutes = require('./routes/sales');
const workorderRoutes = require('./routes/workorder');
const workorderRouting = require('./routes/workorderrouting');

// optional: protek semua API selain /api/auth
const simpleAuth = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(
  cors({
    origin: 'http://localhost:3000',
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

// Auth dulu
app.use('/api/auth', authRoutes);

// Protek API data (kalau lu mau strict)
app.use(simpleAuth);

app.use('/api/dashboard', dashboardRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/workorder', workorderRoutes);
app.use('/api/workorderrouting', workorderRouting);

app.get('/', (req, res) => {
  res.json({
    message: 'API Data Warehouse fact_adv berjalan',
    menu: {
      auth: ['/api/auth/login', '/api/auth/logout', '/api/auth/me'],
      dashboard: '/api/dashboard/overview',
      sales: [
        '/api/sales/growth-margin',
        '/api/sales/territory-growth',
        '/api/sales/salesperson-performance',
        '/api/sales/loyal-customers',
        '/api/sales/margin-by-product',
      ],
      workorder: ['/api/workorder/scrap-summary'],
      workorderrouting: [
        '/api/workorderrouting/top-cards', 
        '/api/workorderrouting/variance-by-location',
        '/api/workorderrouting/variance-by-location/detail',
        '/api/workorderrouting/resource-efficiency',
        '/api/workorderrouting/performance-table',
        '/api/workorderrouting/operation-delay', 
        '/api/workorderrouting/location-cost-share', 
        '/api/workorderrouting/sequence-cost-flow', 
        '/api/workorderrouting/location-efficiency-profile',
      ],
    },
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
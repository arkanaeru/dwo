// index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const dashboardRoutes = require('./routes/dashboard');
const salesRoutes = require('./routes/sales');
const workorderRoutes = require('./routes/workorder');
const routingRoutes = require('./routes/workorderrouting');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.use('/api/dashboard', dashboardRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/workorder', workorderRoutes);
app.use('/api/workorderrouting', routingRoutes);

app.get('/', (req, res) => {
  res.json({
    message: 'API Data Warehouse fact_adv berjalan',
    menu: {
      dashboard: '/api/dashboard/overview',
      sales: [
        '/api/sales/growth-margin',
        '/api/sales/territory-growth',
        '/api/sales/salesperson-performance',
        '/api/sales/loyal-customers',
        '/api/sales/margin-by-product'
      ],
      workorder: ['/api/workorder/scrap-summary'],
      workorderrouting: ['/api/workorderrouting/cost-by-location']
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

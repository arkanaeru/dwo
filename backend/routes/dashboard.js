// routes/dashboard.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/dashboard/overview
router.get('/overview', async (req, res) => {
  try {
    const [
      [salesKpi],
      [marginKpi],
      [prodKpi]
    ] = await Promise.all([
      db.query(`
        SELECT
          SUM(fs.LineRevenue)              AS totalRevenue,
          COUNT(DISTINCT fs.SalesOrderID)  AS totalOrders,
          COUNT(DISTINCT fs.CustomerKey)   AS totalCustomers
        FROM factsales fs
      `),
      db.query(`
        SELECT
          SUM(fs.LineRevenue)                               AS revenue,
          SUM(dp.StandardCost * fs.OrderQty)                AS cost,
          SUM(fs.LineRevenue - dp.StandardCost*fs.OrderQty) AS margin
        FROM factsales fs
        JOIN dimproduct dp ON fs.ProductKey = dp.ProductKey
      `),
      db.query(`
        SELECT
          SUM(fw.ScrappedQty) AS totalScrapQty
        FROM factworkorder fw
      `)
    ]);

    res.json({
      sales: salesKpi[0] || {},
      margin: {
        revenue: marginKpi[0]?.revenue || 0,
        cost:    marginKpi[0]?.cost || 0,
        margin:  marginKpi[0]?.margin || 0
      },
      production: {
        totalScrapQty: prodKpi[0]?.totalScrapQty || 0
      }
    });
  } catch (err) {
    console.error('Error /dashboard/overview:', err);
    res.status(500).json({ error: err.message });
  }
});


module.exports = router;

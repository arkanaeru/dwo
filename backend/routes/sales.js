// routes/sales.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/sales/growth-margin?year=2013
router.get('/growth-margin', async (req, res) => {
  try {
    const year = req.query.year || 2013;

    const [rows] = await db.query(`
      SELECT
        d.Year                 AS year,
        d.Month                AS month,
        d.MonthName            AS monthName,
        SUM(fs.LineRevenue)    AS revenue,
        SUM(dp.StandardCost * fs.OrderQty) AS cost,
        SUM(fs.LineRevenue - dp.StandardCost * fs.OrderQty) AS margin
      FROM factsales fs
      JOIN dimdate d    ON fs.OrderDateKey = d.DateKey
      JOIN dimproduct dp ON fs.ProductKey   = dp.ProductKey
      WHERE d.Year = ?
      GROUP BY d.Year, d.Month, d.MonthName
      ORDER BY d.Month
    `, [year]);

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/growth-margin:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/sales/territory-growth
router.get('/territory-growth', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        st.TerritoryKey,
        st.Name           AS territoryName,
        d.Year            AS year,
        SUM(fs.LineRevenue) AS revenue
      FROM factsales fs
      JOIN dimsalesterritory st ON fs.TerritoryKey = st.TerritoryKey
      JOIN dimdate d            ON fs.OrderDateKey = d.DateKey
      GROUP BY st.TerritoryKey, st.Name, d.Year
      ORDER BY st.Name, d.Year
    `);

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/territory-growth:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/sales/salesperson-performance?limit=10
router.get('/salesperson-performance', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || '10', 10);

    const [rows] = await db.query(`
      SELECT
        sp.SalesPersonKey,
        sp.PersonName,
        st.Name           AS territoryName,
        SUM(fs.LineRevenue) AS revenue,
        SUM(fs.OrderQty)    AS totalQty
      FROM factsales fs
      JOIN dimsalesperson    sp ON fs.SalesPersonKey = sp.SalesPersonKey
      JOIN dimsalesterritory st ON fs.TerritoryKey   = st.TerritoryKey
      GROUP BY sp.SalesPersonKey, sp.PersonName, st.Name
      ORDER BY revenue DESC
      LIMIT ?
    `, [limit]);

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/salesperson-performance:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/sales/loyal-customers?minOrder=3&limit=20
router.get('/loyal-customers', async (req, res) => {
  try {
    const minOrder = parseInt(req.query.minOrder || '3', 10);
    const limit    = parseInt(req.query.limit || '20', 10);

    const [rows] = await db.query(`
      SELECT
        c.CustomerKey,
        c.CustomerName,
        COUNT(DISTINCT fs.SalesOrderID) AS orderCount,
        SUM(fs.LineRevenue)             AS totalRevenue
      FROM factsales fs
      JOIN dimcustomer c ON fs.CustomerKey = c.CustomerKey
      GROUP BY c.CustomerKey, c.CustomerName
      HAVING orderCount >= ?
      ORDER BY totalRevenue DESC
      LIMIT ?
    `, [minOrder, limit]);

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/loyal-customers:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/sales/margin-by-product?limit=20
router.get('/margin-by-product', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || '20', 10);

    const [rows] = await db.query(`
      SELECT
        p.ProductKey,
        p.ProductName,
        SUM(fs.LineRevenue)                         AS revenue,
        SUM(p.StandardCost * fs.OrderQty)           AS cost,
        SUM(fs.LineRevenue - p.StandardCost*fs.OrderQty) AS margin
      FROM factsales fs
      JOIN dimproduct p ON fs.ProductKey = p.ProductKey
      GROUP BY p.ProductKey, p.ProductName
      ORDER BY margin DESC
      LIMIT ?
    `, [limit]);

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/margin-by-product:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

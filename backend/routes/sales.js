// routes/sales.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// cek di log kalau file ini beneran ke-load
console.log('✅ sales routes loaded');

// Helper: batasi tahun di range 2011–2015
function normalizeYear(rawYear) {
  let year = parseInt(rawYear || '2011', 10);
  if (Number.isNaN(year)) year = 2011;
  if (year < 2011) year = 2011;
  if (year > 2015) year = 2015;
  return year;
}

/**
 * ===========================
 *  LIST TAHUN TERSEDIA
 * ===========================
 * GET /api/sales/years
 */
router.get('/years', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT DISTINCT d.Year AS year
      FROM factsales fs
      JOIN dimdate d ON fs.OrderDateKey = d.DateKey
      WHERE d.Year BETWEEN 2011 AND 2015
      ORDER BY year
    `);

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/years:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * ===========================
 *  KPI SUMMARY
 * ===========================
 */
router.get('/summary', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    console.log('[summary] year =', year);

    const [rows] = await db.query(
      `
      SELECT
        SUM(fs.LineRevenue)                                AS totalRevenue,
        SUM(fs.LineRevenue - dp.StandardCost*fs.OrderQty)  AS grossMargin,
        SUM(fs.OrderQty)                                   AS totalQty,
        COUNT(DISTINCT fs.SalesOrderID)                    AS orderCount
      FROM factsales fs
      JOIN dimdate d     ON fs.OrderDateKey = d.DateKey
      JOIN dimproduct dp ON fs.ProductKey   = dp.ProductKey
      WHERE d.Year = ?
    `,
      [year]
    );

    const data =
      rows[0] || {
        totalRevenue: 0,
        grossMargin: 0,
        totalQty: 0,
        orderCount: 0,
      };

    res.json(data);
  } catch (err) {
    console.error('Error /sales/summary:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * ===========================
 *  GROWTH & MARGIN (per Bulan)
 * ===========================
 */
router.get('/growth-margin', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    console.log('[growth-margin] year =', year);

    const [rows] = await db.query(
      `
      SELECT
        d.Year                                      AS year,
        d.Month                                     AS month,
        d.MonthName                                 AS monthName,
        SUM(fs.LineRevenue)                         AS revenue,
        SUM(dp.StandardCost * fs.OrderQty)          AS cost,
        SUM(fs.LineRevenue - dp.StandardCost*fs.OrderQty) AS margin,
        SUM(fs.OrderQty)                            AS totalQty,
        COUNT(DISTINCT fs.SalesOrderID)             AS orderCount
      FROM factsales fs
      JOIN dimdate d     ON fs.OrderDateKey = d.DateKey
      JOIN dimproduct dp ON fs.ProductKey   = dp.ProductKey
      WHERE d.Year = ?
      GROUP BY d.Year, d.Month, d.MonthName
      ORDER BY d.Month
    `,
      [year]
    );

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/growth-margin:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * ===========================
 *  PENJUALAN BERDASARKAN WILAYAH (AGREGAT)
 * ===========================
 * GET /api/sales/territory-growth?year=2013
 */
router.get('/territory-growth', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    console.log('[territory-growth] year =', year);

    const [rows] = await db.query(
      `
      SELECT
        st.TerritoryKey,
        st.Name           AS territoryName,
        SUM(fs.LineRevenue) AS revenue
      FROM factsales fs
      JOIN dimsalesterritory st ON fs.TerritoryKey = st.TerritoryKey
      JOIN dimdate d            ON fs.OrderDateKey = d.DateKey
      WHERE d.Year = ?
      GROUP BY st.TerritoryKey, st.Name
      ORDER BY revenue DESC
    `,
      [year]
    );

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/territory-growth:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * ===========================
 *  SALES PERSON PERFORMANCE
 * ===========================
 * GET /api/sales/salesperson-performance?year=2013&limit=10
 */
router.get('/salesperson-performance', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const limit = parseInt(req.query.limit || '10', 10);
    console.log('[salesperson-performance] year =', year, 'limit =', limit);

    const [rows] = await db.query(
      `
      SELECT
        sp.SalesPersonKey,
        sp.PersonName,
        st.Name             AS territoryName,
        SUM(fs.LineRevenue) AS revenue,
        SUM(fs.OrderQty)    AS totalQty
      FROM factsales fs
      JOIN dimsalesperson    sp ON fs.SalesPersonKey = sp.SalesPersonKey
      JOIN dimsalesterritory st ON fs.TerritoryKey   = st.TerritoryKey
      JOIN dimdate d            ON fs.OrderDateKey   = d.DateKey
      WHERE d.Year = ?
      GROUP BY sp.SalesPersonKey, sp.PersonName, st.Name
      ORDER BY revenue DESC
      LIMIT ?
    `,
      [year, limit]
    );

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/salesperson-performance:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * ===========================
 *  LOYAL CUSTOMERS
 * ===========================
 * GET /api/sales/loyal-customers?year=2013&minOrder=3&limit=20
 */
router.get('/loyal-customers', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const minOrder = parseInt(req.query.minOrder || '3', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    console.log(
      '[loyal-customers] year =',
      year,
      'minOrder =',
      minOrder,
      'limit =',
      limit
    );

    const [rows] = await db.query(
      `
      SELECT
        c.CustomerKey,
        c.CustomerName,
        COUNT(DISTINCT fs.SalesOrderID) AS orderCount,
        SUM(fs.LineRevenue)             AS totalRevenue
      FROM factsales fs
      JOIN dimcustomer c ON fs.CustomerKey = c.CustomerKey
      JOIN dimdate d     ON fs.OrderDateKey = d.DateKey
      WHERE d.Year = ?
      GROUP BY c.CustomerKey, c.CustomerName
      HAVING orderCount >= ?
      ORDER BY totalRevenue DESC
      LIMIT ?
    `,
      [year, minOrder, limit]
    );

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/loyal-customers:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * ===========================
 *  MARGIN BY PRODUCT (TOP N)
 * ===========================
 * GET /api/sales/margin-by-product?year=2013&limit=20
 */
router.get('/margin-by-product', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const limit = parseInt(req.query.limit || '20', 10);
    console.log('[margin-by-product] year =', year, 'limit =', limit);

    const [rows] = await db.query(
      `
      SELECT
        p.ProductKey,
        p.ProductName,
        SUM(fs.LineRevenue)                         AS revenue,
        SUM(p.StandardCost * fs.OrderQty)           AS cost,
        SUM(fs.LineRevenue - p.StandardCost*fs.OrderQty) AS margin
      FROM factsales fs
      JOIN dimproduct p ON fs.ProductKey = p.ProductKey
      JOIN dimdate d    ON fs.OrderDateKey = d.DateKey
      WHERE d.Year = ?
      GROUP BY p.ProductKey, p.ProductName
      ORDER BY margin DESC
      LIMIT ?
    `,
      [year, limit]
    );

    res.json(rows);
  } catch (err) {
    console.error('Error /sales/margin-by-product:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * ===========================
 *  PRODUCT DETAIL + TERRITORY BREAKDOWN
 * ===========================
 */
router.get('/product-detail', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const productKey = parseInt(req.query.productKey, 10);

    if (!productKey || Number.isNaN(productKey)) {
      return res.status(400).json({ error: 'productKey is required' });
    }

    console.log('[product-detail] year =', year, 'productKey =', productKey);

    // Ringkasan produk (total di tahun itu)
    const [summaryRows] = await db.query(
      `
      SELECT
        p.ProductKey,
        p.ProductName,
        SUM(fs.OrderQty)                                   AS totalQty,
        SUM(fs.LineRevenue)                                AS revenue,
        SUM(p.StandardCost * fs.OrderQty)                  AS cost,
        SUM(fs.LineRevenue - p.StandardCost*fs.OrderQty)   AS margin
      FROM factsales fs
      JOIN dimproduct p ON fs.ProductKey = p.ProductKey
      JOIN dimdate d    ON fs.OrderDateKey = d.DateKey
      WHERE d.Year = ? AND p.ProductKey = ?
      GROUP BY p.ProductKey, p.ProductName
    `,
      [year, productKey]
    );

    const summary =
      summaryRows[0] || {
        ProductKey: productKey,
        ProductName: null,
        totalQty: 0,
        revenue: 0,
        cost: 0,
        margin: 0,
      };

    // Break-down per territory untuk produk itu di tahun tsb
    const [territoryRows] = await db.query(
      `
      SELECT
        st.TerritoryKey,
        st.Name                                           AS territoryName,
        SUM(fs.OrderQty)                                  AS totalQty,
        SUM(fs.LineRevenue)                               AS revenue,
        SUM(fs.LineRevenue - p.StandardCost*fs.OrderQty)  AS margin
      FROM factsales fs
      JOIN dimproduct p         ON fs.ProductKey   = p.ProductKey
      JOIN dimsalesterritory st ON fs.TerritoryKey = st.TerritoryKey
      JOIN dimdate d            ON fs.OrderDateKey = d.DateKey
      WHERE d.Year = ? AND p.ProductKey = ?
      GROUP BY st.TerritoryKey, st.Name
      ORDER BY revenue DESC
    `,
      [year, productKey]
    );

    res.json({
      summary,
      territories: territoryRows,
    });
  } catch (err) {
    console.error('Error /sales/product-detail:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * ===========================
 *  TOP PRODUCTS FOR DONUT
 * ===========================
 * GET /api/sales/top-products?year=2013&limit=10
 */
router.get('/top-products', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const limit = parseInt(req.query.limit || '10', 10);

    const [rows] = await db.query(
      `
      SELECT
        p.ProductName,
        p.ProductKey,
        SUM(fs.OrderQty) AS totalQty
      FROM factsales fs
      JOIN dimproduct p ON fs.ProductKey = p.ProductKey
      JOIN dimdate d    ON fs.OrderDateKey = d.DateKey
      WHERE d.Year = ?
      GROUP BY p.ProductKey, p.ProductName
      ORDER BY totalQty DESC
      LIMIT ?
    `,
      [year, limit]
    );

    // ambil total semua qty untuk cari "Others"
    const [totalRows] = await db.query(
      `
      SELECT SUM(fs.OrderQty) AS totalQty
      FROM factsales fs
      JOIN dimdate d ON fs.OrderDateKey = d.DateKey
      WHERE d.Year = ?
    `,
      [year]
    );

    const totalQty = Number(totalRows[0]?.totalQty || 0);
    const topQty = rows.reduce((sum, r) => sum + Number(r.totalQty), 0);

    const othersQty = totalQty - topQty;

    res.json({
      top: rows,
      others: Math.max(othersQty, 0),
      total: totalQty,
    });

  } catch (err) {
    console.error('Error /top-products:', err);
    res.status(500).json({ error: err.message });
  }
});


module.exports = router;

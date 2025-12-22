// routes/workorder.js
const express = require('express');
const router = express.Router();
const db = require('../db');

console.log('✅ workorder routes loaded (Complete Charts & Drill-downs)');

// Helper: Normalisasi tahun
function normalizeYear(rawYear) {
  let year = parseInt(rawYear || '2011', 10);
  if (Number.isNaN(year)) year = 2011;
  return year;
}

/**
 * ==========================================
 * 0. EXISTING: LIST TAHUN & SUMMARY CARDS
 * ==========================================
 */
router.get('/years', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT DISTINCT d.Year AS year
      FROM factworkorder fw
      JOIN dimdate d ON fw.StartDateKey = d.DateKey
      ORDER BY year
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error /workorder/years:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/summary', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const [rows] = await db.query(
      `
      SELECT 
        COUNT(fw.WorkOrderID) AS totalCompleted,
        (SUM(fw.ScrappedQty) / NULLIF(SUM(fw.OrderQty), 0)) * 100 AS scrapRate,
        SUM(fw.ScrappedQty * dp.StandardCost) AS totalScrapCost,
        AVG(DATEDIFF(dt_end.FullDate, dt_start.FullDate)) AS avgCycleTime
      FROM factworkorder fw
      JOIN dimproduct dp ON fw.ProductKey = dp.ProductKey
      JOIN dimdate dt_start ON fw.StartDateKey = dt_start.DateKey
      LEFT JOIN dimdate dt_end ON fw.EndDateKey = dt_end.DateKey
      WHERE dt_start.Year = ?
      `,
      [year]
    );

    const rawData = rows[0] || {};
    res.json({
      totalCompleted: parseInt(rawData.totalCompleted || 0, 10),
      scrapRate: parseFloat(rawData.scrapRate || 0).toFixed(2),
      totalScrapCost: Math.round(parseFloat(rawData.totalScrapCost || 0)),
      avgCycleTime: parseFloat(rawData.avgCycleTime || 0).toFixed(1)
    });
  } catch (err) {
    console.error('Error /workorder/summary:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * ==========================================
 * 1. CHART: PENYEBAB KEGAGALAN (Scrap Reasons)
 * Tipe: Horizontal Bar Chart
 * Metrik: Jumlah Scrap (Qty)
 * ==========================================
 */

// A. Data Utama (Top Scrap Reasons)
router.get('/scrap-reasons', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const limit = parseInt(req.query.limit || '10', 10);

    const [rows] = await db.query(`
      SELECT 
        sr.ScrapReasonKey,
        ScrapReasonName AS reasonName,
        SUM(fw.ScrappedQty) AS totalScrapQty
      FROM factworkorder fw
      JOIN dimscrapreason sr ON fw.ScrapReasonKey = sr.ScrapReasonKey
      JOIN dimdate d ON fw.StartDateKey = d.DateKey
      WHERE d.Year = ?
      GROUP BY sr.ScrapReasonKey, ScrapReasonName
      ORDER BY totalScrapQty DESC
      LIMIT ?
    `, [year, limit]);

    res.json(rows);
  } catch (err) {
    console.error('Error /scrap-reasons:', err);
    res.status(500).json({ error: err.message });
  }
});

// B. Drill-Down: List Work Order berdasarkan Alasan Scrap
router.get('/scrap-reasons/detail', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const reasonKey = req.query.reasonKey;

    if (!reasonKey) return res.status(400).json({ error: 'reasonKey required' });

    const [rows] = await db.query(`
      SELECT 
        fw.WorkOrderID,
        p.ProductName,
        fw.OrderQty,
        fw.ScrappedQty,
        d.FullDate AS startDate
      FROM factworkorder fw
      JOIN dimproduct p ON fw.ProductKey = p.ProductKey
      JOIN dimdate d ON fw.StartDateKey = d.DateKey
      WHERE d.Year = ? AND fw.ScrapReasonKey = ?
      ORDER BY fw.ScrappedQty DESC
      LIMIT 50
    `, [year, reasonKey]);

    res.json(rows);
  } catch (err) {
    console.error('Error /scrap-reasons/detail:', err);
    res.status(500).json({ error: err.message });
  }
});


/**
 * ==========================================
 * 2. CHART: TREN BIAYA KEGAGALAN (Scrap Cost Trend)
 * Tipe: Area Chart
 * Metrik: Total Scrap Cost per Bulan
 * ==========================================
 */

// A. Data Utama (Cost per Month)
router.get('/scrap-cost-trend', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);

    const [rows] = await db.query(`
      SELECT 
        d.Month AS monthNum,
        d.MonthName AS monthName,
        SUM(fw.ScrappedQty * dp.StandardCost) AS totalCost
      FROM factworkorder fw
      JOIN dimproduct dp ON fw.ProductKey = dp.ProductKey
      JOIN dimdate d ON fw.StartDateKey = d.DateKey
      WHERE d.Year = ?
      GROUP BY d.Month, d.MonthName
      ORDER BY monthNum ASC
    `, [year]);

    res.json(rows);
  } catch (err) {
    console.error('Error /scrap-cost-trend:', err);
    res.status(500).json({ error: err.message });
  }
});

// B. Drill-Down: Kontribusi Produk Terhadap Cost di Bulan Tersebut
router.get('/scrap-cost-trend/detail', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const monthNum = req.query.month; // Angka bulan (1-12)

    if (!monthNum) return res.status(400).json({ error: 'month required' });

    const [rows] = await db.query(`
      SELECT 
        dp.ProductName,
        SUM(fw.ScrappedQty) AS scrapQty,
        SUM(fw.ScrappedQty * dp.StandardCost) AS costContribution
      FROM factworkorder fw
      JOIN dimproduct dp ON fw.ProductKey = dp.ProductKey
      JOIN dimdate d ON fw.StartDateKey = d.DateKey
      WHERE d.Year = ? AND d.Month = ?
      GROUP BY dp.ProductKey, dp.ProductName
      ORDER BY costContribution DESC
      LIMIT 10
    `, [year, monthNum]);

    res.json(rows);
  } catch (err) {
    console.error('Error /scrap-cost-trend/detail:', err);
    res.status(500).json({ error: err.message });
  }
});


/**
 * ==========================================
 * 3. CHART: TREN PRODUKSI VS KEGAGALAN
 * ==========================================
 */
router.get('/production-trend', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);

    // SOLUSI: Menggunakan fungsi WEEK(d.Date, 1)
    // Pastikan 'd.Date' sesuai dengan nama kolom tanggal di database kamu (misal: d.FullDate atau d.Date)
    const [rows] = await db.query(`
      SELECT 
        WEEK(d.FullDate, 1) AS weekNum,
        SUM(fw.OrderQty) AS totalOrderQty,
        SUM(fw.ScrappedQty) AS totalScrapQty,
        (SUM(fw.ScrappedQty) / NULLIF(SUM(fw.OrderQty),0)) * 100 AS failureRate
      FROM factworkorder fw
      JOIN dimdate d ON fw.StartDateKey = d.DateKey
      WHERE d.Year = ?
      GROUP BY weekNum
      ORDER BY weekNum ASC
    `, [year]);

    res.json(rows);
  } catch (err) {
    console.error('Error /production-trend:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/production-trend/detail', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const weekNum = req.query.week;
    if (!weekNum) return res.status(400).json({ error: 'week required' });

    // SOLUSI: Filter menggunakan fungsi WEEK(d.Date, 1)
    const [rows] = await db.query(`
      SELECT 
        dp.ProductName,
        SUM(fw.OrderQty) AS productionVolume,
        (SUM(fw.ScrappedQty) / NULLIF(SUM(fw.OrderQty),0)) * 100 AS failureRate
      FROM factworkorder fw
      JOIN dimproduct dp ON fw.ProductKey = dp.ProductKey
      JOIN dimdate d ON fw.StartDateKey = d.DateKey
      WHERE d.Year = ? AND WEEK(d.FullDate, 1) = ?
      GROUP BY dp.ProductKey, dp.ProductName
      ORDER BY productionVolume DESC
      LIMIT 10
    `, [year, weekNum]);

    res.json(rows);
  } catch (err) {
    console.error('Error /production-trend/detail:', err);
    res.status(500).json({ error: err.message });
  }
});


/**
 * ==========================================
 * 4. CHART: WORK ORDER BERDASARKAN PRODUK
 * Tipe: Treemap / Table
 * Metrik: Total Unit Diproduksi
 * ==========================================
 */

// A. Data Utama (Product Volume)
router.get('/product-volume', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const limit = parseInt(req.query.limit || '20', 10);

    const [rows] = await db.query(`
      SELECT 
        dp.ProductKey,
        dp.ProductName,
        SUM(fw.OrderQty) AS totalOrderQty,
        SUM(fw.ScrappedQty) AS totalScrapped
      FROM factworkorder fw
      JOIN dimproduct dp ON fw.ProductKey = dp.ProductKey
      JOIN dimdate d ON fw.StartDateKey = d.DateKey
      WHERE d.Year = ?
      GROUP BY dp.ProductKey, dp.ProductName
      ORDER BY totalOrderQty DESC
      LIMIT ?
    `, [year, limit]);

    res.json(rows);
  } catch (err) {
    console.error('Error /product-volume:', err);
    res.status(500).json({ error: err.message });
  }
});

// B. Drill-Down: List WO untuk Produk Tersebut
router.get('/product-volume/detail', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);
    const productKey = req.query.productKey;

    if (!productKey) return res.status(400).json({ error: 'productKey required' });

    const [rows] = await db.query(`
      SELECT 
        fw.WorkOrderID,
        fw.OrderQty,
        fw.ScrappedQty,
        d_start.FullDate AS startDate,
        d_end.FullDate AS endDate
      FROM factworkorder fw
      JOIN dimdate d_start ON fw.StartDateKey = d_start.DateKey
      LEFT JOIN dimdate d_end ON fw.EndDateKey = d_end.DateKey
      WHERE d_start.Year = ? AND fw.ProductKey = ?
      ORDER BY d_start.FullDate DESC
      LIMIT 50
    `, [year, productKey]);

    res.json(rows);
  } catch (err) {
    console.error('Error /product-volume/detail:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
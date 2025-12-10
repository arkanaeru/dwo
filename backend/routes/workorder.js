// routes/workorder.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/workorder/scrap-summary
router.get('/scrap-summary', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        p.ProductKey,
        p.ProductName,
        sr.ScrapReasonName,
        SUM(fw.ScrappedQty)                     AS scrapQty,
        SUM(p.StandardCost * fw.ScrappedQty)    AS scrapCost
      FROM factworkorder fw
      JOIN dimproduct    p  ON fw.ProductKey     = p.ProductKey
      LEFT JOIN dimscrapreason sr ON fw.ScrapReasonKey = sr.ScrapReasonKey
      GROUP BY p.ProductKey, p.ProductName, sr.ScrapReasonName
      ORDER BY scrapQty DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error('Error /workorder/scrap-summary:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

// routes/workorderrouting.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/workorderrouting/cost-by-location
router.get('/cost-by-location', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        l.LocationKey,
        l.LocationName,
        SUM(fr.ActualResourceHrs) AS totalHours,
        SUM(fr.ActualCost)        AS totalCost
      FROM factworkorderrouting fr
      JOIN dimlocation l ON fr.LocationKey = l.LocationKey
      GROUP BY l.LocationKey, l.LocationName
      ORDER BY totalCost DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error('Error /workorderrouting/cost-by-location:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

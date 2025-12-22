const express = require('express');
const router = express.Router();
const db = require('../db');

/**
 * ==========================================
 * WORKORDER ROUTING - TOP CARDS
 * ==========================================
 */
function normalizeYear(rawYear) {
  let year = parseInt(rawYear || '2011', 10);
  if (Number.isNaN(year)) year = 2011;
  if (year < 2011) year = 2011;
  if (year > 2015) year = 2015;
  return year;
}

router.get('/cost-by-location', async (req, res) => {
  try {
    const year = normalizeYear(req.query.year);

    const [rows] = await db.query(`
      SELECT 
        dl.LocationKey,
        dl.LocationName,
        SUM(fwr.ActualResourceHrs) AS totalHours,
        SUM(fwr.ActualCost) AS totalCost
      FROM factworkorderrouting fwr
      JOIN dimlocation dl ON fwr.LocationKey = dl.LocationKey
      LEFT JOIN dimdate d ON fwr.ActualStartDateKey = d.DateKey
      WHERE (? IS NULL OR d.Year = ?)
      GROUP BY dl.LocationKey, dl.LocationName
      ORDER BY totalCost DESC
      LIMIT 50
    `, [year, year]);

    res.json(rows);
  } catch (err) {
    console.error('Error /workorderrouting/cost-by-location:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/top-cards', async (req, res) => {
  try {
    const query = `
      SELECT
        SUM(COALESCE(ActualCost, 0)) AS total_actual_cost,
        SUM(COALESCE(PlannedCost, 0)) AS total_planned_cost,
        AVG(COALESCE(ActualResourceHrs, 0)) AS avg_resource_usage,
        COUNT(DISTINCT WorkOrderID) AS total_workorders
      FROM factworkorderrouting
    `;

    const [rows] = await db.query(query);
    const data = rows[0] || {};

    const actualCost = Number(data.total_actual_cost || 0);
    const plannedCost = Number(data.total_planned_cost || 0);
    const variance = actualCost - plannedCost;

    res.json({
      totalCost: {
        actual: actualCost,
        planned: plannedCost,
        variance: variance,
        indicator: variance > 0 ? 'red' : 'green'
      },
      avgResourceUsage: Number(data.avg_resource_usage || 0),
      totalWorkorders: Number(data.total_workorders || 0)
    });

  } catch (error) {
    console.error('TOP CARDS ERROR:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * ==========================================
 * CHART 1: VARIANCE BY LOCATION (Bar Chart)
 * ==========================================
 */
router.get('/variance-by-location', async (req, res) => {
  try {
    const query = `
      SELECT 
        l.LocationKey,
        l.LocationName AS locationName,
        SUM(COALESCE(f.ActualCost, 0) - COALESCE(f.PlannedCost, 0)) AS totalVariance,
        SUM(COALESCE(f.ActualCost, 0)) AS actualCost,
        SUM(COALESCE(f.PlannedCost, 0)) AS plannedCost
      FROM factworkorderrouting f
      JOIN dimlocation l ON f.LocationKey = l.LocationKey
      GROUP BY l.LocationKey, l.LocationName
      ORDER BY totalVariance DESC
      LIMIT 10
    `;
    
    const [rows] = await db.query(query);
    res.json(rows);
  } catch (error) {
    console.error('VARIANCE BY LOCATION ERROR:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * CHART 1 DRILL-DOWN: Detail Work Order per Lokasi
 */
router.get('/variance-by-location/detail', async (req, res) => {
  try {
    const { locationName } = req.query;
    if (!locationName) return res.status(400).json({ error: 'locationName required' });

    const query = `
      SELECT 
        f.WorkOrderID,
        f.ProductKey,
        (COALESCE(f.ActualCost, 0) - COALESCE(f.PlannedCost, 0)) AS variance,
        f.ActualCost,
        f.PlannedCost
      FROM factworkorderrouting f
      JOIN dimlocation l ON f.LocationKey = l.LocationKey
      WHERE l.LocationName = ?
      ORDER BY variance DESC
      LIMIT 10
    `;

    const [rows] = await db.query(query, [locationName]);
    res.json(rows);
  } catch (error) {
    console.error('VARIANCE DETAIL ERROR:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * ==========================================
 * CHART 2: RESOURCE EFFICIENCY (Scatterplot)
 * ==========================================
 */
router.get('/resource-efficiency', async (req, res) => {
  try {
    const query = `
      SELECT 
        f.WorkOrderID,
        f.ActualCost AS x_actualCost,
        f.PlannedCost AS y_plannedCost,
        f.ActualResourceHrs,
        f.OperationSequence,
        (COALESCE(f.ActualCost, 0) - COALESCE(f.PlannedCost, 0)) as variance
      FROM factworkorderrouting f
      WHERE f.ActualCost IS NOT NULL AND f.PlannedCost IS NOT NULL
      ORDER BY ABS(COALESCE(f.ActualCost, 0) - COALESCE(f.PlannedCost, 0)) DESC
      LIMIT 200
    `;
    
    const [rows] = await db.query(query);
    res.json(rows);
  } catch (error) {
    console.error('RESOURCE EFFICIENCY ERROR:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * ==========================================
 * CHART 3: PERFORMANCE TABLE (Grid)
 * ==========================================
 */
router.get('/performance-table', async (req, res) => {
  try {
    const rawOpSeq = req.query.opSeq || req.query.opseq;
    
    let query = `
      SELECT 
        f.WorkOrderID,
        f.OperationSequence,
        COALESCE(l.LocationName, 'Unknown') AS locationName,
        f.ActualCost,
        f.PlannedCost,
        f.ActualResourceHrs,
        (COALESCE(f.PlannedCost, 0) - COALESCE(f.ActualCost, 0)) AS costSavings
      FROM factworkorderrouting f
      LEFT JOIN dimlocation l ON f.LocationKey = l.LocationKey
      WHERE 1=1
    `;

    const params = [];
    if (rawOpSeq) {
      const seqNum = parseInt(rawOpSeq, 10);
      if (!isNaN(seqNum)) {
        query += ` AND f.OperationSequence = ?`;
        params.push(seqNum);
      }
    }

    query += ` ORDER BY f.WorkOrderID DESC LIMIT 100`;

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('PERFORMANCE TABLE ERROR:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * ==========================================
 * CHART 4: AVG DELAY BY OPERATION (Time Analysis)
 * ==========================================
 */
router.get('/operation-delay', async (req, res) => {
  try {
    const query = `
      SELECT 
        OperationSequence,
        AVG(DATEDIFF(
          STR_TO_DATE(CAST(ActualEndDateKey AS CHAR), '%Y%m%d'),
          STR_TO_DATE(CAST(ScheduledEndDateKey AS CHAR), '%Y%m%d')
        )) AS avgDelayDays,
        COUNT(WorkOrderID) as totalWorkOrders
      FROM factworkorderrouting
      WHERE ActualEndDateKey IS NOT NULL AND ScheduledEndDateKey IS NOT NULL
      GROUP BY OperationSequence
      ORDER BY OperationSequence ASC
    `;

    const [rows] = await db.query(query);
    res.json(rows);
  } catch (error) {
    console.error('OPERATION DELAY ERROR:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * ==========================================
 * NEW CHART 5: LOCATION COST SHARE (Donut)
 * Analisis: Proporsi biaya aktual per lokasi
 * ==========================================
 */
router.get('/location-cost-share', async (req, res) => {
  try {
    // FIX: Menggunakan LocationKey dan LocationName yang benar
    const query = `
      SELECT 
        l.LocationName AS name,
        SUM(COALESCE(f.ActualCost, 0)) AS value
      FROM factworkorderrouting f
      JOIN dimlocation l ON f.LocationKey = l.LocationKey
      GROUP BY l.LocationName
      ORDER BY value DESC
    `;
    const [rows] = await db.query(query);
    res.json(rows);
  } catch (error) {
    console.error('COST SHARE ERROR:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * ==========================================
 * NEW CHART 6: SEQUENCE COST FLOW (Area Chart)
 * Analisis: Akumulasi biaya Actual vs Planned per Sequence
 * ==========================================
 */
router.get('/sequence-cost-flow', async (req, res) => {
  try {
    const query = `
      SELECT 
        OperationSequence,
        SUM(COALESCE(ActualCost, 0)) AS Actual,
        SUM(COALESCE(PlannedCost, 0)) AS Planned
      FROM factworkorderrouting
      GROUP BY OperationSequence
      ORDER BY OperationSequence ASC
    `;
    const [rows] = await db.query(query);
    res.json(rows);
  } catch (error) {
    console.error('SEQUENCE FLOW ERROR:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * ==========================================
 * NEW CHART 7: LOCATION PROFILE (Radar Chart)
 * Analisis: Benchmarking Avg Cost, Hrs, & Variance untuk Top 5 Lokasi
 * ==========================================
 */
router.get('/location-efficiency-profile', async (req, res) => {
  try {
    const query = `
      SELECT 
        l.LocationName AS subject,
        AVG(COALESCE(f.ActualCost, 0)) AS A,      
        AVG(COALESCE(f.ActualResourceHrs, 0)) * 10 AS B, 
        AVG(ABS(COALESCE(f.ActualCost, 0) - COALESCE(f.PlannedCost, 0))) AS fullMark 
      FROM factworkorderrouting f
      JOIN dimlocation l ON f.LocationKey = l.LocationKey
      GROUP BY l.LocationName
      ORDER BY COUNT(f.WorkOrderID) DESC
      LIMIT 5
    `;
    const [rows] = await db.query(query);
    res.json(rows);
  } catch (error) {
    console.error('RADAR PROFILE ERROR:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
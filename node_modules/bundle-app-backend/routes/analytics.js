import express from "express";
import db from "../database/db.js";

const router = express.Router();

// GET analytics summary for all bundles
router.get("/", async (req, res) => {
  try {
    const shop = res.locals.shopify.session.shop;
    const { days = 30 } = req.query;

    const summary = db.prepare(`
      SELECT
        b.id, b.name, b.status,
        COUNT(CASE WHEN a.event_type = 'view' THEN 1 END) as visitors,
        COUNT(CASE WHEN a.event_type = 'click' THEN 1 END) as clicks,
        COUNT(CASE WHEN a.event_type = 'add_to_cart' THEN 1 END) as adds,
        COUNT(CASE WHEN a.event_type = 'purchase' THEN 1 END) as purchases
      FROM bundles b
      LEFT JOIN bundle_analytics a ON b.id = a.bundle_id
        AND a.created_at >= datetime('now', '-${days} days')
      WHERE b.shop = ?
      GROUP BY b.id
    `).all(shop);

    const result = summary.map((row) => ({
      ...row,
      click_rate: row.visitors > 0 ? +((row.clicks / row.visitors) * 100).toFixed(2) : 0,
      conversion_rate: row.clicks > 0 ? +((row.purchases / row.clicks) * 100).toFixed(2) : 0,
      added_revenue: 0, // Would come from order line items in production
      rev_per_visitor: 0,
    }));

    const totals = {
      total_visitors: result.reduce((a, b) => a + b.visitors, 0),
      total_clicks: result.reduce((a, b) => a + b.clicks, 0),
      total_adds: result.reduce((a, b) => a + b.adds, 0),
      avg_click_rate: result.length
        ? +(result.reduce((a, b) => a + b.click_rate, 0) / result.length).toFixed(2)
        : 0,
      total_revenue: 0,
    };

    res.json({ success: true, bundles: result, totals });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET daily trend for a bundle
router.get("/:bundleId/trend", async (req, res) => {
  try {
    const shop = res.locals.shopify.session.shop;
    const { days = 14 } = req.query;

    const trend = db.prepare(`
      SELECT
        date(a.created_at) as date,
        COUNT(CASE WHEN a.event_type = 'view' THEN 1 END) as views,
        COUNT(CASE WHEN a.event_type = 'click' THEN 1 END) as clicks
      FROM bundle_analytics a
      JOIN bundles b ON b.id = a.bundle_id
      WHERE a.bundle_id = ? AND b.shop = ?
        AND a.created_at >= datetime('now', '-${days} days')
      GROUP BY date(a.created_at)
      ORDER BY date ASC
    `).all(req.params.bundleId, shop);

    res.json({ success: true, trend });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST track event (called from storefront widget)
router.post("/track", async (req, res) => {
  try {
    const { bundle_id, event_type, product_id, session_id, shop } = req.body;

    if (!bundle_id || !event_type || !shop) {
      return res.status(400).json({ success: false, error: "Missing required fields" });
    }

    db.prepare(`
      INSERT INTO bundle_analytics (bundle_id, shop, event_type, product_id, session_id)
      VALUES (?, ?, ?, ?, ?)
    `).run(bundle_id, shop, event_type, product_id || null, session_id || null);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

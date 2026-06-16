import express from "express";
import db from "../database/db.js";
import cors from "cors";

const router = express.Router();

// Public endpoint — no Shopify session needed (called from storefront JS)
router.get("/", cors(), async (req, res) => {
  try {
    const { shop, product_id } = req.query;
    if (!shop || !product_id) {
      return res.status(400).json({ success: false, error: "Missing shop or product_id" });
    }

    const bundle = db.prepare(`
      SELECT * FROM bundles
      WHERE shop = ? AND main_product_id = ? AND status = 'Published'
      LIMIT 1
    `).get(shop, product_id);

    if (!bundle) return res.json({ success: false, bundle: null });

    bundle.addons = db.prepare(
      "SELECT * FROM bundle_addons WHERE bundle_id = ? ORDER BY sort_order"
    ).all(bundle.id);

    res.json({ success: true, bundle });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

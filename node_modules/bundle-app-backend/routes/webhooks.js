import express from "express";
import db from "../database/db.js";

const router = express.Router();

// Orders create — track bundle purchases from order line item properties
router.post("/orders/create", express.json({ type: "*/*" }), (req, res) => {
  try {
    const order = req.body;
    const shop = req.headers["x-shopify-shop-domain"];

    order.line_items?.forEach((item) => {
      const bundleProp = item.properties?.find((p) => p.name === "_bundle_id");
      if (bundleProp) {
        db.prepare(`
          INSERT INTO bundle_analytics (bundle_id, shop, event_type, product_id)
          VALUES (?, ?, 'purchase', ?)
        `).run(bundleProp.value, shop, item.product_id?.toString());
      }
    });

    res.sendStatus(200);
  } catch (err) {
    console.error("Webhook error:", err);
    res.sendStatus(500);
  }
});

export default router;

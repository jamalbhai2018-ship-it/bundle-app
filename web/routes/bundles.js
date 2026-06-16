import express from "express";
import db from "../database/db.js";
import shopify from "../shopify.js";

const router = express.Router();

// GET all bundles for shop
router.get("/", async (req, res) => {
  try {
    const shop = res.locals.shopify.session.shop;
    const bundles = db.prepare(`
      SELECT b.*,
        (SELECT COUNT(*) FROM bundle_addons WHERE bundle_id = b.id) as addon_count,
        (SELECT COUNT(*) FROM bundle_analytics WHERE bundle_id = b.id AND event_type = 'view') as visitors,
        (SELECT COUNT(*) FROM bundle_analytics WHERE bundle_id = b.id AND event_type = 'click') as clicks
      FROM bundles b
      WHERE b.shop = ?
      ORDER BY b.created_at DESC
    `).all(shop);

    const result = bundles.map((b) => ({
      ...b,
      click_rate: b.visitors > 0 ? ((b.clicks / b.visitors) * 100).toFixed(2) : "0.00",
      addons: db.prepare("SELECT * FROM bundle_addons WHERE bundle_id = ? ORDER BY sort_order").all(b.id),
    }));

    res.json({ success: true, bundles: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET single bundle
router.get("/:id", async (req, res) => {
  try {
    const shop = res.locals.shopify.session.shop;
    const bundle = db.prepare("SELECT * FROM bundles WHERE id = ? AND shop = ?").get(req.params.id, shop);
    if (!bundle) return res.status(404).json({ success: false, error: "Bundle not found" });

    bundle.addons = db.prepare("SELECT * FROM bundle_addons WHERE bundle_id = ? ORDER BY sort_order").all(bundle.id);
    res.json({ success: true, bundle });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create bundle
router.post("/", async (req, res) => {
  try {
    const shop = res.locals.shopify.session.shop;
    const {
      name,
      status = "Draft",
      bundle_type = "Free gift",
      main_product_id,
      main_product_title,
      main_product_price,
      main_product_original_price,
      main_product_image,
      show_free_shipping = false,
      addons = [],
    } = req.body;

    if (!name) return res.status(400).json({ success: false, error: "Bundle name is required" });

    const insert = db.prepare(`
      INSERT INTO bundles (shop, name, status, bundle_type, main_product_id, main_product_title,
        main_product_price, main_product_original_price, main_product_image, show_free_shipping)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(
      shop, name, status, bundle_type, main_product_id, main_product_title,
      main_product_price, main_product_original_price, main_product_image,
      show_free_shipping ? 1 : 0
    );

    const bundleId = result.lastInsertRowid;

    // Insert addons
    const insertAddon = db.prepare(`
      INSERT INTO bundle_addons (bundle_id, product_id, product_title, discounted_price,
        original_price, product_image, is_preselected, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    addons.forEach((addon, i) => {
      insertAddon.run(
        bundleId, addon.product_id, addon.product_title, addon.discounted_price || 0,
        addon.original_price || 0, addon.product_image || null,
        addon.is_preselected !== false ? 1 : 0, i
      );
    });

    const newBundle = db.prepare("SELECT * FROM bundles WHERE id = ?").get(bundleId);
    newBundle.addons = db.prepare("SELECT * FROM bundle_addons WHERE bundle_id = ?").all(bundleId);

    res.json({ success: true, bundle: newBundle });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT update bundle
router.put("/:id", async (req, res) => {
  try {
    const shop = res.locals.shopify.session.shop;
    const existing = db.prepare("SELECT id FROM bundles WHERE id = ? AND shop = ?").get(req.params.id, shop);
    if (!existing) return res.status(404).json({ success: false, error: "Bundle not found" });

    const {
      name, status, bundle_type, main_product_id, main_product_title,
      main_product_price, main_product_original_price, main_product_image,
      show_free_shipping, addons = [],
    } = req.body;

    db.prepare(`
      UPDATE bundles SET name=?, status=?, bundle_type=?, main_product_id=?, main_product_title=?,
        main_product_price=?, main_product_original_price=?, main_product_image=?,
        show_free_shipping=?, updated_at=datetime('now')
      WHERE id=? AND shop=?
    `).run(name, status, bundle_type, main_product_id, main_product_title,
      main_product_price, main_product_original_price, main_product_image,
      show_free_shipping ? 1 : 0, req.params.id, shop);

    // Replace addons
    db.prepare("DELETE FROM bundle_addons WHERE bundle_id = ?").run(req.params.id);
    const insertAddon = db.prepare(`
      INSERT INTO bundle_addons (bundle_id, product_id, product_title, discounted_price,
        original_price, product_image, is_preselected, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    addons.forEach((addon, i) => {
      insertAddon.run(req.params.id, addon.product_id, addon.product_title,
        addon.discounted_price || 0, addon.original_price || 0,
        addon.product_image || null, addon.is_preselected !== false ? 1 : 0, i);
    });

    const updated = db.prepare("SELECT * FROM bundles WHERE id = ?").get(req.params.id);
    updated.addons = db.prepare("SELECT * FROM bundle_addons WHERE bundle_id = ?").all(req.params.id);

    res.json({ success: true, bundle: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE bundle
router.delete("/:id", async (req, res) => {
  try {
    const shop = res.locals.shopify.session.shop;
    const result = db.prepare("DELETE FROM bundles WHERE id = ? AND shop = ?").run(req.params.id, shop);
    if (result.changes === 0) return res.status(404).json({ success: false, error: "Bundle not found" });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH toggle status
router.patch("/:id/status", async (req, res) => {
  try {
    const shop = res.locals.shopify.session.shop;
    const { status } = req.body;
    db.prepare("UPDATE bundles SET status=?, updated_at=datetime('now') WHERE id=? AND shop=?")
      .run(status, req.params.id, shop);
    res.json({ success: true, status });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET products from Shopify for picker
router.get("/shopify/products", async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const client = new shopify.api.clients.Graphql({ session });
    const { search = "" } = req.query;

    const response = await client.query({
      data: `{
        products(first: 20, query: "title:*${search}*") {
          edges {
            node {
              id
              title
              featuredImage { url }
              variants(first: 1) {
                edges {
                  node {
                    price
                    compareAtPrice
                  }
                }
              }
            }
          }
        }
      }`,
    });

    const products = response.body.data.products.edges.map(({ node }) => ({
      id: node.id,
      title: node.title,
      image: node.featuredImage?.url || null,
      price: node.variants.edges[0]?.node.price || "0.00",
      compareAtPrice: node.variants.edges[0]?.node.compareAtPrice || null,
    }));

    res.json({ success: true, products });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

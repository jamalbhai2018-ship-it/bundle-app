import "dotenv/config";
import express from "express";
import cors from "cors";
import { join } from "path";
import { fileURLToPath } from "url";
import shopifyApp from "./shopify.js";
import bundleRoutes from "./routes/bundles.js";
import analyticsRoutes from "./routes/analytics.js";
import webhookRoutes from "./routes/webhooks.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const PORT = parseInt(process.env.BACKEND_PORT || process.env.PORT || "3000", 10);

const app = express();

// Shopify middleware
app.get(shopifyApp.config.auth.path, shopifyApp.auth.begin());
app.get(shopifyApp.config.auth.callbackPath, shopifyApp.auth.callback(), shopifyApp.redirectToShopifyOrAppRoot());
app.post(shopifyApp.config.webhooks.path, shopifyApp.processWebhooks({ webhookHandlers: {} }));

// Apply Shopify session validation to all /api routes
app.use("/api/*", shopifyApp.validateAuthenticatedSession());

app.use(express.json());
app.use(cors());

// API Routes
app.use("/api/bundles", bundleRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/webhooks", webhookRoutes);

// Serve React frontend in production
if (process.env.NODE_ENV === "production") {
  app.use(express.static(join(__dirname, "frontend/dist")));
  app.use("/*", shopifyApp.ensureInstalledOnShop(), async (req, res) => {
    res.sendFile(join(__dirname, "frontend/dist/index.html"));
  });
} else {
  app.use("/*", shopifyApp.ensureInstalledOnShop(), async (req, res) => {
    res.redirect(`http://localhost:${process.env.VITE_PORT || 5173}${req.path}`);
  });
}

app.listen(PORT, () => {
  console.log(`Bundle App server running on port ${PORT}`);
});

/**
 * Bundle Upsell Widget — Shopify Theme Extension
 * Inject this on product pages to show bundle add-ons below Add to Cart
 *
 * Setup: In Shopify admin → Online Store → Themes → Edit code
 * Add to product.liquid or via App Embed in theme editor
 */

(function BundleWidget() {
  "use strict";

  const APP_URL = "https://your-app-url.com"; // Replace with your deployed app URL
  const SHOP = Shopify.shop;
  const SESSION_ID = Math.random().toString(36).slice(2);

  // Find the current product ID from Shopify global
  const PRODUCT_ID = `gid://shopify/Product/${window.ShopifyAnalytics?.meta?.product?.id}`;

  async function fetchBundle() {
    try {
      const res = await fetch(
        `${APP_URL}/api/bundles/storefront?shop=${SHOP}&product_id=${encodeURIComponent(PRODUCT_ID)}`
      );
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  function track(bundleId, eventType, productId) {
    fetch(`${APP_URL}/api/analytics/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bundle_id: bundleId, event_type: eventType, product_id: productId, session_id: SESSION_ID, shop: SHOP }),
    }).catch(() => {});
  }

  function buildWidget(bundle) {
    const container = document.createElement("div");
    container.id = "bundle-upsell-widget";
    container.style.cssText = `
      border: 1px solid #e1e3e5;
      border-radius: 10px;
      overflow: hidden;
      margin: 16px 0;
      font-family: inherit;
    `;

    // Main product row
    const mainRow = document.createElement("div");
    mainRow.style.cssText = "padding: 12px 14px; display: flex; align-items: center; gap: 10px; background: #fff;";
    mainRow.innerHTML = `
      <img src="${bundle.main_product_image || ""}" width="36" height="36" style="border-radius:6px;object-fit:cover" alt="${bundle.main_product_title}">
      <div style="flex:1">
        <span style="font-size:14px;font-weight:600">${bundle.main_product_title}</span>
        ${bundle.show_free_shipping ? '<span style="font-size:11px;background:#d4edda;color:#155724;padding:2px 8px;border-radius:12px;margin-left:6px">+ Free Shipping</span>' : ""}
      </div>
      <div style="text-align:right">
        <div style="font-size:14px;font-weight:600">$${parseFloat(bundle.main_product_price).toFixed(2)}</div>
        ${bundle.main_product_original_price > bundle.main_product_price
          ? `<div style="font-size:11px;text-decoration:line-through;color:#999">$${parseFloat(bundle.main_product_original_price).toFixed(2)}</div>` : ""}
      </div>
    `;
    container.appendChild(mainRow);

    // Addon rows
    bundle.addons.forEach((addon) => {
      const row = document.createElement("div");
      row.style.cssText = "padding: 10px 14px; display: flex; align-items: center; gap: 10px; background: #f9f6ff; border-top: 1px solid #e1e3e5;";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(addon.is_preselected);
      checkbox.style.accentColor = "#5c4de5";
      checkbox.dataset.addonId = addon.product_id;
      checkbox.dataset.addonPrice = addon.discounted_price;
      checkbox.dataset.addonTitle = addon.product_title;

      checkbox.addEventListener("change", () => {
        track(bundle.id, checkbox.checked ? "click" : "uncheck", addon.product_id);
      });

      row.appendChild(checkbox);
      row.innerHTML += `
        <img src="${addon.product_image || ""}" width="28" height="28" style="border-radius:4px;object-fit:cover" alt="${addon.product_title}">
        <div style="flex:1;font-size:13px">${addon.product_title}</div>
        <div style="text-align:right">
          <div style="font-size:13px;font-weight:600">$${parseFloat(addon.discounted_price).toFixed(2)}</div>
          ${addon.original_price > addon.discounted_price
            ? `<div style="font-size:11px;text-decoration:line-through;color:#999">$${parseFloat(addon.original_price).toFixed(2)}</div>` : ""}
        </div>
      `;
      row.insertBefore(checkbox, row.firstChild);
      container.appendChild(row);
    });

    return container;
  }

  function injectWidget(bundle, anchorEl) {
    const widget = buildWidget(bundle);
    anchorEl.parentNode.insertBefore(widget, anchorEl.nextSibling);
    track(bundle.id, "view", PRODUCT_ID);

    // Hook into Add to Cart form — add checked addon IDs as line item properties
    const form = document.querySelector("form[action*='/cart/add']");
    if (form) {
      form.addEventListener("submit", (e) => {
        const checked = widget.querySelectorAll("input[type=checkbox]:checked");
        checked.forEach((cb, i) => {
          const hidden = document.createElement("input");
          hidden.type = "hidden";
          hidden.name = `properties[bundle_addon_${i + 1}]`;
          hidden.value = cb.dataset.addonTitle;
          form.appendChild(hidden);

          const bundleHidden = document.createElement("input");
          bundleHidden.type = "hidden";
          bundleHidden.name = "properties[_bundle_id]";
          bundleHidden.value = bundle.id;
          form.appendChild(bundleHidden);
        });

        if (checked.length) track(bundle.id, "add_to_cart", PRODUCT_ID);
      });
    }
  }

  async function init() {
    if (!PRODUCT_ID || PRODUCT_ID.includes("undefined")) return;

    const data = await fetchBundle();
    if (!data?.success || !data.bundle) return;

    // Find the Add to Cart button to place widget below it
    const addToCartBtn =
      document.querySelector('[name="add"]') ||
      document.querySelector(".product-form__submit") ||
      document.querySelector('button[type="submit"]');

    if (!addToCartBtn) return;
    injectWidget(data.bundle, addToCartBtn);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

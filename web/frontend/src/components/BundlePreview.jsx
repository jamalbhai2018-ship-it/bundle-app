import { Card, Text, BlockStack, InlineStack, Thumbnail, Badge, Checkbox } from "@shopify/polaris";

export default function BundlePreview({ bundle }) {
  const { main_product_title, main_product_price, main_product_original_price,
    main_product_image, show_free_shipping, addons = [] } = bundle;

  const hasMain = Boolean(main_product_title);

  return (
    <Card>
      <BlockStack gap="300">
        <Text variant="headingMd">Live preview</Text>
        <Text variant="bodySm" tone="subdued">How customers will see this bundle on the product page</Text>

        <div style={{ border: "1px solid #e1e3e5", borderRadius: 8, overflow: "hidden" }}>
          {/* Main product row */}
          <div style={{ padding: "12px 14px", borderBottom: addons.length ? "1px solid #e1e3e5" : "none" }}>
            <InlineStack gap="200" blockAlign="center">
              {main_product_image ? (
                <Thumbnail source={main_product_image} alt={main_product_title} size="small" />
              ) : (
                <div style={{ width: 36, height: 36, background: "#f3f0ff", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                  📦
                </div>
              )}
              <BlockStack gap="050" inlineSize="100%">
                <InlineStack align="space-between" blockAlign="center">
                  <InlineStack gap="100" blockAlign="center">
                    <Text variant="bodySm" fontWeight="semibold">
                      {hasMain ? main_product_title : "Your main product"}
                    </Text>
                    {show_free_shipping && <Badge tone="success">Free shipping</Badge>}
                  </InlineStack>
                  <BlockStack gap="0" inlineAlign="end">
                    <Text variant="bodySm" fontWeight="semibold">
                      ${parseFloat(main_product_price || 0).toFixed(2)}
                    </Text>
                    {main_product_original_price && parseFloat(main_product_original_price) > parseFloat(main_product_price || 0) && (
                      <Text variant="bodySm" tone="subdued" as="s">
                        ${parseFloat(main_product_original_price).toFixed(2)}
                      </Text>
                    )}
                  </BlockStack>
                </InlineStack>
              </BlockStack>
            </InlineStack>
          </div>

          {/* Add-ons */}
          {addons.map((addon, i) => (
            <div
              key={i}
              style={{
                padding: "10px 14px",
                background: "#f9f6ff",
                borderBottom: i < addons.length - 1 ? "1px solid #e1e3e5" : "none",
              }}
            >
              <InlineStack gap="200" blockAlign="center">
                <input type="checkbox" defaultChecked={addon.is_preselected} style={{ accentColor: "#5c4de5" }} />
                {addon.product_image ? (
                  <Thumbnail source={addon.product_image} alt={addon.product_title} size="extraSmall" />
                ) : (
                  <div style={{ width: 28, height: 28, background: "#ede9fe", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>
                    🎁
                  </div>
                )}
                <Text variant="bodySm" inlineSize="100%">{addon.product_title || "Add-on product"}</Text>
                <BlockStack gap="0" inlineAlign="end">
                  <Text variant="bodySm" fontWeight="semibold">
                    ${parseFloat(addon.discounted_price || 0).toFixed(2)}
                  </Text>
                  {addon.original_price > 0 && (
                    <Text variant="bodySm" tone="subdued" as="s">
                      ${parseFloat(addon.original_price).toFixed(2)}
                    </Text>
                  )}
                </BlockStack>
              </InlineStack>
            </div>
          ))}

          {!hasMain && addons.length === 0 && (
            <div style={{ padding: 20, textAlign: "center", color: "#6d7175" }}>
              <Text tone="subdued">Select a product and add-ons to see the preview</Text>
            </div>
          )}
        </div>

        <Text variant="bodySm" tone="subdued">
          This widget renders below the "Add to cart" button on your product page.
        </Text>
      </BlockStack>
    </Card>
  );
}

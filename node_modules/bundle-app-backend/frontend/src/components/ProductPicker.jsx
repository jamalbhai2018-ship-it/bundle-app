import { useState, useEffect, useCallback } from "react";
import {
  Modal, TextField, ResourceList, ResourceItem,
  Thumbnail, Text, BlockStack, InlineStack, Spinner,
} from "@shopify/polaris";
import { useApi } from "../hooks/useApi";

export default function ProductPicker({ onSelect, onClose }) {
  const { get } = useApi();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchProducts = useCallback(async (q = "") => {
    setLoading(true);
    const data = await get(`/bundles/shopify/products?search=${encodeURIComponent(q)}`);
    if (data.success) setProducts(data.products);
    setLoading(false);
  }, [get]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleSearch = (val) => {
    setSearch(val);
    const timeout = setTimeout(() => fetchProducts(val), 400);
    return () => clearTimeout(timeout);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Select a product"
      size="large"
    >
      <Modal.Section>
        <TextField
          value={search}
          onChange={handleSearch}
          placeholder="Search products..."
          clearButton
          onClearButtonClick={() => { setSearch(""); fetchProducts(""); }}
          autoComplete="off"
          autoFocus
        />
      </Modal.Section>

      <Modal.Section flush>
        {loading ? (
          <div style={{ padding: 32, textAlign: "center" }}><Spinner /></div>
        ) : products.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center" }}>
            <Text tone="subdued">No products found</Text>
          </div>
        ) : (
          <ResourceList
            resourceName={{ singular: "product", plural: "products" }}
            items={products}
            renderItem={(product) => (
              <ResourceItem
                id={product.id}
                onClick={() => onSelect(product)}
                media={
                  product.image ? (
                    <Thumbnail source={product.image} alt={product.title} size="small" />
                  ) : (
                    <div style={{ width: 36, height: 36, background: "#f3f0ff", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                      📦
                    </div>
                  )
                }
              >
                <BlockStack gap="100">
                  <Text variant="bodyMd" fontWeight="semibold">{product.title}</Text>
                  <InlineStack gap="200">
                    <Text variant="bodySm">${parseFloat(product.price).toFixed(2)}</Text>
                    {product.compareAtPrice && parseFloat(product.compareAtPrice) > parseFloat(product.price) && (
                      <Text variant="bodySm" tone="subdued" as="s">
                        ${parseFloat(product.compareAtPrice).toFixed(2)}
                      </Text>
                    )}
                  </InlineStack>
                </BlockStack>
              </ResourceItem>
            )}
          />
        )}
      </Modal.Section>
    </Modal>
  );
}

import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Page, Layout, Card, FormLayout, TextField, Select, Checkbox,
  Button, ButtonGroup, Banner, Spinner, Text, InlineStack,
  BlockStack, Thumbnail, Badge, Divider, EmptyState,
} from "@shopify/polaris";
import { useApi } from "../hooks/useApi";
import ProductPicker from "../components/ProductPicker";
import BundlePreview from "../components/BundlePreview";

const STATUS_OPTIONS = [
  { label: "Published", value: "Published" },
  { label: "Draft", value: "Draft" },
  { label: "Paused", value: "Paused" },
];

const TYPE_OPTIONS = [
  { label: "Free gift", value: "Free gift" },
  { label: "Discounted add-on", value: "Discounted add-on" },
  { label: "Buy X get Y", value: "Buy X get Y" },
  { label: "Custom", value: "Custom" },
];

export default function BundleEditPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { get, post, put } = useApi();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [pickerTarget, setPickerTarget] = useState("main"); // 'main' | 'addon'

  const [form, setForm] = useState({
    name: "",
    status: "Draft",
    bundle_type: "Free gift",
    show_free_shipping: false,
    main_product_id: "",
    main_product_title: "",
    main_product_price: "",
    main_product_original_price: "",
    main_product_image: "",
    addons: [],
  });

  useEffect(() => {
    if (!isEdit) return;
    get(`/bundles/${id}`).then((data) => {
      if (data.success) {
        const b = data.bundle;
        setForm({
          name: b.name,
          status: b.status,
          bundle_type: b.bundle_type,
          show_free_shipping: Boolean(b.show_free_shipping),
          main_product_id: b.main_product_id || "",
          main_product_title: b.main_product_title || "",
          main_product_price: b.main_product_price?.toString() || "",
          main_product_original_price: b.main_product_original_price?.toString() || "",
          main_product_image: b.main_product_image || "",
          addons: b.addons || [],
        });
      } else {
        setError(data.error);
      }
      setLoading(false);
    });
  }, [id, isEdit, get]);

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSave = async () => {
    if (!form.name.trim()) { setError("Bundle name is required"); return; }
    setSaving(true);
    setError(null);
    const payload = {
      ...form,
      main_product_price: parseFloat(form.main_product_price) || 0,
      main_product_original_price: parseFloat(form.main_product_original_price) || 0,
    };
    const data = isEdit ? await put(`/bundles/${id}`, payload) : await post("/bundles", payload);
    if (data.success) navigate("/bundles");
    else setError(data.error);
    setSaving(false);
  };

  const openPicker = (target) => { setPickerTarget(target); setShowProductPicker(true); };

  const handleProductSelect = (product) => {
    if (pickerTarget === "main") {
      setForm((f) => ({
        ...f,
        main_product_id: product.id,
        main_product_title: product.title,
        main_product_price: product.price,
        main_product_original_price: product.compareAtPrice || product.price,
        main_product_image: product.image || "",
      }));
    } else {
      setForm((f) => ({
        ...f,
        addons: [
          ...f.addons,
          {
            product_id: product.id,
            product_title: product.title,
            discounted_price: 0,
            original_price: parseFloat(product.price),
            product_image: product.image || "",
            is_preselected: true,
          },
        ],
      }));
    }
    setShowProductPicker(false);
  };

  const updateAddon = (index, key, value) => {
    setForm((f) => {
      const addons = [...f.addons];
      addons[index] = { ...addons[index], [key]: value };
      return { ...f, addons };
    });
  };

  const removeAddon = (index) => {
    setForm((f) => ({ ...f, addons: f.addons.filter((_, i) => i !== index) }));
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}><Spinner /></div>;

  return (
    <Page
      title={isEdit ? "Edit bundle" : "Create bundle"}
      backAction={{ content: "Bundles", onAction: () => navigate("/bundles") }}
      primaryAction={{ content: saving ? "Saving..." : "Save bundle", onAction: handleSave, loading: saving }}
      secondaryActions={[{ content: "Discard", onAction: () => navigate("/bundles") }]}
    >
      <Layout>
        {error && (
          <Layout.Section>
            <Banner tone="critical">{error}</Banner>
          </Layout.Section>
        )}

        <Layout.Section>
          <BlockStack gap="400">
            {/* Basic Info */}
            <Card>
              <BlockStack gap="400">
                <Text variant="headingMd">Bundle details</Text>
                <FormLayout>
                  <TextField
                    label="Bundle name"
                    value={form.name}
                    onChange={set("name")}
                    placeholder="e.g. Starter kit, Free gift bundle..."
                    autoComplete="off"
                  />
                  <FormLayout.Group>
                    <Select label="Status" options={STATUS_OPTIONS} value={form.status} onChange={set("status")} />
                    <Select label="Bundle type" options={TYPE_OPTIONS} value={form.bundle_type} onChange={set("bundle_type")} />
                  </FormLayout.Group>
                  <Checkbox
                    label="Show 'Free Shipping' badge on bundle"
                    checked={form.show_free_shipping}
                    onChange={set("show_free_shipping")}
                  />
                </FormLayout>
              </BlockStack>
            </Card>

            {/* Main Product */}
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <Text variant="headingMd">Main product</Text>
                  <Button onClick={() => openPicker("main")} size="slim">
                    {form.main_product_id ? "Change product" : "Select product"}
                  </Button>
                </InlineStack>

                {form.main_product_id ? (
                  <InlineStack gap="300" blockAlign="center">
                    {form.main_product_image && (
                      <Thumbnail source={form.main_product_image} alt={form.main_product_title} size="small" />
                    )}
                    <BlockStack gap="100">
                      <Text variant="bodyMd" fontWeight="semibold">{form.main_product_title}</Text>
                      <InlineStack gap="200">
                        <Text variant="bodyMd">${parseFloat(form.main_product_price || 0).toFixed(2)}</Text>
                        {form.main_product_original_price && parseFloat(form.main_product_original_price) > parseFloat(form.main_product_price) && (
                          <Text variant="bodySm" tone="subdued" as="s">${parseFloat(form.main_product_original_price).toFixed(2)}</Text>
                        )}
                      </InlineStack>
                    </BlockStack>
                  </InlineStack>
                ) : (
                  <Text tone="subdued">No product selected. Click "Select product" to choose.</Text>
                )}
              </BlockStack>
            </Card>

            {/* Add-on Products */}
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <Text variant="headingMd">Bundle add-ons</Text>
                  <Button onClick={() => openPicker("addon")} size="slim">+ Add product</Button>
                </InlineStack>

                {form.addons.length === 0 ? (
                  <Text tone="subdued">No add-ons yet. Add products that will appear as bundle offers.</Text>
                ) : (
                  <BlockStack gap="300">
                    {form.addons.map((addon, i) => (
                      <div key={i} style={{ border: "1px solid #e1e3e5", borderRadius: 8, padding: 12 }}>
                        <InlineStack gap="300" blockAlign="start">
                          {addon.product_image && (
                            <Thumbnail source={addon.product_image} alt={addon.product_title} size="small" />
                          )}
                          <BlockStack gap="200" inlineSize="100%">
                            <InlineStack align="space-between">
                              <Text variant="bodyMd" fontWeight="semibold">{addon.product_title}</Text>
                              <Button size="slim" tone="critical" onClick={() => removeAddon(i)}>Remove</Button>
                            </InlineStack>
                            <FormLayout>
                              <FormLayout.Group>
                                <TextField
                                  label="Discounted price"
                                  type="number"
                                  prefix="$"
                                  value={addon.discounted_price?.toString()}
                                  onChange={(v) => updateAddon(i, "discounted_price", parseFloat(v) || 0)}
                                  autoComplete="off"
                                />
                                <TextField
                                  label="Original price"
                                  type="number"
                                  prefix="$"
                                  value={addon.original_price?.toString()}
                                  onChange={(v) => updateAddon(i, "original_price", parseFloat(v) || 0)}
                                  autoComplete="off"
                                />
                              </FormLayout.Group>
                              <Checkbox
                                label="Pre-selected (checked by default)"
                                checked={addon.is_preselected}
                                onChange={(v) => updateAddon(i, "is_preselected", v)}
                              />
                            </FormLayout>
                          </BlockStack>
                        </InlineStack>
                      </div>
                    ))}
                  </BlockStack>
                )}
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>

        {/* Preview sidebar */}
        <Layout.Section variant="oneThird">
          <BundlePreview bundle={form} />
        </Layout.Section>
      </Layout>

      {showProductPicker && (
        <ProductPicker onSelect={handleProductSelect} onClose={() => setShowProductPicker(false)} />
      )}
    </Page>
  );
}

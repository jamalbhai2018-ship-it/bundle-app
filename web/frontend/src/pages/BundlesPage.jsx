import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Page, Layout, Card, DataTable, Badge, Button, ButtonGroup,
  TextField, Filters, Spinner, Banner, EmptyState, Text,
  InlineStack, BlockStack, Tabs, Tooltip, Icon,
} from "@shopify/polaris";
import { DeleteIcon, EditIcon, ViewIcon } from "@shopify/polaris-icons";
import { useApi } from "../hooks/useApi";
import StatCards from "../components/StatCards";

export default function BundlesPage() {
  const navigate = useNavigate();
  const { get, patch, del } = useApi();
  const [bundles, setBundles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedTab, setSelectedTab] = useState(0);
  const [toastMsg, setToastMsg] = useState(null);

  const loadBundles = useCallback(async () => {
    setLoading(true);
    const data = await get("/bundles");
    if (data.success) setBundles(data.bundles);
    else setError(data.error);
    setLoading(false);
  }, [get]);

  useEffect(() => { loadBundles(); }, [loadBundles]);

  const filtered = bundles.filter((b) => {
    const matchSearch = b.name.toLowerCase().includes(search.toLowerCase());
    const tabs = ["all", "Published", "Draft", "Paused"];
    const matchTab = selectedTab === 0 || b.status === tabs[selectedTab];
    return matchSearch && matchTab;
  });

  const handleDelete = async (id) => {
    if (!confirm("Delete this bundle?")) return;
    await del(`/bundles/${id}`);
    loadBundles();
  };

  const handleToggleStatus = async (id, current) => {
    const next = current === "Published" ? "Draft" : "Published";
    await patch(`/bundles/${id}/status`, { status: next });
    loadBundles();
  };

  const statusBadge = (status) => {
    const map = { Published: "success", Draft: "info", Paused: "warning" };
    return <Badge tone={map[status] || "default"}>{status}</Badge>;
  };

  const tabs = [
    { id: "all", content: "All bundles" },
    { id: "published", content: "Published" },
    { id: "draft", content: "Drafts" },
    { id: "paused", content: "Paused" },
  ];

  const rows = filtered.map((b) => [
    <InlineStack gap="300" blockAlign="center" key={b.id}>
      <div style={{ width: 36, height: 36, background: "#f3f0ff", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
        📦
      </div>
      <BlockStack gap="050">
        <Text variant="bodyMd" fontWeight="semibold">{b.name}</Text>
        <Text variant="bodySm" tone="subdued">Updated {new Date(b.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · {b.addon_count} add-ons</Text>
      </BlockStack>
    </InlineStack>,
    statusBadge(b.status),
    b.visitors?.toLocaleString() || "0",
    `${b.click_rate}%`,
    `$${parseFloat(b.added_revenue || 0).toFixed(2)}`,
    `$${parseFloat(b.rev_per_visitor || 0).toFixed(2)}`,
    <ButtonGroup key={b.id}>
      <Button size="slim" onClick={() => navigate(`/bundles/${b.id}/edit`)}>Edit</Button>
      <Button size="slim" tone="critical" onClick={() => handleDelete(b.id)}>Delete</Button>
    </ButtonGroup>,
  ]);

  return (
    <Page
      title="Bundles"
      subtitle="Create product bundles to increase average order value"
      primaryAction={{
        content: "+ Create bundle",
        onAction: () => navigate("/bundles/new"),
      }}
      secondaryActions={[
        { content: "Analytics", onAction: () => navigate("/analytics") },
      ]}
    >
      <Layout>
        {error && (
          <Layout.Section>
            <Banner tone="critical">{error}</Banner>
          </Layout.Section>
        )}

        <Layout.Section>
          <StatCards bundles={bundles} />
        </Layout.Section>

        <Layout.Section>
          <Card padding="0">
            <Tabs tabs={tabs} selected={selectedTab} onSelect={setSelectedTab} />

            <div style={{ padding: "12px 16px", borderBottom: "1px solid #e1e3e5" }}>
              <TextField
                value={search}
                onChange={setSearch}
                placeholder="Search bundles..."
                clearButton
                onClearButtonClick={() => setSearch("")}
                autoComplete="off"
              />
            </div>

            {loading ? (
              <div style={{ padding: 40, textAlign: "center" }}>
                <Spinner accessibilityLabel="Loading bundles" />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                heading="No bundles yet"
                action={{ content: "Create bundle", onAction: () => navigate("/bundles/new") }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>Create your first bundle to boost average order value with upsells and free gifts.</p>
              </EmptyState>
            ) : (
              <DataTable
                columnContentTypes={["text", "text", "numeric", "numeric", "numeric", "numeric", "text"]}
                headings={["Bundle name", "Status", "Visitors", "Click rate", "Added rev.", "Rev/visitor", "Actions"]}
                rows={rows}
              />
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

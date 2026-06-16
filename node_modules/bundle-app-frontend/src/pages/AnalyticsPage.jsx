import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Page, Layout, Card, DataTable, Spinner, Banner,
  Select, Text, BlockStack, InlineStack, ProgressBar,
} from "@shopify/polaris";
import { useApi } from "../hooks/useApi";
import StatCards from "../components/StatCards";

const DAY_OPTIONS = [
  { label: "Last 7 days", value: "7" },
  { label: "Last 14 days", value: "14" },
  { label: "Last 30 days", value: "30" },
  { label: "Last 90 days", value: "90" },
];

export default function AnalyticsPage() {
  const navigate = useNavigate();
  const { get } = useApi();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState("30");
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    get(`/analytics?days=${days}`).then((res) => {
      if (res.success) setData(res);
      else setError(res.error);
      setLoading(false);
    });
  }, [days, get]);

  const maxVisitors = data ? Math.max(...data.bundles.map((b) => b.visitors), 1) : 1;

  const rows = data?.bundles.map((b) => [
    <Text variant="bodyMd" fontWeight="semibold" key={b.id}>{b.name}</Text>,
    b.visitors.toLocaleString(),
    `${b.click_rate}%`,
    b.adds.toLocaleString(),
    b.purchases.toLocaleString(),
    `${b.conversion_rate}%`,
    `$${parseFloat(b.added_revenue || 0).toFixed(2)}`,
  ]) || [];

  return (
    <Page
      title="Analytics"
      backAction={{ content: "Bundles", onAction: () => navigate("/bundles") }}
      primaryAction={<Select options={DAY_OPTIONS} value={days} onChange={setDays} labelInline label="Period:" />}
    >
      <Layout>
        {error && <Layout.Section><Banner tone="critical">{error}</Banner></Layout.Section>}

        {loading ? (
          <Layout.Section>
            <div style={{ padding: 40, textAlign: "center" }}><Spinner /></div>
          </Layout.Section>
        ) : (
          <>
            <Layout.Section>
              <StatCards bundles={data?.bundles || []} totals={data?.totals} />
            </Layout.Section>

            <Layout.Section>
              <Card>
                <BlockStack gap="400">
                  <Text variant="headingMd">Visitor breakdown by bundle</Text>
                  {data?.bundles.map((b) => (
                    <BlockStack gap="100" key={b.id}>
                      <InlineStack align="space-between">
                        <Text variant="bodySm">{b.name}</Text>
                        <Text variant="bodySm" tone="subdued">{b.visitors.toLocaleString()} visitors · {b.click_rate}% CTR</Text>
                      </InlineStack>
                      <ProgressBar
                        progress={maxVisitors > 0 ? (b.visitors / maxVisitors) * 100 : 0}
                        tone="primary"
                        size="small"
                      />
                    </BlockStack>
                  ))}
                  {!data?.bundles.length && <Text tone="subdued">No data for this period.</Text>}
                </BlockStack>
              </Card>
            </Layout.Section>

            <Layout.Section>
              <Card padding="0">
                <div style={{ padding: "16px 16px 0" }}>
                  <Text variant="headingMd">Bundle performance</Text>
                </div>
                <DataTable
                  columnContentTypes={["text", "numeric", "numeric", "numeric", "numeric", "numeric", "numeric"]}
                  headings={["Bundle", "Visitors", "Click rate", "Add to cart", "Purchases", "Conv. rate", "Revenue"]}
                  rows={rows}
                  totalsName={{ singular: "Total", plural: "Totals" }}
                />
              </Card>
            </Layout.Section>
          </>
        )}
      </Layout>
    </Page>
  );
}

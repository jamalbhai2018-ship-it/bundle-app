import { InlineGrid, Card, Text, BlockStack } from "@shopify/polaris";

export default function StatCards({ bundles = [], totals }) {
  const totalVisitors = totals?.total_visitors ?? bundles.reduce((a, b) => a + (b.visitors || 0), 0);
  const avgCR = totals?.avg_click_rate ??
    (bundles.length ? (bundles.reduce((a, b) => a + parseFloat(b.click_rate || 0), 0) / bundles.length).toFixed(2) : "0.00");
  const totalRev = totals?.total_revenue ?? bundles.reduce((a, b) => a + parseFloat(b.added_revenue || 0), 0);
  const revPerVisitor = totalVisitors > 0 ? (totalRev / totalVisitors).toFixed(2) : "0.00";

  const stats = [
    { label: "Visitors", value: totalVisitors >= 1000 ? `${(totalVisitors / 1000).toFixed(1)}k` : totalVisitors.toString(), sub: "Total bundle views" },
    { label: "Click rate", value: `${avgCR}%`, sub: "Avg across all bundles" },
    { label: "Added revenue", value: `$${parseFloat(totalRev).toFixed(2)}`, sub: "From bundle purchases" },
    { label: "Rev / visitor", value: `$${revPerVisitor}`, sub: "Revenue per view" },
  ];

  return (
    <InlineGrid columns={4} gap="400">
      {stats.map((s) => (
        <Card key={s.label}>
          <BlockStack gap="100">
            <Text variant="bodySm" tone="subdued">{s.label}</Text>
            <Text variant="headingLg" fontWeight="bold">{s.value}</Text>
            <Text variant="bodySm" tone="subdued">{s.sub}</Text>
          </BlockStack>
        </Card>
      ))}
    </InlineGrid>
  );
}

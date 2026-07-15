import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, IndexTable, Text, Badge, Box, Filters, EmptySearchResult } from "@shopify/polaris";
import { useState } from "react";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const purchases = await prisma.purchase.findMany({
    orderBy: { purchasedAt: 'desc' },
    include: { section: true }
  });
  return Response.json({ purchases });
};

export default function AdminPurchases() {
  const { purchases } = useLoaderData();
  const [queryValue, setQueryValue] = useState("");

  const filteredPurchases = purchases.filter(p => 
    p.shop.toLowerCase().includes(queryValue.toLowerCase()) || 
    (p.section?.name || '').toLowerCase().includes(queryValue.toLowerCase())
  );

  const rowMarkup = filteredPurchases.map((purchase, index) => (
    <IndexTable.Row id={purchase.id} key={purchase.id} position={index}>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">{purchase.shop}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{purchase.section?.name || "Unknown Section"}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued" variant="bodySm">{purchase.billingId || "N/A"}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued" variant="bodySm">{purchase.chargeId || "N/A"}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={purchase.status === "completed" ? "success" : "warning"}>{purchase.status}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text as="span">${purchase.amount.toFixed(2)} {purchase.currency}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{new Date(purchase.purchasedAt).toLocaleDateString()}</Text>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const emptyStateMarkup = (
    <EmptySearchResult
      title="No purchases found"
      description="Purchases will appear here when merchants buy your premium sections."
      withIllustration
    />
  );

  return (
    <Page title="Revenue & Purchases" fullWidth>
      <Layout>
        <Layout.Section>
          <Card padding="0">
            <Box padding="400" borderBottom="1px solid #ebebeb">
              <Filters
                queryValue={queryValue}
                filters={[]}
                onQueryChange={setQueryValue}
                onQueryClear={() => setQueryValue('')}
                onClearAll={() => setQueryValue('')}
              />
            </Box>
            <IndexTable
              resourceName={{ singular: 'purchase', plural: 'purchases' }}
              itemCount={filteredPurchases.length}
              headings={[
                { title: 'Merchant Shop' },
                { title: 'Section' },
                { title: 'Billing ID' },
                { title: 'Charge ID' },
                { title: 'Status' },
                { title: 'Amount' },
                { title: 'Date' },
              ]}
              selectable={false}
              emptyState={emptyStateMarkup}
            >
              {rowMarkup}
            </IndexTable>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

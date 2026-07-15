import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, IndexTable, Text, Badge, Box, Filters, EmptySearchResult } from "@shopify/polaris";
import { useState } from "react";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const merchants = await prisma.merchantProfile.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { licenses: true } } }
  });
  return Response.json({ merchants });
};

export default function AdminMerchants() {
  const { merchants } = useLoaderData();
  const [queryValue, setQueryValue] = useState("");

  const filteredMerchants = merchants.filter(m => 
    m.shop.toLowerCase().includes(queryValue.toLowerCase())
  );

  const rowMarkup = filteredMerchants.map((merchant, index) => (
    <IndexTable.Row id={merchant.id} key={merchant.id} position={index}>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">{merchant.shop}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{merchant.contactEmail || "—"}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={merchant.subscriptionTier === "free" ? "new" : "magic"}>{merchant.subscriptionTier}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>{merchant._count.licenses}</IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{new Date(merchant.createdAt).toLocaleDateString()}</Text>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const emptyStateMarkup = (
    <EmptySearchResult
      title="No merchants found"
      description="Merchants will appear here when they register or install your app."
      withIllustration
    />
  );

  return (
    <Page title="Merchants" fullWidth>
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
              resourceName={{ singular: 'merchant', plural: 'merchants' }}
              itemCount={filteredMerchants.length}
              headings={[
                { title: 'Shop Domain' },
                { title: 'Contact Email' },
                { title: 'Tier' },
                { title: 'Licenses' },
                { title: 'Joined Date' },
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

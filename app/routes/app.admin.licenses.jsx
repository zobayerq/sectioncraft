import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, IndexTable, Text, Badge, Box, Filters, EmptySearchResult } from "@shopify/polaris";
import { useState } from "react";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const licenses = await prisma.license.findMany({
    orderBy: { purchasedAt: 'desc' },
    include: { section: true, merchant: true }
  });
  return Response.json({ licenses });
};

export default function AdminLicenses() {
  const { licenses } = useLoaderData();
  const [queryValue, setQueryValue] = useState("");

  const filteredLicenses = licenses.filter(l => 
    l.shop.toLowerCase().includes(queryValue.toLowerCase()) || 
    (l.section?.name || '').toLowerCase().includes(queryValue.toLowerCase())
  );

  const rowMarkup = filteredLicenses.map((license, index) => (
    <IndexTable.Row id={license.id} key={license.id} position={index}>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">{license.shop}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{license.section?.name || "Unknown Section"}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={license.status === "active" ? "success" : "critical"}>{license.status}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{new Date(license.purchasedAt).toLocaleDateString()}</Text>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const emptyStateMarkup = (
    <EmptySearchResult
      title="No licenses found"
      description="Licenses are generated automatically when a merchant purchases a section."
      withIllustration
    />
  );

  return (
    <Page title="License Manager" fullWidth>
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
              resourceName={{ singular: 'license', plural: 'licenses' }}
              itemCount={filteredLicenses.length}
              headings={[
                { title: 'Merchant Shop' },
                { title: 'Section Licensed' },
                { title: 'Status' },
                { title: 'Granted Date' },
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

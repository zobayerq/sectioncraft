import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, IndexTable, Text, Badge, Box, Filters, EmptySearchResult } from "@shopify/polaris";
import { useState } from "react";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const installs = await prisma.install.findMany({
    orderBy: { createdAt: 'desc' },
    include: { section: true }
  });
  return Response.json({ installs });
};

export default function AdminHistory() {
  const { installs } = useLoaderData();
  const [queryValue, setQueryValue] = useState("");

  const filteredInstalls = installs.filter(i => 
    i.shop.toLowerCase().includes(queryValue.toLowerCase()) || 
    (i.section?.name || '').toLowerCase().includes(queryValue.toLowerCase()) ||
    (i.themeName || '').toLowerCase().includes(queryValue.toLowerCase())
  );

  const rowMarkup = filteredInstalls.map((install, index) => (
    <IndexTable.Row id={install.id} key={install.id} position={index}>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">{install.section?.name || "Unknown Section"}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{install.shop}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>{install.themeName}</IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone="info">v{install.version || "1.0.0"}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={install.status === "active" ? "success" : "attention"}>{install.status}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{new Date(install.createdAt).toLocaleDateString()}</Text>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const emptyStateMarkup = (
    <EmptySearchResult
      title="No installations found"
      description="When merchants inject your sections into their themes, the history will appear here."
      withIllustration
    />
  );

  return (
    <Page title="Installation History" fullWidth>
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
              resourceName={{ singular: 'install', plural: 'installs' }}
              itemCount={filteredInstalls.length}
              headings={[
                { title: 'Section' },
                { title: 'Shop' },
                { title: 'Target Theme' },
                { title: 'Version' },
                { title: 'Status' },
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

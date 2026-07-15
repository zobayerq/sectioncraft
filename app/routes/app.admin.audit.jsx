import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { useState } from "react";
import { Page, Layout, Card, IndexTable, Text, Badge, Box, Filters, EmptySearchResult } from "@shopify/polaris";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100
  });
  return Response.json({ logs });
};

export default function AuditLogs() {
  const { logs } = useLoaderData();
  const [queryValue, setQueryValue] = useState("");

  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(queryValue.toLowerCase()) ||
    (log.shop && log.shop.toLowerCase().includes(queryValue.toLowerCase()))
  );

  const rowMarkup = filteredLogs.map((log, index) => (
    <IndexTable.Row id={log.id} key={log.id} position={index}>
      <IndexTable.Cell>
        <Text tone="subdued">{new Date(log.createdAt).toLocaleString()}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={log.shop ? "info" : "magic"}>{log.shop || "System Admin"}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">{log.action}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued" truncate>{log.details || "—"}</Text>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const emptyStateMarkup = (
    <EmptySearchResult
      title="No audit logs found"
      description="System activity will appear here."
      withIllustration
    />
  );

  return (
    <Page title="Audit Logs" fullWidth>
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
              resourceName={{ singular: 'log', plural: 'logs' }}
              itemCount={filteredLogs.length}
              headings={[
                { title: 'Timestamp' },
                { title: 'Actor' },
                { title: 'Action' },
                { title: 'Details' },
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

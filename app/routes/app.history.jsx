import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, Text, BlockStack, Box, DataTable, Badge } from "@shopify/polaris";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  
  const installs = await prisma.install.findMany({
    where: { shop: session.shop },
    include: {
      section: true
    },
    orderBy: { createdAt: 'desc' },
    take: 50
  });

  return Response.json({ installs });
};

export default function HistoryPage() {
  const { installs } = useLoaderData();

  const rows = installs.map((install) => [
    install.section.name,
    install.themeName || install.themeId,
    `v${install.version || "1.0.0"}`,
    <Badge tone={install.status === "success" ? "success" : "info"}>{install.status}</Badge>,
    new Date(install.createdAt).toLocaleString(),
  ]);

  return (
    <Page title="Install History" backAction={{ content: "Dashboard", url: "/app" }}>
      <Layout>
        <Layout.Section>
          <Card padding="0">
            {installs.length === 0 ? (
              <Box padding="800">
                <BlockStack gap="400" inlineAlign="center">
                  <span style={{ fontSize: '48px' }}>📜</span>
                  <Text as="p" variant="bodyLg" alignment="center">
                    No installation history
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
                    When you install a section, it will appear here.
                  </Text>
                </BlockStack>
              </Box>
            ) : (
              <DataTable
                columnContentTypes={['text', 'text', 'text', 'text', 'text']}
                headings={['Section', 'Theme', 'Version', 'Status', 'Date']}
                rows={rows}
              />
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

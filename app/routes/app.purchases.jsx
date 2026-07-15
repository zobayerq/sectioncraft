import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, Text, BlockStack, Box } from "@shopify/polaris";
import { SectionCard } from "../components/SectionCard";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  
  const licenses = await prisma.license.findMany({
    where: { shop: session.shop, status: "active" },
    include: {
      section: {
        include: { category: true }
      }
    },
    orderBy: { purchasedAt: 'desc' }
  });

  return Response.json({ licenses });
};

export default function PurchasesPage() {
  const { licenses } = useLoaderData();

  return (
    <Page title="My Owned Sections" backAction={{ content: "Dashboard", url: "/app" }}>
      <Layout>
        <Layout.Section>
          {licenses.length === 0 ? (
            <Card>
              <Box padding="800">
                <BlockStack gap="400" inlineAlign="center">
                  <span style={{ fontSize: '48px' }}>🛍️</span>
                  <Text as="p" variant="bodyLg" alignment="center">
                    No owned sections yet
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
                    When you buy a premium section, it will appear here forever. Free sections do not require a license.
                  </Text>
                </BlockStack>
              </Box>
            </Card>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '20px',
            }}>
              {licenses.map(({ section }) => (
                <SectionCard key={section.id} section={section} />
              ))}
            </div>
          )}
        </Layout.Section>
      </Layout>
    </Page>
  );
}

import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, Text, BlockStack, Box } from "@shopify/polaris";
import { SectionCard } from "../components/SectionCard";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  
  const favorites = await prisma.favorite.findMany({
    where: { shop: session.shop },
    include: {
      section: {
        include: { category: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return Response.json({ favorites });
};

export default function FavoritesPage() {
  const { favorites } = useLoaderData();

  return (
    <Page title="My Favorites" backAction={{ content: "Dashboard", url: "/app" }}>
      <Layout>
        <Layout.Section>
          {favorites.length === 0 ? (
            <Card>
              <Box padding="800">
                <BlockStack gap="400" inlineAlign="center">
                  <span style={{ fontSize: '48px' }}>❤️</span>
                  <Text as="p" variant="bodyLg" alignment="center">
                    No favorites yet
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
                    Click the heart icon on any section to save it for later.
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
              {favorites.map(({ section }) => (
                <SectionCard key={section.id} section={section} />
              ))}
            </div>
          )}
        </Layout.Section>
      </Layout>
    </Page>
  );
}

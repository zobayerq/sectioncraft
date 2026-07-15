import { useLoaderData, useNavigate } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import {
  Page,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Badge,
  Layout,
  Box,
} from "@shopify/polaris";
import { SectionCard } from "../components/SectionCard";

export const loader = async ({ request, params }) => {
  await authenticate.admin(request);
  const { slug } = params;

  const category = await prisma.category.findUnique({
    where: { slug },
    include: {
      sections: {
        where: { status: "published" },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!category) {
    throw new Response("Category not found", { status: 404 });
  }

  return { category };
};

export default function CategoryPage() {
  const { category } = useLoaderData();

  return (
    <Page title={category.name} backAction={{ content: "Back", url: "/app" }}>
      <Layout>
        <Layout.Section>
          <Box paddingBlockEnd="400">
            <Card>
              <InlineStack align="space-between" blockAlign="center">
                <InlineStack gap="300" blockAlign="center">
                  <div style={{ 
                    width: '48px', 
                    height: '48px', 
                    borderRadius: '12px', 
                    background: category.color || '#e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    color: '#fff'
                  }}>
                    {category.icon ? category.icon.substring(0,2) : '📁'}
                  </div>
                  <BlockStack gap="100">
                    <Text as="p" variant="bodyMd" tone="subdued">
                      {category.description || "Browse all sections in this category."}
                    </Text>
                  </BlockStack>
                </InlineStack>
                <Badge tone="info">{category.sections.length} sections</Badge>
              </InlineStack>
            </Card>
          </Box>

          {category.sections.length === 0 ? (
            <Card>
              <Box padding="800">
                <BlockStack gap="400" inlineAlign="center">
                  <span style={{ fontSize: '48px' }}>📭</span>
                  <Text as="p" variant="bodyLg" alignment="center">
                    No sections yet
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
                    Sections added to this category will appear here.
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
              {category.sections.map((section) => (
                <SectionCard key={section.id} section={section} />
              ))}
            </div>
          )}
        </Layout.Section>
      </Layout>
    </Page>
  );
}

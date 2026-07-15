import { useLoaderData, useNavigate, Link } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import {
  Page, Layout, Card, Text, BlockStack, InlineStack, Badge, Button, Grid, Box
} from "@shopify/polaris";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  
  const sections = await prisma.section.findMany({
    where: { status: "published" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      isPremium: true,
      price: true,
      thumbnail: true,
      sortOrder: true,
      category: {
        select: {
          id: true,
          name: true
        }
      }
    },
    orderBy: { sortOrder: "asc" }
  });

  const categories = await prisma.category.findMany({
    where: { status: "published" },
    orderBy: { sortOrder: "asc" }
  });

  return { sections, categories };
};

export default function LibraryIndex() {
  const { sections, categories } = useLoaderData();
  const navigate = useNavigate();

  return (
    <Page title="Section Library" fullWidth>
      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
        {/* Sidebar Filters */}
        <div style={{ width: '220px', flexShrink: 0 }}>
          <Card>
            <BlockStack gap="400">
              <Text as="h3" variant="headingMd">Categories</Text>
              <BlockStack gap="200">
                <Button plain textAlign="left">All Sections</Button>
                {categories.map(c => (
                  <Button key={c.id} plain textAlign="left">{c.name}</Button>
                ))}
              </BlockStack>
            </BlockStack>
          </Card>
        </div>

        {/* Section Grid */}
        <div style={{ flex: 1 }}>
          <Grid>
            {sections.map(section => (
              <Grid.Cell key={section.id} columnSpan={{xs: 6, sm: 6, md: 4, lg: 4, xl: 4}}>
                <Card padding="0">
                  <Box padding="400">
                    <BlockStack gap="300">
                      {section.thumbnail ? (
                        <div style={{ height: '180px', borderRadius: '8px', overflow: 'hidden' }}>
                          <img src={section.thumbnail} alt={section.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      ) : (
                        <div style={{ height: '180px', backgroundColor: '#f4f6f8', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Text color="subdued">Preview</Text>
                        </div>
                      )}
                      
                      <InlineStack align="space-between" blockAlign="center">
                        <Text as="h3" variant="headingSm">{section.name}</Text>
                        {section.isPremium ? (
                          <Badge tone="info">${section.price}</Badge>
                        ) : (
                          <Badge tone="success">Free</Badge>
                        )}
                      </InlineStack>
                      
                      <Text as="p" tone="subdued" truncate>
                        {section.description || "No description available."}
                      </Text>

                      <Button fullWidth onClick={() => navigate(`/app/library/section/${section.slug}`)}>
                        View Details
                      </Button>
                    </BlockStack>
                  </Box>
                </Card>
              </Grid.Cell>
            ))}
          </Grid>
        </div>
      </div>
    </Page>
  );
}

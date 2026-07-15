import { useLoaderData, useNavigate } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { getShopifyPurchasesList } from "../services/billing.server";
import {
  Page, Card, Text, Grid, Box, InlineStack, BlockStack, Badge, Button
} from "@shopify/polaris";
import { SectionCard } from "../components/SectionCard";

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);

  // Silent automatic background purchase restoration & sync
  try {
    const shopifyPurchases = await getShopifyPurchasesList({ admin });
    if (shopifyPurchases.length > 0) {
      const sections = await prisma.section.findMany({ select: { id: true, name: true } });
      let profile = await prisma.merchantProfile.findUnique({ where: { shop: session.shop } });
      if (!profile) {
        profile = await prisma.merchantProfile.create({ data: { shop: session.shop } });
      }

      for (const shopifyPurchase of shopifyPurchases) {
        if (shopifyPurchase.status !== "ACTIVE") continue;

        const sectionName = shopifyPurchase.name.replace("Unlock Section: ", "");
        const matchedSection = sections.find(s => s.name === sectionName);

        if (matchedSection) {
          const amount = parseFloat(shopifyPurchase.price.amount);
          const currency = shopifyPurchase.price.currencyCode || "USD";

          // Sync Purchase
          await prisma.purchase.upsert({
            where: {
              sectionId_shop: {
                sectionId: matchedSection.id,
                shop: session.shop
              }
            },
            update: {
              status: "completed",
              billingId: shopifyPurchase.id,
              amount,
              currency
            },
            create: {
              sectionId: matchedSection.id,
              shop: session.shop,
              amount,
              currency,
              billingId: shopifyPurchase.id,
              status: "completed"
            }
          });

          // Sync License
          await prisma.license.upsert({
            where: {
              sectionId_shop: {
                sectionId: matchedSection.id,
                shop: session.shop
              }
            },
            update: { status: "active" },
            create: {
              sectionId: matchedSection.id,
              shop: session.shop,
              merchantProfileId: profile.id,
              status: "active"
            }
          });
        }
      }
    }
  } catch (err) {
    console.error("Silent background billing sync failed:", err);
  }

  const categories = await prisma.category.findMany({
    where: { status: "published" },
    orderBy: { sortOrder: "asc" },
  });

  const featuredSections = await prisma.section.findMany({
    where: { status: "published", isFeatured: true },
    include: { category: true },
    orderBy: { sortOrder: "asc" },
    take: 4,
  });

  const newSections = await prisma.section.findMany({
    where: { status: "published" },
    include: { category: true },
    orderBy: { createdAt: "desc" },
    take: 4,
  });

  const stats = {
    totalSections: await prisma.section.count({ where: { status: "published" } }),
    premiumSections: await prisma.section.count({ where: { status: "published", isPremium: true } }),
    categories: categories.length,
  };

  return { featuredSections, newSections, stats };
};

export default function Index() {
  const { featuredSections, newSections, stats } = useLoaderData();
  const navigate = useNavigate();

  return (
    <Page title="Section Craft Dashboard" fullWidth>
      <BlockStack gap="600">
        
        {/* Welcome Hero Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #090a0f 0%, #1a1c29 100%)',
          borderRadius: '16px',
          padding: '40px',
          color: '#ffffff',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)'
        }}>
          <Grid>
            <Grid.Cell columnSpan={{xs: 6, md: 4}}>
              <BlockStack gap="300">
                <Badge tone="magic">PRO VERSION ACTIVE</Badge>
                <Text as="h1" variant="heading2xl" fontWeight="bold">
                  Enhance Your Storefront in Seconds
                </Text>
                <Text as="p" variant="bodyLg">
                  Inject beautiful, conversion-optimized sections directly into your theme. No code editors. No manual updates. One click.
                </Text>
                <Box paddingBlockStart="200">
                  <InlineStack gap="300">
                    <button 
                      className="Polaris-Button Polaris-Button--primary" 
                      style={{ padding: '12px 24px', fontWeight: '600', color: 'white', border: 'none' }}
                      onClick={() => navigate('/app/library')}
                    >
                      Browse Section Library
                    </button>
                    <Button variant="secondary" onClick={() => navigate('/app/favorites')}>
                      View Favorites
                    </Button>
                  </InlineStack>
                </Box>
              </BlockStack>
            </Grid.Cell>
          </Grid>
        </div>

        {/* Stats Row */}
        <Grid>
          <Grid.Cell columnSpan={{xs: 6, sm: 2}}>
            <Card padding="400">
              <BlockStack gap="100">
                <Text tone="subdued" variant="bodySm" fontWeight="bold">TOTAL SECTIONS</Text>
                <Text variant="heading2xl" fontWeight="bold">{stats.totalSections}</Text>
              </BlockStack>
            </Card>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 2}}>
            <Card padding="400">
              <BlockStack gap="100">
                <Text tone="subdued" variant="bodySm" fontWeight="bold">PREMIUM SECTIONS</Text>
                <Text variant="heading2xl" fontWeight="bold">{stats.premiumSections}</Text>
              </BlockStack>
            </Card>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 2}}>
            <Card padding="400">
              <BlockStack gap="100">
                <Text tone="subdued" variant="bodySm" fontWeight="bold">CATEGORIES</Text>
                <Text variant="heading2xl" fontWeight="bold">{stats.categories}</Text>
              </BlockStack>
            </Card>
          </Grid.Cell>
        </Grid>

        {/* Featured Grid (Full Width) */}
        {featuredSections.length > 0 && (
          <BlockStack gap="400">
            <InlineStack align="space-between" blockAlign="center">
              <Text as="h2" variant="headingLg">✨ Featured Sections</Text>
              <Button plain onClick={() => navigate('/app/library')}>View All</Button>
            </InlineStack>
            <Grid>
              {featuredSections.map((section) => (
                <Grid.Cell key={section.id} columnSpan={{xs: 6, sm: 6, md: 3, lg: 3}}>
                  <SectionCard section={section} />
                </Grid.Cell>
              ))}
            </Grid>
          </BlockStack>
        )}

        {/* New Releases Grid (Full Width) */}
        {newSections.length > 0 && (
          <BlockStack gap="400">
            <InlineStack align="space-between" blockAlign="center">
              <Text as="h2" variant="headingLg">🚀 New Releases</Text>
              <Button plain onClick={() => navigate('/app/library')}>View All</Button>
            </InlineStack>
            <Grid>
              {newSections.map((section) => (
                <Grid.Cell key={section.id} columnSpan={{xs: 6, sm: 6, md: 3, lg: 3}}>
                  <SectionCard section={section} />
                </Grid.Cell>
              ))}
            </Grid>
          </BlockStack>
        )}

      </BlockStack>
    </Page>
  );
}

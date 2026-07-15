import { useLoaderData, useSubmit } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, Text, BlockStack, Button, InlineStack, Badge, DataTable, Box } from "@shopify/polaris";
import { logAudit } from "../services/analytics.server";
import { getShopifyPurchasesList } from "../services/billing.server";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  
  let profile = await prisma.merchantProfile.findUnique({
    where: { shop: session.shop },
    include: { 
      licenses: {
        include: { section: true }
      }
    }
  });

  if (!profile) {
    profile = await prisma.merchantProfile.create({
      data: { shop: session.shop },
      include: {
        licenses: {
          include: { section: true }
        }
      }
    });
  }

  // Fetch all purchase transaction histories
  const purchases = await prisma.purchase.findMany({
    where: { shop: session.shop },
    include: { section: true },
    orderBy: { purchasedAt: "desc" }
  });

  return Response.json({ profile, purchases });
};

export const action = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  
  // Query actual Shopify App Billing for all purchases made by this shop
  const shopifyPurchases = await getShopifyPurchasesList({ admin });
  const sections = await prisma.section.findMany();
  
  let profile = await prisma.merchantProfile.findUnique({ where: { shop: session.shop } });
  if (!profile) {
    profile = await prisma.merchantProfile.create({ data: { shop: session.shop } });
  }

  let restoredCount = 0;

  for (const shopifyPurchase of shopifyPurchases) {
    if (shopifyPurchase.status !== "ACTIVE") continue;

    // Resolve which local section matched the Shopify charge name
    const sectionName = shopifyPurchase.name.replace("Unlock Section: ", "");
    const matchedSection = sections.find(s => s.name === sectionName);

    if (matchedSection) {
      const amount = parseFloat(shopifyPurchase.price.amount);
      const currency = shopifyPurchase.price.currencyCode || "USD";

      // 1. Sync Purchase record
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

      // 2. Sync License record
      const existingLicense = await prisma.license.findUnique({
        where: {
          sectionId_shop: {
            sectionId: matchedSection.id,
            shop: session.shop
          }
        }
      });

      if (!existingLicense || existingLicense.status !== "active") {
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
        restoredCount++;
      }
    }
  }

  await logAudit({ 
    shop: session.shop, 
    action: "Restored Shopify Purchases", 
    details: `${restoredCount} licenses restored / updated from Shopify Billing API` 
  });

  return Response.json({ success: true, restoredCount });
};

export default function ProfilePage() {
  const { profile, purchases } = useLoaderData();
  const submit = useSubmit();

  const handleRestore = () => {
    submit({}, { method: "post" });
  };

  const purchaseRows = purchases.map(purchase => [
    purchase.section?.name || "Unknown Section",
    new Date(purchase.purchasedAt).toLocaleDateString(),
    `$${purchase.amount.toFixed(2)} ${purchase.currency}`,
    <Badge tone={purchase.status === "completed" ? "success" : "attention"}>
      {purchase.status.toUpperCase()}
    </Badge>,
    <Badge tone="info">ACTIVE</Badge>
  ]);

  return (
    <Page title="My Profile" backAction={{ content: "Dashboard", url: "/app" }}>
      <Layout>
        {/* Left Column: Account details */}
        <Layout.Section>
          <BlockStack gap="500">
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingMd">Account Details</Text>
                <InlineStack align="space-between">
                  <Text tone="subdued">Store Domain</Text>
                  <Text fontWeight="semibold">{profile.shop}</Text>
                </InlineStack>
                <InlineStack align="space-between">
                  <Text tone="subdued">Owned Sections</Text>
                  <Text fontWeight="semibold">{profile.licenses.filter(l => l.status === 'active').length}</Text>
                </InlineStack>
              </BlockStack>
            </Card>

            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingMd">Billing & Purchase History</Text>
                {purchaseRows.length > 0 ? (
                  <DataTable
                    columnContentTypes={['text', 'text', 'text', 'text', 'text']}
                    headings={['Section Name', 'Purchase Date', 'Amount Paid', 'Payment Status', 'License Status']}
                    rows={purchaseRows}
                  />
                ) : (
                  <Box padding="300">
                    <Text tone="subdued" alignment="center">No premium sections purchased yet.</Text>
                  </Box>
                )}
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
        
        {/* Right Column: Utilities */}
        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">Sync & Restore</Text>
              <Text as="p" tone="subdued">
                Sync your database licenses with Shopify's App Billing server. Use this if your purchased sections do not load.
              </Text>
              <Button primary onClick={handleRestore}>Sync Shopify Purchases</Button>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

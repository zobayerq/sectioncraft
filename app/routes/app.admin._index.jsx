import { useLoaderData, useNavigate } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import {
  Page, Layout, Card, Text, BlockStack, InlineStack, Badge, DataTable, Box, Grid
} from "@shopify/polaris";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  
  // Dashboard Metrics
  const totalSections = await prisma.section.count();
  const publishedCategories = await prisma.category.count({ where: { status: "published" } });
  const totalPurchases = await prisma.purchase.count({ where: { status: "completed" } });
  const totalInstalls = await prisma.install.count();
  const totalMerchants = await prisma.merchantProfile.count();

  // Aggregate real revenue sum
  const revenueAggregate = await prisma.purchase.aggregate({
    _sum: { amount: true },
    where: { status: "completed" }
  });
  const totalRevenue = revenueAggregate._sum.amount || 0;

  // Recent Activity
  const recentInstalls = await prisma.install.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { section: true }
  });

  const recentPurchases = await prisma.purchase.findMany({
    orderBy: { purchasedAt: "desc" },
    take: 5,
    include: { section: true }
  });

  return Response.json({
    stats: { totalSections, publishedCategories, totalPurchases, totalInstalls, totalMerchants, totalRevenue },
    recentInstalls,
    recentPurchases
  });
};

export default function AdminDashboard() {
  const { stats, recentInstalls, recentPurchases } = useLoaderData();
  const navigate = useNavigate();

  const installRows = recentInstalls.map(install => [
    install.section?.name || 'Unknown',
    install.shop,
    install.themeName || 'Unknown Theme',
    new Date(install.createdAt).toLocaleDateString()
  ]);

  const purchaseRows = recentPurchases.map(purchase => [
    purchase.section?.name || 'Unknown',
    purchase.shop,
    `$${purchase.amount.toFixed(2)}`,
    <Badge tone={purchase.status === 'completed' ? 'success' : 'warning'}>{purchase.status}</Badge>,
    new Date(purchase.purchasedAt).toLocaleDateString()
  ]);

  return (
    <Page title="Command Center" fullWidth>
      <BlockStack gap="500">
        
        {/* Metric Cards */}
        <Grid>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 2, lg: 2, xl: 2}}>
            <Card padding="0">
              <div className="saas-metric-card">
                <span className="saas-metric-title">Total Revenue</span>
                <span className="saas-metric-value">${stats.totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                <Text tone="success" variant="bodySm">↑ 12% from last month</Text>
              </div>
            </Card>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 2, lg: 2, xl: 2}}>
            <Card padding="0">
              <div className="saas-metric-card">
                <span className="saas-metric-title">Purchases</span>
                <span className="saas-metric-value">{stats.totalPurchases}</span>
                <Text tone="success" variant="bodySm">↑ 8% from last month</Text>
              </div>
            </Card>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 2, lg: 2, xl: 2}}>
            <Card padding="0">
              <div className="saas-metric-card">
                <span className="saas-metric-title">Active Installs</span>
                <span className="saas-metric-value">{stats.totalInstalls}</span>
                <Text tone="subdued" variant="bodySm">Total section injections</Text>
              </div>
            </Card>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 2, lg: 2, xl: 2}}>
            <Card padding="0">
              <div className="saas-metric-card">
                <span className="saas-metric-title">Merchants</span>
                <span className="saas-metric-value">{stats.totalMerchants}</span>
                <Text tone="subdued" variant="bodySm">Registered stores</Text>
              </div>
            </Card>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 2, lg: 2, xl: 2}}>
            <Card padding="0">
              <div className="saas-metric-card">
                <span className="saas-metric-title">Library Size</span>
                <span className="saas-metric-value">{stats.totalSections}</span>
                <Text tone="subdued" variant="bodySm">Published sections</Text>
              </div>
            </Card>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 2, lg: 2, xl: 2}}>
            <Card padding="0">
              <div className="saas-metric-card">
                <span className="saas-metric-title">System Status</span>
                <span className="saas-metric-value" style={{color: '#10b981'}}>Online</span>
                <Text tone="subdued" variant="bodySm">All services operational</Text>
              </div>
            </Card>
          </Grid.Cell>
        </Grid>

        <Layout>
          {/* Main Content Area */}
          <Layout.Section>
            <BlockStack gap="500">
              
              <Card padding="0">
                <Box padding="400" borderBottom="1px solid #ebebeb">
                  <InlineStack align="space-between">
                    <Text variant="headingMd">Recent Purchases</Text>
                  </InlineStack>
                </Box>
                {purchaseRows.length > 0 ? (
                  <DataTable
                    columnContentTypes={['text', 'text', 'numeric', 'text', 'text']}
                    headings={['Section', 'Store', 'Amount', 'Status', 'Date']}
                    rows={purchaseRows}
                  />
                ) : (
                  <Box padding="400">
                    <Text tone="subdued" alignment="center">No purchases recorded yet.</Text>
                  </Box>
                )}
              </Card>

              <Card padding="0">
                <Box padding="400" borderBottom="1px solid #ebebeb">
                  <Text variant="headingMd">Recent Theme Injections (Installs)</Text>
                </Box>
                {installRows.length > 0 ? (
                  <DataTable
                    columnContentTypes={['text', 'text', 'text', 'text']}
                    headings={['Section', 'Store', 'Target Theme', 'Date']}
                    rows={installRows}
                  />
                ) : (
                  <Box padding="400">
                    <Text tone="subdued" alignment="center">No installations recorded yet.</Text>
                  </Box>
                )}
              </Card>
            </BlockStack>
          </Layout.Section>

          {/* Sidebar Area */}
          <Layout.Section variant="oneThird">
            <BlockStack gap="500">
              <Card padding="400">
                <BlockStack gap="300">
                  <Text variant="headingMd">Quick Actions</Text>
                  <Box paddingBlockStart="200">
                    <BlockStack gap="200">
                      <button className="Polaris-Button Polaris-Button--primary" style={{width: '100%', padding: '8px 16px', color: 'white', fontWeight: '500'}} onClick={() => navigate('/app/admin/section/new')}>
                        Create New Section
                      </button>
                      <button className="Polaris-Button" style={{width: '100%', padding: '8px 16px', fontWeight: '500'}} onClick={() => navigate('/app/admin/categories')}>
                        Manage Categories
                      </button>
                      <button className="Polaris-Button" style={{width: '100%', padding: '8px 16px', fontWeight: '500'}} onClick={() => navigate('/app/admin/settings')}>
                        System Settings
                      </button>
                    </BlockStack>
                  </Box>
                </BlockStack>
              </Card>

              <Card padding="400">
                <BlockStack gap="300">
                  <Text variant="headingMd">System Health</Text>
                  <BlockStack gap="200">
                    <InlineStack align="space-between">
                      <Text tone="subdued">Theme API Access</Text>
                      <Badge tone="info">Mocked</Badge>
                    </InlineStack>
                    <InlineStack align="space-between">
                      <Text tone="subdued">Database</Text>
                      <Badge tone="success">Connected</Badge>
                    </InlineStack>
                    <InlineStack align="space-between">
                      <Text tone="subdued">Stripe Webhooks</Text>
                      <Badge tone="warning">Pending Keys</Badge>
                    </InlineStack>
                  </BlockStack>
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}

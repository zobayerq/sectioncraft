import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, Text, BlockStack, Grid } from "@shopify/polaris";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const analytics = await prisma.analyticsDaily.findMany({
    orderBy: { date: 'desc' },
    take: 30
  });
  return Response.json({ analytics });
};

export default function AdminAnalytics() {
  const { analytics } = useLoaderData();

  return (
    <Page title="Analytics Overview" fullWidth>
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card padding="400">
              <BlockStack gap="400">
                <Text variant="headingMd">30-Day Growth</Text>
                <div style={{ height: '300px', backgroundColor: '#f9fafb', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Text tone="subdued">Chart Visualization Placeholder (Use Recharts or Chart.js here)</Text>
                </div>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
        
        <Grid>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 3, xl: 3}}>
            <Card padding="0">
              <div className="saas-metric-card">
                <span className="saas-metric-title">Conversion Rate</span>
                <span className="saas-metric-value">4.2%</span>
                <Text tone="success" variant="bodySm">↑ 0.5% from last month</Text>
              </div>
            </Card>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 3, xl: 3}}>
            <Card padding="0">
              <div className="saas-metric-card">
                <span className="saas-metric-title">Avg Revenue Per User</span>
                <span className="saas-metric-value">$14.50</span>
                <Text tone="success" variant="bodySm">↑ $1.20 from last month</Text>
              </div>
            </Card>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 3, xl: 3}}>
            <Card padding="0">
              <div className="saas-metric-card">
                <span className="saas-metric-title">Churn Rate</span>
                <span className="saas-metric-value">0.8%</span>
                <Text tone="success" variant="bodySm">↓ 0.2% from last month</Text>
              </div>
            </Card>
          </Grid.Cell>
        </Grid>
      </BlockStack>
    </Page>
  );
}

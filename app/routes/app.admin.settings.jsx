import { redirect } from "react-router";
import { useLoaderData, useSubmit } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, TextField, FormLayout, Box, Text, BlockStack, Select } from "@shopify/polaris";
import { useState } from "react";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const settings = await prisma.globalSetting.findMany();
  
  const settingsMap = settings.reduce((acc, s) => {
    acc[s.key] = s.value;
    return acc;
  }, {});

  return Response.json({ settingsMap });
};

export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  
  for (const [key, value] of formData.entries()) {
    await prisma.globalSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value }
    });
  }

  return redirect("/app/admin/settings");
};

export default function GlobalSettings() {
  const { settingsMap } = useLoaderData();
  const submit = useSubmit();
  
  const [formData, setFormData] = useState({
    supportEmail: settingsMap.supportEmail || "",
    demoUrl: settingsMap.demoUrl || "",
    billingCurrency: settingsMap.billingCurrency || "USD",
    billingTestMode: settingsMap.billingTestMode || "true",
    billingDefaultPrice: settingsMap.billingDefaultPrice || "5.00"
  });

  const handleSave = () => {
    submit(formData, { method: "post" });
  };

  return (
    <Page 
      title="System Settings" 
      backAction={{ content: "Admin", url: "/app/admin" }}
      primaryAction={{ content: "Save Settings", onAction: handleSave, primary: true }}
    >
      <Layout>
        {/* Support Configuration */}
        <Layout.AnnotatedSection
          title="Support Configuration"
          description="Configure the email address where merchants can contact you for theme installation support or bug reports."
        >
          <Card padding="400">
            <FormLayout>
              <TextField 
                label="Support Email" 
                value={formData.supportEmail} 
                onChange={(v) => setFormData({...formData, supportEmail: v})} 
                autoComplete="off" 
                placeholder="support@sectioncraft.com"
                helpText="This will be displayed in the merchant's library."
              />
            </FormLayout>
          </Card>
        </Layout.AnnotatedSection>

        {/* Storefront Integration */}
        <Layout.AnnotatedSection
          title="Storefront Integration"
          description="Global settings for how your sections are presented to the merchants."
        >
          <Card padding="400">
            <FormLayout>
              <TextField 
                label="Global Demo Store URL" 
                value={formData.demoUrl} 
                onChange={(v) => setFormData({...formData, demoUrl: v})} 
                autoComplete="off" 
                placeholder="https://sectioncraft-demo.myshopify.com"
                helpText="The base URL where all your section previews are hosted."
              />
            </FormLayout>
          </Card>
        </Layout.AnnotatedSection>

        {/* Shopify Billing Integration */}
        <Layout.AnnotatedSection
          title="Shopify Billing Settings"
          description="Manage your Shopify App Billing integration settings for premium sections pricing."
        >
          <Card padding="400">
            <FormLayout>
              <Select 
                label="Billing Mode"
                options={[
                  { label: "Test Mode (Simulated Charges)", value: "true" },
                  { label: "Production Mode (Real Charges)", value: "false" }
                ]}
                value={formData.billingTestMode}
                onChange={(v) => setFormData({...formData, billingTestMode: v})}
              />
              <TextField 
                label="Default Pricing Currency" 
                value={formData.billingCurrency} 
                onChange={(v) => setFormData({...formData, billingCurrency: v})} 
                autoComplete="off" 
                placeholder="USD"
                helpText="Default standard currency code for App Billing."
              />
              <TextField 
                label="Default Section Price ($)" 
                type="number"
                value={formData.billingDefaultPrice} 
                onChange={(v) => setFormData({...formData, billingDefaultPrice: v})} 
                autoComplete="off" 
                placeholder="5.00"
                helpText="Fallback default price for premium sections."
              />
            </FormLayout>
          </Card>
        </Layout.AnnotatedSection>
      </Layout>
    </Page>
  );
}

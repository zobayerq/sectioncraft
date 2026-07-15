import { useLoaderData, useFetcher, useNavigate, Link } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { ThemeInjectionService } from "../lib/theme.server";
import { useState } from "react";
import {
  Page, Layout, Card, Text, BlockStack, InlineStack, Badge, Button, Modal, Select, Banner, List, Box, Grid, Tabs, Scrollable, FormLayout, Checkbox, TextField
} from "@shopify/polaris";
import { createShopifyLiquidEngine, parseSchema } from "../lib/liquid-helpers";
import { useEffect } from "react";
import { getOptimizedImageUrl } from "../utils/media";
import { createShopifyBillingSession } from "../services/billing.server";

export const loader = async ({ request, params }) => {
  const { session, admin } = await authenticate.admin(request);
  
  const section = await prisma.section.findUnique({
    where: { slug: params.slug },
    include: { category: true, tags: true }
  });

  if (!section) throw new Response("Not Found", { status: 404 });

  // Fetch Merchant's Themes for the modal
  const themeService = new ThemeInjectionService(session);
  const themes = await themeService.getThemes();

  // Check if merchant has a real License in the database
  let isOwned = !section.isPremium;
  if (section.isPremium) {
    const license = await prisma.license.findUnique({
      where: {
        sectionId_shop: {
          sectionId: section.id,
          shop: session.shop
        }
      }
    });
    isOwned = !!(license && license.status === "active");
  }

  // Fetch past installs for this section by this shop
  const installs = await prisma.install.findMany({
    where: { shop: session.shop, sectionId: section.id }
  });

  // Fetch up to 3 related sections from the same category
  const relatedSections = await prisma.section.findMany({
    where: { 
      categoryId: section.categoryId, 
      NOT: { id: section.id },
      status: "published"
    },
    take: 3,
    select: {
      id: true,
      name: true,
      slug: true,
      isPremium: true,
      price: true,
      thumbnail: true,
      description: true
    }
  });

  return { section, themes, isOwned, installs, relatedSections, shop: session.shop };
};

export const action = async ({ request, params }) => {
  const { admin, session } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "purchase") {
    const sectionId = formData.get("sectionId");
    const section = await prisma.section.findUnique({ where: { id: sectionId } });

    if (!section) {
      return Response.json({ error: "Section not found" }, { status: 404 });
    }

    // Load billing settings for test mode
    const testModeSetting = await prisma.globalSetting.findUnique({
      where: { key: "billingTestMode" }
    });
    const isTestMode = testModeSetting ? testModeSetting.value === "true" : true;

    const returnUrl = `${process.env.SHOPIFY_APP_URL}/app/billing/callback?sectionId=${section.id}`;

    try {
      const billingSession = await createShopifyBillingSession({
        admin,
        name: `Unlock Section: ${section.name}`,
        price: section.price,
        returnUrl,
        isTest: isTestMode
      });

      return Response.json({ confirmationUrl: billingSession.confirmationUrl });
    } catch (err) {
      console.error("Failed to generate Shopify billing approval URL:", err);
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  return Response.json({});
};

export default function SectionDetail() {
  const { section, themes, isOwned, installs, relatedSections } = useLoaderData();
  const fetcher = useFetcher();
  const purchaseFetcher = useFetcher();
  const navigate = useNavigate();
  
  const [modalActive, setModalActive] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(themes.find(t => t.role === "main")?.id?.toString() || "");

  // Interactive Tab Controls
  const [activeMediaTab, setActiveMediaTab] = useState(0); // 0 = Screenshots/Video, 1 = Live Sandbox
  const [activeInfoTab, setActiveInfoTab] = useState(0); // 0 = Features, 1 = How to Install, 2 = Changelog
  const [previewMode, setPreviewMode] = useState("desktop"); // desktop, tablet, mobile

  // Extract gallery images
  const galleryImages = section.screenshots ? section.screenshots.split(",").map(url => url.trim()) : [];
  const allMedia = [
    ...(section.previewImage ? [{ type: 'image', url: section.previewImage, label: 'Desktop Preview' }] : []),
    ...(section.thumbnail ? [{ type: 'image', url: section.thumbnail, label: 'Thumbnail' }] : []),
    ...(section.previewVideo ? [{ type: 'video', url: section.previewVideo, label: 'Video Demo' }] : []),
    ...galleryImages.map((url, i) => ({ type: 'image', url, label: `Gallery Image ${i + 1}` }))
  ];
  
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);

  const toggleModal = () => setModalActive(!modalActive);

  const isInstalling = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "install";
  const isPurchasing = purchaseFetcher.state !== "idle" && purchaseFetcher.formData?.get("intent") === "purchase";
  const actionData = fetcher.data;

  // Iframe breakout for Shopify Billing Redirect
  useEffect(() => {
    if (purchaseFetcher.data?.confirmationUrl) {
      window.top.location.href = purchaseFetcher.data.confirmationUrl;
    }
  }, [purchaseFetcher.data]);

  const handleInstall = () => {
    fetcher.submit({
      intent: "install",
      themeId: selectedTheme,
      sectionId: section.id
    }, { method: "post", action: "/app/api/install" });
  };

  const handlePurchase = () => {
    purchaseFetcher.submit({
      intent: "purchase",
      sectionId: section.id
    }, { method: "post" });
  };

  const [previewHtml, setPreviewHtml] = useState("");
  const [customizerSettings, setCustomizerSettings] = useState({});
  const [schemaSettings, setSchemaSettings] = useState([]);

  const engine = createShopifyLiquidEngine();

  const mockContext = {
    section: {
      id: section.id || "mock-section-id",
      settings: {},
      blocks: [
        {
          id: "mock-1",
          settings: {
            image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff",
            heading: "Summer Mega Sale\nUp to 50% Off",
            subheading: "Limited time offer",
            button_text: "Shop Now"
          }
        },
        {
          id: "mock-2",
          settings: {
            image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30",
            heading: "New Arrivals Collection\nExplore Luxury watches",
            subheading: "Exclusive style trends",
            button_text: "Explore Now"
          }
        }
      ]
    }
  };

  useEffect(() => {
    const schema = parseSchema(section.liquidCode);
    if (schema && schema.settings) {
      setSchemaSettings(schema.settings);
      const defaults = {};
      schema.settings.forEach(setting => {
        defaults[setting.id] = setting.default !== undefined ? setting.default : "";
      });
      setCustomizerSettings(defaults);
    }
  }, [section.liquidCode]);

  useEffect(() => {
    const renderPreview = async () => {
      if (!section.liquidCode) return;
      try {
        const strippedLiquid = section.liquidCode.replace(/{%\s*schema\s*%}[\s\S]*?{%\s*endschema\s*%}/g, '');
        const renderContext = {
          ...mockContext,
          section: {
            ...mockContext.section,
            settings: customizerSettings
          }
        };
        const html = await engine.parseAndRender(strippedLiquid, renderContext);
        
        const fullHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              body { margin: 0; font-family: sans-serif; }
              ${section.cssCode || ""}
            </style>
          </head>
          <body>
            ${html}
            <script>
              try {
                ${section.jsCode || ""}
              } catch(e) { console.error('JS Error in Sandbox:', e); }
            </script>
          </body>
          </html>
        `;
        setPreviewHtml(fullHtml);
      } catch (err) {
        setPreviewHtml(`<html><body><div style="color:red; padding:20px; font-family:sans-serif;">Liquid Error: ${err.message}</div></body></html>`);
      }
    };
    renderPreview();
  }, [section.liquidCode, section.cssCode, section.jsCode, customizerSettings]);

  const mediaTabs = [
    { id: 'gallery', content: 'Gallery & Media' },
    { id: 'sandbox', content: 'Interactive Sandbox' }
  ];

  const infoTabs = [
    { id: 'features', content: 'Features & Documentation' },
    { id: 'install', content: 'Installation Guide' },
    { id: 'changelog', content: 'Changelog & History' }
  ];

  return (
    <Page 
      title={section.name}
      backAction={{ content: "Library", url: "/app/library" }}
      fullWidth
    >
      <BlockStack gap="600">
        
        {/* Main Details Panel */}
        <Layout>
          
          {/* Left Column: Visual Hub */}
          <Layout.Section>
            <BlockStack gap="400">
              
              {/* Media Toggle Tabs */}
              <Tabs tabs={mediaTabs} selected={activeMediaTab} onSelect={setActiveMediaTab} />
              
              {activeMediaTab === 0 ? (
                /* Media Viewer */
                <Card padding="0">
                  <div style={{ backgroundColor: '#090a0f', borderRadius: '12px 12px 0 0', overflow: 'hidden', height: '480px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                    {allMedia.length > 0 ? (
                      allMedia[activeMediaIndex].type === 'video' ? (
                        <iframe 
                          src={allMedia[activeMediaIndex].url} 
                          title="Video Demo" 
                          style={{ width: '100%', height: '100%', border: 'none' }}
                          allow="autoplay; encrypted-media" 
                          allowFullScreen
                        />
                      ) : (
                        <img 
                          src={getOptimizedImageUrl(allMedia[activeMediaIndex].url, 1000)} 
                          alt="Section View" 
                          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                        />
                      )
                    ) : (
                      <Text tone="subdued">No preview media uploaded.</Text>
                    )}
                  </div>
                  
                  {/* Thumbnail Row */}
                  {allMedia.length > 1 && (
                    <Box padding="300" borderTop="1px solid #ebebeb">
                      <InlineStack gap="200" wrap={false}>
                        {allMedia.map((media, idx) => (
                          <button
                            key={idx}
                            onClick={() => setActiveMediaIndex(idx)}
                            style={{
                              width: '72px',
                              height: '48px',
                              borderRadius: '6px',
                              overflow: 'hidden',
                              border: activeMediaIndex === idx ? '2px solid #000' : '1px solid #dfe3e8',
                              padding: 0,
                              cursor: 'pointer',
                              backgroundColor: '#fff'
                            }}
                          >
                            {media.type === 'video' ? (
                              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f4f6f8', fontSize: '10px' }}>
                                🎥 Video
                              </div>
                            ) : (
                              <img src={getOptimizedImageUrl(media.url, 150)} alt="Thumb" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            )}
                          </button>
                        ))}
                      </InlineStack>
                    </Box>
                  )}
                </Card>
              ) : (
                /* Live Sandbox */
                <Card padding="400">
                  <div style={{ display: 'flex', gap: '24px', height: '480px' }}>
                    
                    {/* Left Panel: Simulator Frame */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <InlineStack align="space-between" blockAlign="center">
                        <Text tone="subdued">Interactive live preview sandbox.</Text>
                        <InlineStack gap="200">
                          <Button pressed={previewMode === 'mobile'} onClick={() => setPreviewMode('mobile')} size="micro">Mobile</Button>
                          <Button pressed={previewMode === 'tablet'} onClick={() => setPreviewMode('tablet')} size="micro">Tablet</Button>
                          <Button pressed={previewMode === 'desktop'} onClick={() => setPreviewMode('desktop')} size="micro">Desktop</Button>
                        </InlineStack>
                      </InlineStack>
                      
                      <div style={{
                        flex: 1,
                        display: 'flex',
                        justifyContent: 'center',
                        backgroundColor: '#f6f6f7',
                        padding: '16px',
                        borderRadius: '8px',
                        overflow: 'hidden'
                      }}>
                        <iframe
                          srcDoc={previewHtml}
                          title="Sandbox Preview"
                          style={{
                            width: previewMode === 'mobile' ? '320px' : previewMode === 'tablet' ? '600px' : '100%',
                            height: '100%',
                            border: '1px solid #dfe3e8',
                            backgroundColor: '#ffffff',
                            borderRadius: '6px',
                            boxShadow: 'var(--saas-shadow-md)',
                            transition: 'width 0.3s ease'
                          }}
                        />
                      </div>
                    </div>

                  </div>
                </Card>
              )}

            </BlockStack>
          </Layout.Section>

          {/* Right Column: Checkout & Configuration Details */}
          <Layout.Section variant="oneThird">
            <BlockStack gap="500">
              
              {/* Core Acquisition Card */}
              <Card padding="500">
                <BlockStack gap="400">
                  <InlineStack align="space-between" blockAlign="center">
                    <Text variant="headingLg">Lifetime Access</Text>
                    {section.isPremium ? (
                      <Badge tone="info" size="large">${section.price}</Badge>
                    ) : (
                      <Badge tone="success" size="large">Free</Badge>
                    )}
                  </InlineStack>
                  
                  <Text tone="subdued">{section.description || "No short description provided."}</Text>
                  
                  {isOwned ? (
                    <Button size="large" primary fullWidth onClick={toggleModal}>
                      Add to Theme
                    </Button>
                  ) : (
                    <BlockStack gap="200">
                      <Button size="large" primary fullWidth onClick={handlePurchase} loading={isPurchasing}>
                        Unlock for ${section.price}
                      </Button>
                    </BlockStack>
                  )}
                  
                  <InlineStack align="center" gap="100">
                    <span style={{ fontSize: '12px' }}>🔒 Secure installation</span>
                    <span style={{ color: '#ccc' }}>•</span>
                    <span style={{ fontSize: '12px' }}>⚡ Fully editable in Shopify Theme Editor</span>
                  </InlineStack>
                </BlockStack>
              </Card>

              {/* Technical Specifications */}
              <Card padding="400">
                <BlockStack gap="300">
                  <Text variant="headingSm">Specifications</Text>
                  <BlockStack gap="200">
                    <InlineStack align="space-between">
                      <Text tone="subdued">Category</Text>
                      <Text fontWeight="semibold">{section.category?.name || "Uncategorized"}</Text>
                    </InlineStack>
                    <InlineStack align="space-between">
                      <Text tone="subdued">Current Version</Text>
                      <Badge tone="info">v{section.version || "1.0.0"}</Badge>
                    </InlineStack>
                    <InlineStack align="space-between">
                      <Text tone="subdued">Compatibility</Text>
                      <Text fontWeight="semibold">{section.compatibility || "Dawn 10.0+ / Online Store 2.0"}</Text>
                    </InlineStack>
                  </BlockStack>
                </BlockStack>
              </Card>

            </BlockStack>
          </Layout.Section>
        </Layout>

        {/* Bottom Panel: Expanded Documentation Tabs */}
        <Layout>
          <Layout.Section>
            <Card padding="0">
              <Tabs tabs={infoTabs} selected={activeInfoTab} onSelect={setActiveInfoTab} />
              <Box padding="500">
                
                {activeInfoTab === 0 && (
                  <BlockStack gap="400">
                    <Text variant="headingMd">Section Overview</Text>
                    <Text as="p">{section.longDescription || "No detailed specifications have been uploaded for this section yet."}</Text>
                    
                    {section.features && (
                      <Box paddingBlockStart="300">
                        <Text variant="headingSm">Features Include:</Text>
                        <Box paddingBlockStart="200">
                          <List>
                            {section.features.split('\n').filter(f => f.trim()).map((f, i) => (
                              <List.Item key={i}>{f}</List.Item>
                            ))}
                          </List>
                        </Box>
                      </Box>
                    )}
                  </BlockStack>
                )}

                {activeInfoTab === 1 && (
                  <BlockStack gap="400">
                    <Text variant="headingMd">How to Install & Configure</Text>
                    <Text as="p" style={{ whiteSpace: 'pre-wrap' }}>
                      {section.installGuide || "Click 'Add to Theme' to inject this section directly into your theme files automatically.\n\nOnce installed, go to Shopify Admin > Online Store > Themes > Customize. Under 'Add Section', search for this section's name to insert and configure settings."}
                    </Text>
                  </BlockStack>
                )}

                {activeInfoTab === 2 && (
                  <BlockStack gap="400">
                    <Text variant="headingMd">Changelog & Update History</Text>
                    <Text as="p" style={{ whiteSpace: 'pre-wrap' }}>
                      {section.changelog || `v${section.version || "1.0.0"} - Initial Release.`}
                    </Text>
                  </BlockStack>
                )}

              </Box>
            </Card>
          </Layout.Section>
        </Layout>

        {/* Related Sections Panel */}
        {relatedSections.length > 0 && (
          <BlockStack gap="400">
            <Text variant="headingLg">You Might Also Like</Text>
            <Grid>
              {relatedSections.map(rel => (
                <Grid.Cell key={rel.id} columnSpan={{xs: 6, sm: 6, md: 4, lg: 4, xl: 4}}>
                  <Card padding="0">
                    <Box padding="400">
                      <BlockStack gap="300">
                        {rel.thumbnail ? (
                          <div style={{ height: '140px', borderRadius: '6px', overflow: 'hidden', backgroundColor: '#f4f6f8' }}>
                            <img src={getOptimizedImageUrl(rel.thumbnail, 400)} alt={rel.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        ) : (
                          <div style={{ height: '140px', backgroundColor: '#f4f6f8', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Text color="subdued">Preview</Text>
                          </div>
                        )}
                        <InlineStack align="space-between">
                          <Text variant="headingSm">{rel.name}</Text>
                          {rel.isPremium ? (
                            <Badge tone="info">${rel.price}</Badge>
                          ) : (
                            <Badge tone="success">Free</Badge>
                          )}
                        </InlineStack>
                        <Button fullWidth onClick={() => navigate(`/app/library/section/${rel.slug}`)}>
                          View Section
                        </Button>
                      </BlockStack>
                    </Box>
                  </Card>
                </Grid.Cell>
              ))}
            </Grid>
          </BlockStack>
        )}

      </BlockStack>

      <Modal
        open={modalActive}
        onClose={toggleModal}
        title={`Install ${section.name}`}
        primaryAction={{
          content: 'Install Now',
          onAction: handleInstall,
          loading: isInstalling
        }}
        secondaryActions={[{ content: 'Cancel', onAction: toggleModal }]}
      >
        <Modal.Section>
          <BlockStack gap="400">
            {actionData?.error && (
              <Banner tone="critical">{actionData.error}</Banner>
            )}
            {actionData?.success && (
              <Banner tone="success">Successfully installed to your theme!</Banner>
            )}
            <Select
              label="Select Theme"
              options={themes.map(t => ({
                label: `${t.name} ${t.role === 'main' ? '(Live)' : ''}`,
                value: t.id.toString()
              }))}
              value={selectedTheme}
              onChange={setSelectedTheme}
              helpText="This will automatically inject the section files securely."
            />
          </BlockStack>
        </Modal.Section>
      </Modal>
    </Page>
  );
}

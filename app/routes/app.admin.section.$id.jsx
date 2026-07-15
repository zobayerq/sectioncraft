import { redirect, useLoaderData, useSubmit, useNavigation } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { useState, useRef, useEffect } from "react";
import Editor from '@monaco-editor/react';
import {
  Page, Layout, Card, TextField, FormLayout, Button, Select, BlockStack, Checkbox, Text, InlineStack, Tabs, Box, Divider, Scrollable, Badge, DropZone, Thumbnail
} from "@shopify/polaris";
import { createShopifyLiquidEngine } from "../lib/liquid-helpers";
import { MediaUploader } from "../components/MediaUploader";

export const loader = async ({ request, params }) => {
  await authenticate.admin(request);
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });
  const tags = await prisma.tag.findMany({ orderBy: { name: "asc" } });
  
  let section = null;
  if (params.id !== "new") {
    section = await prisma.section.findUnique({ 
      where: { id: params.id },
      include: { tags: true } 
    });
    if (!section) throw new Response("Not Found", { status: 404 });
  }

  return Response.json({ section, categories, tags });
};

export const action = async ({ request, params }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "delete") {
    await prisma.section.delete({ where: { id: params.id } });
    return redirect("/app/admin/sections");
  }

  const name = formData.get("name");
  const slug = formData.get("slug") || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

  // Handle Tags mapping
  const tagIds = formData.getAll("tags[]");

  const data = {
    name,
    slug,
    description: formData.get("description"),
    longDescription: formData.get("longDescription"),
    blockHandle: formData.get("blockHandle"),
    version: formData.get("version"),
    categoryId: formData.get("categoryId"),
    price: parseFloat(formData.get("price") || "0"),
    isPremium: formData.get("isPremium") === "true",
    isFeatured: formData.get("isFeatured") === "true",
    isNew: formData.get("isNew") === "true",
    isLimitedTime: formData.get("isLimitedTime") === "true",
    status: formData.get("status"),
    sortOrder: parseInt(formData.get("sortOrder") || "0"),
    features: formData.get("features"),
    compatibility: formData.get("compatibility"),
    installGuide: formData.get("installGuide"),
    changelog: formData.get("changelog"),
    thumbnail: formData.get("thumbnail"),
    previewImage: formData.get("previewImage"),
    previewVideo: formData.get("previewVideo"),
    previewGif: formData.get("previewGif"),
    screenshots: formData.get("screenshots"),
    seoTitle: formData.get("seoTitle"),
    seoDescription: formData.get("seoDescription"),
    liquidCode: formData.get("liquidCode"),
    cssCode: formData.get("cssCode"),
    jsCode: formData.get("jsCode"),
  };

  const availableUntilStr = formData.get("availableUntil");
  if (data.isLimitedTime && availableUntilStr) {
    data.availableUntil = new Date(availableUntilStr);
  } else {
    data.availableUntil = null;
  }

  if (params.id === "new") {
    const newSection = await prisma.section.create({ 
      data: {
        ...data,
        tags: { connect: tagIds.map(id => ({ id })) }
      } 
    });
    // Create initial version
    await prisma.sectionVersion.create({
      data: {
        sectionId: newSection.id,
        version: newSection.version,
        changelog: "Initial creation",
        liquidCode: data.liquidCode,
        cssCode: data.cssCode,
        jsCode: data.jsCode
      }
    });
    return redirect(`/app/admin/section/${newSection.id}`);
  } else {
    await prisma.section.update({ 
      where: { id: params.id }, 
      data: {
        ...data,
        tags: { set: tagIds.map(id => ({ id })) } // Replace all tags
      } 
    });
    // Create a new version snapshot
    await prisma.sectionVersion.create({
      data: {
        sectionId: params.id,
        version: data.version,
        changelog: "Updated via IDE",
        liquidCode: data.liquidCode,
        cssCode: data.cssCode,
        jsCode: data.jsCode
      }
    });
  }

  return Response.json({ success: true });
};

export default function EditSection() {
  const { section, categories, tags } = useLoaderData();
  const submit = useSubmit();
  const nav = useNavigation();
  const isSaving = nav.state !== "idle" && nav.formData?.get("intent") === "save";

  // IDE State
  const [selectedTab, setSelectedTab] = useState(0);
  const [liquidCode, setLiquidCode] = useState(section?.liquidCode || "<!-- Write Liquid Here -->\n{% schema %}\n{\n  \"name\": \"New Section\",\n  \"target\": \"section\",\n  \"settings\": []\n}\n{% endschema %}");
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewMode, setPreviewMode] = useState("desktop");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Form State
  const [formData, setFormData] = useState({
    name: section?.name || "",
    slug: section?.slug || "",
    description: section?.description || "",
    longDescription: section?.longDescription || "",
    blockHandle: section?.blockHandle || "",
    version: section?.version || "1.0.0",
    categoryId: section?.categoryId || (categories[0]?.id || ""),
    price: (section?.price || 0).toString(),
    isPremium: section?.isPremium || false,
    isFeatured: section?.isFeatured || false,
    isNew: section?.isNew || false,
    isLimitedTime: section?.isLimitedTime || false,
    availableUntil: section?.availableUntil ? new Date(section.availableUntil).toISOString().slice(0,16) : "",
    status: section?.status || "published",
    sortOrder: (section?.sortOrder || 0).toString(),
    features: section?.features || "",
    compatibility: section?.compatibility || "",
    installGuide: section?.installGuide || "",
    changelog: section?.changelog || "",
    thumbnail: section?.thumbnail || "",
    previewImage: section?.previewImage || "",
    previewVideo: section?.previewVideo || "",
    previewGif: section?.previewGif || "",
    screenshots: section?.screenshots || "",
    seoTitle: section?.seoTitle || "",
    seoDescription: section?.seoDescription || "",
    selectedTags: section?.tags?.map(t => t.id) || []
  });

  const getInitialPreset = () => {
    if (!section?.isPremium) return "free";
    const p = parseFloat(section.price || "0");
    if (p === 1) return "1";
    if (p === 2) return "2";
    if (p === 5) return "5";
    return "custom";
  };
  const [pricePreset, setPricePreset] = useState(getInitialPreset());

  const engine = createShopifyLiquidEngine();

  const mockContext = {
    section: {
      id: section?.id || "mock-section-id",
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
    // Generate Live Preview
    const renderPreview = async () => {
      try {
        // Strip schema block for safe rendering
        const strippedLiquid = liquidCode.replace(/{%\s*schema\s*%}[\s\S]*?{%\s*endschema\s*%}/g, '');
        // Compile Liquid
        const html = await engine.parseAndRender(strippedLiquid, mockContext);
        
        // Wrap in a full document (any style/script inside the Liquid code renders natively)
        const fullHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              body { margin: 0; font-family: sans-serif; }
            </style>
          </head>
          <body>
            ${html}
          </body>
          </html>
        `;
        setPreviewHtml(fullHtml);
      } catch (err) {
        setPreviewHtml(`<html><body><div style="color:red; padding:20px; font-family:sans-serif;">Liquid Error: ${err.message}</div></body></html>`);
      }
    };
    
    // Debounce the preview generation
    const timeout = setTimeout(renderPreview, 500);
    return () => clearTimeout(timeout);
  }, [liquidCode]);

  const handleSave = () => {
    const data = new FormData();
    data.append("intent", "save");
    Object.keys(formData).forEach(key => {
      if (key === "selectedTags") {
        formData.selectedTags.forEach(t => data.append("tags[]", t));
      } else {
        data.append(key, formData[key]);
      }
    });
    data.append("liquidCode", liquidCode);
    data.append("cssCode", "");
    data.append("jsCode", "");
    
    submit(data, { method: "post" });
  };

  const tabs = [
    { id: 'liquid', content: 'Liquid Code', accessibilityLabel: 'Liquid Code' },
    { id: 'settings', content: 'Section Settings', accessibilityLabel: 'Section Settings' },
  ];

  return (
    <Page 
      fullWidth
      title={section ? `Editing: ${section.name}` : "New Section Builder"} 
      backAction={{ content: "Dashboard", url: "/app/admin" }}
      primaryAction={{ content: "Save & Version", onAction: handleSave, loading: isSaving }}
      secondaryActions={
        section ? [
          { content: "Clone Section", onAction: () => alert("Clone API pending") },
          { content: "Delete", destructive: true, onAction: () => { if(confirm('Sure?')) submit({intent: 'delete'}, {method: 'post'}) } }
        ] : []
      }
    >
      <Layout>
        {/* Editor Pane */}
        <Layout.Section variant="oneHalf">
          <Card padding="0">
            <Tabs tabs={tabs} selected={selectedTab} onSelect={setSelectedTab} fitted />
            <Box padding="0">
              <div style={{ height: '70vh', borderTop: '1px solid #ebebeb' }}>
                {selectedTab === 0 && isMounted && (
                  <Editor
                    height="100%"
                    language="html" // Monaco doesn't natively support liquid syntax highlighting well without extensions, HTML is closest
                    theme="vs-dark"
                    value={liquidCode}
                    onChange={setLiquidCode}
                    options={{ minimap: { enabled: false }, fontSize: 14 }}
                  />
                )}
                {selectedTab === 1 && (
                  <Scrollable style={{ height: '70vh', padding: '20px' }}>
                    <FormLayout>
                      <FormLayout.Group>
                        <TextField label="Name" value={formData.name} onChange={(v) => setFormData({...formData, name: v})} autoComplete="off" />
                        <TextField label="Block Handle" value={formData.blockHandle} onChange={(v) => setFormData({...formData, blockHandle: v})} autoComplete="off" />
                      </FormLayout.Group>
                      
                      <FormLayout.Group>
                        <Select label="Category" options={categories.map(c => ({label: c.name, value: c.id}))} value={formData.categoryId} onChange={(v) => setFormData({...formData, categoryId: v})} />
                        <TextField label="Version" value={formData.version} onChange={(v) => setFormData({...formData, version: v})} autoComplete="off" />
                      </FormLayout.Group>

                      <Select 
                        label="Tags (Select one for now)" 
                        options={tags.map(t => ({label: t.name, value: t.id}))} 
                        value={formData.selectedTags[0] || ""} 
                        onChange={(v) => {
                          setFormData({...formData, selectedTags: [v]});
                        }} 
                      />

                      <TextField label="Short Description" value={formData.description} onChange={(v) => setFormData({...formData, description: v})} multiline={2} autoComplete="off" />
                      <TextField label="Long Description / Details" value={formData.longDescription} onChange={(v) => setFormData({...formData, longDescription: v})} multiline={4} autoComplete="off" />
                      
                      <Divider />
                      <Text variant="headingSm">Media Assets (Cloudinary CDN)</Text>
                      
                      <FormLayout.Group>
                        <MediaUploader
                          label="Thumbnail Image"
                          value={formData.thumbnail}
                          onUploadSuccess={(res) => setFormData({...formData, thumbnail: res.secure_url})}
                          onDeleteSuccess={() => setFormData({...formData, thumbnail: ""})}
                        />
                        <MediaUploader
                          label="Cover Image (Desktop Preview)"
                          value={formData.previewImage}
                          onUploadSuccess={(res) => setFormData({...formData, previewImage: res.secure_url})}
                          onDeleteSuccess={() => setFormData({...formData, previewImage: ""})}
                        />
                      </FormLayout.Group>

                      <FormLayout.Group>
                        <MediaUploader
                          label="Preview Video (Optional)"
                          value={formData.previewVideo}
                          resourceType="video"
                          accept="video/*"
                          onUploadSuccess={(res) => setFormData({...formData, previewVideo: res.secure_url})}
                          onDeleteSuccess={() => setFormData({...formData, previewVideo: ""})}
                        />
                        <MediaUploader
                          label="Preview GIF (Optional)"
                          value={formData.previewGif}
                          onUploadSuccess={(res) => setFormData({...formData, previewGif: res.secure_url})}
                          onDeleteSuccess={() => setFormData({...formData, previewGif: ""})}
                        />
                      </FormLayout.Group>

                      <BlockStack gap="200">
                        <MediaUploader
                          label="Add Image to Gallery Carousel"
                          value=""
                          onUploadSuccess={(res) => {
                            const current = formData.screenshots ? formData.screenshots.split(",") : [];
                            current.push(res.secure_url);
                            setFormData({...formData, screenshots: current.join(",")});
                          }}
                          onDeleteSuccess={() => {}}
                        />
                        
                        {formData.screenshots && (
                          <Box padding="300" background="bg-surface-secondary" borderRadius="8px">
                            <BlockStack gap="200">
                              <Text variant="bodySm" fontWeight="semibold">Current Gallery Items ({formData.screenshots.split(",").filter(s => s.trim()).length})</Text>
                              <InlineStack gap="200">
                                {formData.screenshots.split(",").filter(s => s.trim()).map((url, i) => (
                                  <div key={i} style={{ position: 'relative', width: '60px', height: '40px', border: '1px solid #ebebeb', borderRadius: '4px', overflow: 'hidden' }}>
                                    <img src={url} alt="Gallery item" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const current = formData.screenshots.split(",").filter((_, idx) => idx !== i);
                                        setFormData({...formData, screenshots: current.join(",")});
                                      }}
                                      style={{
                                        position: 'absolute',
                                        top: 0,
                                        right: 0,
                                        background: 'rgba(224, 45, 60, 0.9)',
                                        color: 'white',
                                        border: 'none',
                                        cursor: 'pointer',
                                        fontSize: '8px',
                                        padding: '2px 4px',
                                        borderRadius: '0 0 0 4px',
                                        fontWeight: 'bold'
                                      }}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </InlineStack>
                            </BlockStack>
                          </Box>
                        )}
                      </BlockStack>

                      <Divider />
                      <Text variant="headingSm">Documentation & Changelog</Text>
                      <TextField label="Features (One per line)" value={formData.features} onChange={(v) => setFormData({...formData, features: v})} multiline={3} autoComplete="off" />
                      <TextField label="Compatibility Information" value={formData.compatibility} onChange={(v) => setFormData({...formData, compatibility: v})} autoComplete="off" placeholder="Dawn 12.0+, Refresh, Sense" />
                      <TextField label="Installation Guide" value={formData.installGuide} onChange={(v) => setFormData({...formData, installGuide: v})} multiline={4} autoComplete="off" />
                      <TextField label="Changelog" value={formData.changelog} onChange={(v) => setFormData({...formData, changelog: v})} multiline={3} autoComplete="off" />

                      <Divider />
                      <Text variant="headingSm">Commerce & Status</Text>
                      <FormLayout.Group>
                        <Select 
                          label="Pricing Strategy" 
                          options={[
                            {label: 'Free', value: 'free'},
                            {label: '$1.00 Preset', value: '1'},
                            {label: '$2.00 Preset', value: '2'},
                            {label: '$5.00 Preset', value: '5'},
                            {label: 'Custom Price', value: 'custom'}
                          ]} 
                          value={pricePreset} 
                          onChange={(v) => {
                            setPricePreset(v);
                            if (v === 'free') {
                              setFormData(prev => ({...prev, isPremium: false, price: "0"}));
                            } else if (v === 'custom') {
                              setFormData(prev => ({...prev, isPremium: true}));
                            } else {
                              setFormData(prev => ({...prev, isPremium: true, price: v}));
                            }
                          }}
                        />
                        {pricePreset === 'custom' && (
                          <TextField 
                            label="Custom Price ($)" 
                            type="number" 
                            value={formData.price} 
                            onChange={(v) => setFormData(prev => ({...prev, price: v}))} 
                            autoComplete="off" 
                          />
                        )}
                      </FormLayout.Group>

                      <FormLayout.Group>
                        <Select label="Status" options={[{label: 'Published', value: 'published'}, {label: 'Draft', value: 'draft'}, {label: 'Archived', value: 'archived'}]} value={formData.status} onChange={(v) => setFormData({...formData, status: v})} />
                        <TextField label="Sort Order" type="number" value={formData.sortOrder} onChange={(v) => setFormData({...formData, sortOrder: v})} autoComplete="off" />
                      </FormLayout.Group>
                    </FormLayout>
                  </Scrollable>
                )}
              </div>
            </Box>
          </Card>
        </Layout.Section>

        {/* Live Preview Pane */}
        <Layout.Section variant="oneHalf">
          <Card padding="400">
            <BlockStack gap="400">
              <InlineStack align="space-between">
                <Text variant="headingMd">Live Preview</Text>
                <InlineStack gap="200">
                  <Button pressed={previewMode === 'mobile'} onClick={() => setPreviewMode('mobile')} size="micro">Mobile</Button>
                  <Button pressed={previewMode === 'tablet'} onClick={() => setPreviewMode('tablet')} size="micro">Tablet</Button>
                  <Button pressed={previewMode === 'desktop'} onClick={() => setPreviewMode('desktop')} size="micro">Desktop</Button>
                </InlineStack>
              </InlineStack>
              
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                backgroundColor: '#f6f6f7',
                padding: '20px',
                borderRadius: '8px',
                height: 'calc(70vh - 60px)',
                overflow: 'hidden'
              }}>
                <iframe
                  srcDoc={previewHtml}
                  title="Live Preview"
                  style={{
                    width: previewMode === 'mobile' ? '375px' : previewMode === 'tablet' ? '768px' : '100%',
                    height: '100%',
                    border: '1px solid #dfe3e8',
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

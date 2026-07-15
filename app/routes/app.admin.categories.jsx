import { redirect } from "react-router";
import { useLoaderData, useSubmit } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import {
  Page, Layout, Card, IndexTable, Button, Badge, Text, Modal, TextField, FormLayout, Box, Filters, EmptySearchResult
} from "@shopify/polaris";
import { useState } from "react";
import { MediaUploader } from "../components/MediaUploader";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { sections: true } } }
  });
  return Response.json({ categories });
};

export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create") {
    const name = formData.get("name");
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    
    await prisma.category.create({
      data: {
        name,
        slug,
        description: formData.get("description"),
        icon: formData.get("icon"),
        image: formData.get("image"),
        color: formData.get("color"),
        sortOrder: parseInt(formData.get("sortOrder") || "0"),
      }
    });
  }

  return redirect("/app/admin/categories");
};

export default function AdminCategories() {
  const { categories } = useLoaderData();
  const submit = useSubmit();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', icon: '', image: '', color: '', sortOrder: '0' });
  const [queryValue, setQueryValue] = useState('');

  const filteredCategories = categories.filter(cat => 
    cat.name.toLowerCase().includes(queryValue.toLowerCase())
  );

  const rowMarkup = filteredCategories.map((cat, index) => (
    <IndexTable.Row id={cat.id} key={cat.id} position={index}>
      <IndexTable.Cell>
        <span style={{ fontSize: '18px' }}>{cat.icon || "—"}</span>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">{cat.name}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{cat.slug}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={cat.status === "published" ? "success" : "attention"}>{cat.status}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>{cat._count.sections}</IndexTable.Cell>
      <IndexTable.Cell>{cat.sortOrder}</IndexTable.Cell>
      <IndexTable.Cell>
        <Button url={`/app/admin/category/${cat.id}`} size="micro">Edit</Button>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const handleCreate = () => {
    submit({ ...formData, intent: 'create' }, { method: "post" });
    setIsModalOpen(false);
    setFormData({ name: '', description: '', icon: '', image: '', color: '', sortOrder: '0' });
  };

  const emptyStateMarkup = (
    <EmptySearchResult
      title="No categories found"
      description="Try changing the filters or search term"
      withIllustration
    />
  );

  return (
    <Page 
      title="Manage Categories" 
      fullWidth
      primaryAction={{ content: "New Category", onAction: () => setIsModalOpen(true), primary: true }}
    >
      <Layout>
        <Layout.Section>
          <Card padding="0">
            <Box padding="400" borderBottom="1px solid #ebebeb">
              <Filters
                queryValue={queryValue}
                filters={[]}
                onQueryChange={setQueryValue}
                onQueryClear={() => setQueryValue('')}
                onClearAll={() => setQueryValue('')}
              />
            </Box>
            <IndexTable
              resourceName={{ singular: 'category', plural: 'categories' }}
              itemCount={filteredCategories.length}
              headings={[
                { title: 'Icon' },
                { title: 'Name' },
                { title: 'Slug' },
                { title: 'Status' },
                { title: 'Sections' },
                { title: 'Sort Order' },
                { title: 'Action' },
              ]}
              selectable={false}
              emptyState={emptyStateMarkup}
            >
              {rowMarkup}
            </IndexTable>
          </Card>
        </Layout.Section>
      </Layout>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create New Category"
        primaryAction={{ content: "Create", onAction: handleCreate }}
        secondaryActions={[{ content: "Cancel", onAction: () => setIsModalOpen(false) }]}
      >
        <Modal.Section>
          <FormLayout>
            <TextField label="Name" value={formData.name} onChange={(v) => setFormData({...formData, name: v})} autoComplete="off" />
            <TextField label="Description" value={formData.description} onChange={(v) => setFormData({...formData, description: v})} multiline={3} autoComplete="off" />
            <TextField label="Icon (Emoji)" value={formData.icon} onChange={(v) => setFormData({...formData, icon: v})} autoComplete="off" />
            <MediaUploader
              label="Category Cover Image (Cloudinary)"
              value={formData.image}
              onUploadSuccess={(res) => setFormData({...formData, image: res.secure_url})}
              onDeleteSuccess={() => setFormData({...formData, image: ""})}
            />
            <TextField label="Color (Hex)" value={formData.color} onChange={(v) => setFormData({...formData, color: v})} autoComplete="off" placeholder="#3b82f6" />
            <TextField label="Sort Order" type="number" value={formData.sortOrder} onChange={(v) => setFormData({...formData, sortOrder: v})} autoComplete="off" />
          </FormLayout>
        </Modal.Section>
      </Modal>
    </Page>
  );
}

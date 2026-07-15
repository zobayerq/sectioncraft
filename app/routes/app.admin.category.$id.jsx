import { redirect } from "react-router";
import { useLoaderData, useSubmit, Form } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import {
  Page,
  Layout,
  Card,
  TextField,
  FormLayout,
  Button,
  Select,
  BlockStack
} from "@shopify/polaris";
import { useState } from "react";

export const loader = async ({ request, params }) => {
  await authenticate.admin(request);
  const category = await prisma.category.findUnique({
    where: { id: params.id }
  });
  if (!category) throw new Response("Not Found", { status: 404 });
  return Response.json({ category });
};

export const action = async ({ request, params }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  
  if (formData.get("intent") === "delete") {
    await prisma.category.delete({ where: { id: params.id } });
    return redirect("/app/admin/categories");
  }

  const name = formData.get("name");
  const slug = formData.get("slug") || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

  await prisma.category.update({
    where: { id: params.id },
    data: {
      name,
      slug,
      description: formData.get("description"),
      icon: formData.get("icon"),
      color: formData.get("color"),
      status: formData.get("status"),
      sortOrder: parseInt(formData.get("sortOrder") || "0"),
    }
  });

  return redirect("/app/admin/categories");
};

export default function EditCategory() {
  const { category } = useLoaderData();
  const submit = useSubmit();
  const [formData, setFormData] = useState({
    name: category.name,
    slug: category.slug,
    description: category.description || "",
    icon: category.icon || "",
    color: category.color || "",
    status: category.status,
    sortOrder: category.sortOrder.toString()
  });

  const handleSave = () => {
    submit({ ...formData, intent: 'update' }, { method: "post" });
  };

  const handleDelete = () => {
    if (confirm("Are you sure? This will cascade delete sections!")) {
      submit({ intent: 'delete' }, { method: "post" });
    }
  };

  return (
    <Page 
      title={`Edit Category: ${category.name}`} 
      backAction={{ content: "Categories", url: "/app/admin/categories" }}
      primaryAction={{ content: "Save", onAction: handleSave }}
      secondaryActions={[{ content: "Delete", destructive: true, onAction: handleDelete }]}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <FormLayout>
              <TextField label="Name" value={formData.name} onChange={(v) => setFormData({...formData, name: v})} autoComplete="off" />
              <TextField label="Slug" value={formData.slug} onChange={(v) => setFormData({...formData, slug: v})} autoComplete="off" />
              <TextField label="Description" value={formData.description} onChange={(v) => setFormData({...formData, description: v})} multiline={3} autoComplete="off" />
              <FormLayout.Group>
                <TextField label="Icon (Emoji)" value={formData.icon} onChange={(v) => setFormData({...formData, icon: v})} autoComplete="off" />
                <TextField label="Color (Hex)" value={formData.color} onChange={(v) => setFormData({...formData, color: v})} autoComplete="off" />
              </FormLayout.Group>
              <FormLayout.Group>
                <Select label="Status" options={[{label: 'Published', value: 'published'}, {label: 'Draft', value: 'draft'}]} value={formData.status} onChange={(v) => setFormData({...formData, status: v})} />
                <TextField label="Sort Order" type="number" value={formData.sortOrder} onChange={(v) => setFormData({...formData, sortOrder: v})} autoComplete="off" />
              </FormLayout.Group>
            </FormLayout>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

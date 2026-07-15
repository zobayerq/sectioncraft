import { redirect } from "react-router";
import { useLoaderData, useSubmit } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import {
  Page, Layout, Card, TextField, FormLayout, Button, Select, BlockStack, Checkbox
} from "@shopify/polaris";
import { useState } from "react";
import { MediaUploader } from "../components/MediaUploader";

export const loader = async ({ request, params }) => {
  await authenticate.admin(request);
  
  let post = null;
  if (params.id !== "new") {
    post = await prisma.blogPost.findUnique({ where: { id: params.id } });
    if (!post) throw new Response("Not Found", { status: 404 });
  }

  return Response.json({ post });
};

export const action = async ({ request, params }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "delete") {
    await prisma.blogPost.delete({ where: { id: params.id } });
    return redirect("/app/admin/blog");
  }

  const title = formData.get("title");
  const slug = formData.get("slug") || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

  const data = {
    title,
    slug,
    excerpt: formData.get("excerpt"),
    content: formData.get("content"),
    coverImage: formData.get("coverImage"),
    status: formData.get("status"),
    isFeatured: formData.get("isFeatured") === "true",
  };

  if (params.id === "new") {
    await prisma.blogPost.create({ data });
  } else {
    await prisma.blogPost.update({ where: { id: params.id }, data });
  }

  return redirect("/app/admin/blog");
};

export default function EditPost() {
  const { post } = useLoaderData();
  const submit = useSubmit();
  
  const [formData, setFormData] = useState({
    title: post?.title || "",
    slug: post?.slug || "",
    excerpt: post?.excerpt || "",
    content: post?.content || "",
    coverImage: post?.coverImage || "",
    status: post?.status || "published",
    isFeatured: post?.isFeatured || false,
  });

  const handleSave = () => {
    submit({ ...formData, intent: 'save' }, { method: "post" });
  };

  const handleDelete = () => {
    if (confirm("Are you sure?")) {
      submit({ intent: 'delete' }, { method: "post" });
    }
  };

  const isNew = !post;

  return (
    <Page 
      title={isNew ? "New Post" : `Edit: ${post.title}`} 
      backAction={{ content: "Blog", url: "/app/admin/blog" }}
      primaryAction={{ content: "Save", onAction: handleSave }}
      secondaryActions={!isNew ? [{ content: "Delete", destructive: true, onAction: handleDelete }] : []}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <FormLayout>
              <TextField label="Title" value={formData.title} onChange={(v) => setFormData({...formData, title: v})} autoComplete="off" />
              <TextField label="Slug" value={formData.slug} onChange={(v) => setFormData({...formData, slug: v})} autoComplete="off" placeholder="Auto-generated if empty" />
              <MediaUploader
                label="Post Cover Image"
                value={formData.coverImage}
                onUploadSuccess={(res) => setFormData({...formData, coverImage: res.secure_url})}
                onDeleteSuccess={() => setFormData({...formData, coverImage: ""})}
              />
              <TextField label="Excerpt" value={formData.excerpt} onChange={(v) => setFormData({...formData, excerpt: v})} multiline={2} autoComplete="off" />
              <TextField label="Content (Markdown)" value={formData.content} onChange={(v) => setFormData({...formData, content: v})} multiline={10} autoComplete="off" />
              
              <FormLayout.Group>
                <Select label="Status" options={[{label: 'Published', value: 'published'}, {label: 'Draft', value: 'draft'}]} value={formData.status} onChange={(v) => setFormData({...formData, status: v})} />
                <Checkbox label="Featured Post" checked={formData.isFeatured} onChange={(v) => setFormData({...formData, isFeatured: v})} />
              </FormLayout.Group>
            </FormLayout>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

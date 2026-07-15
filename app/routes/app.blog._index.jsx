import { useLoaderData, useNavigate } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, Text, BlockStack, Button, InlineStack, Badge } from "@shopify/polaris";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const posts = await prisma.blogPost.findMany({
    where: { status: "published" },
    orderBy: { createdAt: "desc" }
  });
  return Response.json({ posts });
};

export default function BlogIndex() {
  const { posts } = useLoaderData();
  const navigate = useNavigate();

  return (
    <Page title="Section Craft Blog" backAction={{ content: "Dashboard", url: "/app" }}>
      <Layout>
        <Layout.Section>
          {posts.length === 0 ? (
            <Card>
              <BlockStack gap="400" inlineAlign="center">
                <Text as="p" variant="bodyLg">No posts yet.</Text>
              </BlockStack>
            </Card>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {posts.map(post => (
                <Card key={post.id}>
                  <BlockStack gap="300">
                    <InlineStack align="space-between">
                      <Text as="h3" variant="headingLg">{post.title}</Text>
                      {post.isFeatured && <Badge tone="info">Featured</Badge>}
                    </InlineStack>
                    <Text as="p" tone="subdued">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </Text>
                    <Text as="p" variant="bodyMd">{post.excerpt}</Text>
                    <InlineStack>
                      <Button onClick={() => navigate(`/app/blog/${post.slug}`)}>Read More</Button>
                    </InlineStack>
                  </BlockStack>
                </Card>
              ))}
            </div>
          )}
        </Layout.Section>
      </Layout>
    </Page>
  );
}

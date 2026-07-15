import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { Page, Layout, Card, Text, BlockStack } from "@shopify/polaris";

export const loader = async ({ request, params }) => {
  await authenticate.admin(request);
  const post = await prisma.blogPost.findUnique({
    where: { slug: params.slug }
  });

  if (!post || post.status !== "published") {
    throw new Response("Post not found", { status: 404 });
  }

  return Response.json({ post });
};

export default function BlogPost() {
  const { post } = useLoaderData();

  return (
    <Page 
      title={post.title} 
      backAction={{ content: "Blog", url: "/app/blog" }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="p" tone="subdued">
                Published on {new Date(post.createdAt).toLocaleDateString()}
              </Text>
              
              {/* Very basic markdown rendering for simplicity */}
              <div 
                style={{ lineHeight: '1.6', fontSize: '16px' }}
                dangerouslySetInnerHTML={{ 
                  __html: post.content
                    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
                    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
                    .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
                    .replace(/\*(.*)\*/gim, '<em>$1</em>')
                    .replace(/\n\n/gim, '<br><br>')
                }} 
              />
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

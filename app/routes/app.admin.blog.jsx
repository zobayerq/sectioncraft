import { useLoaderData, useNavigate } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { useState } from "react";
import {
  Page, Layout, Card, IndexTable, Button, Badge, Text, Box, Filters, EmptySearchResult
} from "@shopify/polaris";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const posts = await prisma.blogPost.findMany({
    orderBy: { createdAt: "desc" }
  });
  return Response.json({ posts });
};

export default function AdminBlog() {
  const { posts } = useLoaderData();
  const navigate = useNavigate();
  const [queryValue, setQueryValue] = useState('');

  const filteredPosts = posts.filter(post => 
    post.title.toLowerCase().includes(queryValue.toLowerCase())
  );

  const rowMarkup = filteredPosts.map((post, index) => (
    <IndexTable.Row id={post.id} key={post.id} position={index}>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">{post.title}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={post.status === "published" ? "success" : "attention"}>{post.status}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{new Date(post.createdAt).toLocaleDateString()}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Button onClick={() => navigate(`/app/admin/blog/${post.id}`)} size="micro">Edit</Button>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const emptyStateMarkup = (
    <EmptySearchResult
      title="No blog posts found"
      description="Start writing to engage your audience."
      withIllustration
    />
  );

  return (
    <Page 
      title="Blog CMS" 
      fullWidth
      primaryAction={{ content: "Write Post", onAction: () => navigate("/app/admin/blog/new"), primary: true }}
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
              resourceName={{ singular: 'post', plural: 'posts' }}
              itemCount={filteredPosts.length}
              headings={[
                { title: 'Title' },
                { title: 'Status' },
                { title: 'Date' },
                { title: 'Actions' },
              ]}
              selectable={false}
              emptyState={emptyStateMarkup}
            >
              {rowMarkup}
            </IndexTable>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

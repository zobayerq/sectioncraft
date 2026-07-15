import { useLoaderData, useNavigate } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { useState } from "react";
import {
  Page, Layout, Card, IndexTable, Button, Badge, InlineStack, Text, TextField, Filters, Box, EmptySearchResult
} from "@shopify/polaris";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const sections = await prisma.section.findMany({
    select: {
      id: true,
      name: true,
      blockHandle: true,
      isPremium: true,
      price: true,
      status: true,
      isFeatured: true,
      isNew: true,
      sortOrder: true,
      category: {
        select: {
          id: true,
          name: true
        }
      }
    },
    orderBy: { sortOrder: "asc" }
  });
  return Response.json({ sections });
};

export default function AdminSections() {
  const { sections } = useLoaderData();
  const navigate = useNavigate();
  const [queryValue, setQueryValue] = useState('');

  const filteredSections = sections.filter(sec => 
    sec.name.toLowerCase().includes(queryValue.toLowerCase()) || 
    sec.blockHandle.toLowerCase().includes(queryValue.toLowerCase())
  );

  const rowMarkup = filteredSections.map((sec, index) => (
    <IndexTable.Row id={sec.id} key={sec.id} position={index}>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">{sec.name}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{sec.blockHandle}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>{sec.category?.name}</IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={sec.isPremium ? "info" : "success"}>{sec.isPremium ? `$${sec.price}` : "Free"}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={sec.status === "published" ? "success" : "attention"}>{sec.status}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <InlineStack gap="100">
          {sec.isFeatured && <Badge tone="info">Featured</Badge>}
          {sec.isNew && <Badge tone="warning">New</Badge>}
        </InlineStack>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Button onClick={() => navigate(`/app/admin/section/${sec.id}`)} size="micro">Edit</Button>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const emptyStateMarkup = (
    <EmptySearchResult
      title="No sections found"
      description="Try changing the filters or search term"
      withIllustration
    />
  );

  return (
    <Page 
      title="Sections Library" 
      fullWidth
      primaryAction={{ content: "Create Section", onAction: () => navigate("/app/admin/section/new"), primary: true }}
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
              resourceName={{ singular: 'section', plural: 'sections' }}
              itemCount={filteredSections.length}
              headings={[
                { title: 'Name' },
                { title: 'Handle' },
                { title: 'Category' },
                { title: 'Pricing' },
                { title: 'Status' },
                { title: 'Badges' },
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

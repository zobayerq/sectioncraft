import { useLoaderData, Form, useSubmit, useNavigation } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { useState } from "react";
import {
  Page, Layout, Card, BlockStack, IndexTable, Button, TextField, Text, Modal, Box, Filters, EmptySearchResult
} from "@shopify/polaris";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const tags = await prisma.tag.findMany({
    include: { _count: { select: { sections: true } } },
    orderBy: { name: 'asc' }
  });
  return Response.json({ tags });
};

export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create") {
    const name = formData.get("name");
    const slug = formData.get("slug") || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await prisma.tag.create({ data: { name, slug } });
  } else if (intent === "delete") {
    await prisma.tag.delete({ where: { id: formData.get("id") } });
  }

  return Response.json({ success: true });
};

export default function AdminTags() {
  const { tags } = useLoaderData();
  const submit = useSubmit();
  const navigation = useNavigation();
  const isLoading = navigation.state !== "idle";

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tagName, setTagName] = useState("");
  const [tagSlug, setTagSlug] = useState("");
  const [queryValue, setQueryValue] = useState("");

  const handleCreate = () => {
    submit({ intent: "create", name: tagName, slug: tagSlug }, { method: "post" });
    setIsModalOpen(false);
    setTagName("");
    setTagSlug("");
  };

  const handleDelete = (id) => {
    if (confirm("Are you sure you want to delete this tag?")) {
      submit({ intent: "delete", id }, { method: "post" });
    }
  };

  const filteredTags = tags.filter(tag => tag.name.toLowerCase().includes(queryValue.toLowerCase()));

  const rowMarkup = filteredTags.map((tag, index) => (
    <IndexTable.Row id={tag.id} key={tag.id} position={index}>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">{tag.name}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text tone="subdued">{tag.slug}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>{tag._count.sections}</IndexTable.Cell>
      <IndexTable.Cell>
        <Button tone="critical" size="micro" onClick={() => handleDelete(tag.id)} loading={isLoading}>Delete</Button>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const emptyStateMarkup = (
    <EmptySearchResult
      title="No tags found"
      description="Try changing the search term or create a new tag."
      withIllustration
    />
  );

  return (
    <Page 
      title="Tag Manager" 
      fullWidth
      primaryAction={{ content: "Create Tag", onAction: () => setIsModalOpen(true), primary: true }}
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
              resourceName={{ singular: 'tag', plural: 'tags' }}
              itemCount={filteredTags.length}
              headings={[
                { title: 'Name' },
                { title: 'Slug' },
                { title: 'Used In' },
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

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create New Tag"
        primaryAction={{
          content: 'Create',
          onAction: handleCreate,
          disabled: !tagName
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: () => setIsModalOpen(false),
          },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="400">
            <TextField
              label="Tag Name"
              value={tagName}
              onChange={setTagName}
              autoComplete="off"
              helpText="E.g., Hero, Gallery, FAQ"
            />
            <TextField
              label="Slug (optional)"
              value={tagSlug}
              onChange={setTagSlug}
              autoComplete="off"
              helpText="Leave blank to auto-generate from name"
            />
          </BlockStack>
        </Modal.Section>
      </Modal>
    </Page>
  );
}

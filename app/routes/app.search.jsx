import { useLoaderData, useSubmit, Form } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import {
  Page,
  Layout,
  Card,
  TextField,
  BlockStack,
  Text,
  Box,
} from "@shopify/polaris";
import { SearchIcon } from "@shopify/polaris-icons";
import { SectionCard } from "../components/SectionCard";
import { useState, useEffect } from "react";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const url = new URL(request.url);
  const query = url.searchParams.get("q") || "";

  let sections = [];
  
  if (query.trim()) {
    sections = await prisma.section.findMany({
      where: {
        status: "published",
        OR: [
          { name: { contains: query } },
          { description: { contains: query } },
          { features: { contains: query } },
          { tags: { contains: query } }
        ]
      },
      include: { category: true },
      orderBy: { name: "asc" }
    });
  }

  return Response.json({ sections, query });
};

export default function SearchPage() {
  const { sections, query } = useLoaderData();
  const submit = useSubmit();
  const [searchValue, setSearchValue] = useState(query);

  // Simple debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchValue !== query) {
        submit({ q: searchValue }, { replace: true });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchValue, submit, query]);

  return (
    <Page title="Search Sections" backAction={{ content: "Dashboard", url: "/app" }}>
      <Layout>
        <Layout.Section>
          <Card>
            <Form method="get">
              <TextField
                name="q"
                value={searchValue}
                onChange={setSearchValue}
                label="Search sections by name, feature, or tag"
                labelHidden
                placeholder="Search 'Hero', 'Video', 'Slider'..."
                autoComplete="off"
                prefix={<SearchIcon />}
                clearButton
                onClearButtonClick={() => setSearchValue("")}
              />
            </Form>
          </Card>
        </Layout.Section>

        <Layout.Section>
          {query.trim() !== "" && (
            <Box paddingBlockStart="400" paddingBlockEnd="400">
              <Text as="h2" variant="headingMd">
                {sections.length} result{sections.length !== 1 ? 's' : ''} for "{query}"
              </Text>
            </Box>
          )}

          {query.trim() === "" ? (
            <Box paddingBlockStart="800">
              <BlockStack inlineAlign="center" gap="200">
                <Text as="p" variant="bodyLg" tone="subdued">
                  Start typing to search for sections
                </Text>
              </BlockStack>
            </Box>
          ) : sections.length === 0 ? (
            <Box paddingBlockStart="800">
              <BlockStack inlineAlign="center" gap="200">
                <Text as="p" variant="bodyLg" tone="subdued">
                  No sections found matching your search.
                </Text>
              </BlockStack>
            </Box>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '20px',
            }}>
              {sections.map(section => (
                <SectionCard key={section.id} section={section} />
              ))}
            </div>
          )}
        </Layout.Section>
      </Layout>
    </Page>
  );
}

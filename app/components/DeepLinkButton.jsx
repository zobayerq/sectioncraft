import { Button, InlineStack, Select, FormLayout, Text } from "@shopify/polaris";
import { useState } from "react";
import { useNavigate } from "react-router";

export function DeepLinkButton({ section, themes = [], currentTheme }) {
  const [selectedTheme, setSelectedTheme] = useState(currentTheme?.id || "");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleInstall = () => {
    if (!selectedTheme) return;
    setIsLoading(true);
    
    // Redirect to the install route using a hard page request to prevent React hydration errors
    window.location.href = `/app/install/${section.slug}?themeId=${selectedTheme}`;
  };

  const themeOptions = themes.map(t => ({
    label: `${t.name} (${t.role})`,
    value: t.id
  }));

  if (themes.length === 0) {
    return (
      <Button primary disabled>
        No themes found
      </Button>
    );
  }

  return (
    <FormLayout>
      <Select
        label="Select Theme"
        options={themeOptions}
        value={selectedTheme}
        onChange={setSelectedTheme}
        labelHidden
      />
      <Button
        primary
        size="large"
        loading={isLoading}
        onClick={handleInstall}
        disabled={!selectedTheme}
        fullWidth
      >
        Add to Theme
      </Button>
      <Text as="p" tone="subdued" variant="bodySm" alignment="center">
        Opens the Shopify Theme Editor
      </Text>
    </FormLayout>
  );
}

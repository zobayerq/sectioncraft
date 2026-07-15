import { useState, useCallback } from "react";
import { DropZone, Thumbnail, Text, BlockStack, ProgressBar, Button, Box, InlineStack } from "@shopify/polaris";
import { NoteIcon } from "@shopify/polaris-icons";

export function MediaUploader({ 
  label, 
  value, 
  onUploadSuccess, 
  onDeleteSuccess, 
  accept = "image/*,video/*", 
  folder = "sections",
  resourceType = "image"
}) {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  const handleDropZoneDrop = useCallback(
    async (_dropFiles, acceptedFiles, _rejectedFiles) => {
      if (acceptedFiles.length === 0) return;
      const targetFile = acceptedFiles[0];
      setFile(targetFile);
      setIsUploading(true);
      setError("");
      setProgress(10);

      try {
        // 1. Get secure signature from server
        const signResponse = await fetch(`/app/api/cloudinary-sign?folder=${folder}`);
        const signData = await signResponse.json();

        if (signData.signature === "mock_signature") {
          // Simulator Mode: Auto complete with mock urls
          setTimeout(() => {
            setProgress(100);
            setIsUploading(false);
            const mockUrl = targetFile.type.startsWith("video") 
              ? "https://res.cloudinary.com/demo/video/upload/dog.mp4"
              : "https://images.unsplash.com/photo-1523275335684-37898b6baf30";
            onUploadSuccess({
              secure_url: mockUrl,
              public_id: `mock_public_id_${Date.now()}`
            });
          }, 1000);
          return;
        }

        // 2. Upload file directly to Cloudinary using FormData
        const formData = new FormData();
        formData.append("file", targetFile);
        formData.append("api_key", signData.apiKey);
        formData.append("timestamp", signData.timestamp.toString());
        formData.append("signature", signData.signature);
        formData.append("folder", folder);

        setProgress(30);

        const xhr = new XMLHttpRequest();
        xhr.open("POST", `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceType}/upload`, true);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const percentage = Math.round((e.loaded / e.total) * 100);
            setProgress(30 + Math.round(percentage * 0.7)); // scale progress
          }
        };

        xhr.onload = () => {
          if (xhr.status === 200) {
            const result = JSON.parse(xhr.responseText);
            setIsUploading(false);
            setProgress(100);
            onUploadSuccess({
              secure_url: result.secure_url,
              public_id: result.public_id
            });
          } else {
            setError("Cloudinary upload failed. Check keys.");
            setIsUploading(false);
          }
        };

        xhr.onerror = () => {
          setError("Network connection error.");
          setIsUploading(false);
        };

        xhr.send(formData);

      } catch (err) {
        console.error(err);
        setError("Signing request failed.");
        setIsUploading(false);
      }
    },
    [folder, onUploadSuccess, resourceType]
  );

  const handleDelete = async () => {
    if (!value) return;
    
    // Check if it's mock
    if (value.startsWith("mock_public_id_") || !value) {
      onDeleteSuccess();
      setFile(null);
      setProgress(0);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("publicId", value);
      formData.append("resourceType", resourceType);

      await fetch("/app/api/cloudinary-sign", {
        method: "POST",
        body: formData
      });
      
      onDeleteSuccess();
      setFile(null);
      setProgress(0);
    } catch (err) {
      console.error("Delete call failed:", err);
      // Still reset frontend state for UX
      onDeleteSuccess();
    }
  };

  const fileUploadMarkup = !file && !value && (
    <DropZone.FileUpload actionHint="Accepts images and video formats" />
  );

  const previewMarkup = value && (
    <Box padding="300" background="bg-surface-secondary" borderRadius="8px" borderStyle="dashed" borderWidth="1px" borderColor="border-secondary">
      <InlineStack align="space-between" blockAlign="center">
        <InlineStack gap="300" blockAlign="center">
          {resourceType === "video" ? (
            <div style={{ width: '40px', height: '40px', backgroundColor: '#ebebeb', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px' }}>🎥</div>
          ) : (
            <Thumbnail size="small" alt="Uploaded Thumbnail" source={value} />
          )}
          <BlockStack gap="100">
            <Text variant="bodyMd" fontWeight="semibold" truncate>{label}</Text>
            <Text variant="bodyXs" tone="success">File Uploaded successfully</Text>
          </BlockStack>
        </InlineStack>
        <Button tone="critical" variant="plain" onClick={handleDelete}>Remove</Button>
      </InlineStack>
    </Box>
  );

  return (
    <BlockStack gap="200">
      <Text variant="bodyMd" fontWeight="semibold">{label}</Text>
      
      {previewMarkup}

      {!value && (
        <DropZone 
          accept={accept} 
          onDrop={handleDropZoneDrop} 
          disabled={isUploading}
        >
          {fileUploadMarkup}
          {isUploading && (
            <Box padding="300">
              <BlockStack gap="200">
                <Text tone="subdued">Uploading to Cloudinary CDN...</Text>
                <ProgressBar progress={progress} size="small" />
              </BlockStack>
            </Box>
          )}
        </DropZone>
      )}

      {error && <Text tone="critical">{error}</Text>}
    </BlockStack>
  );
}

import { authenticate } from "../shopify.server";
import { generateSignedUploadParams, deleteCloudinaryAsset } from "../services/cloudinary.server";

export const loader = async ({ request }) => {
  // Enforce session security check
  await authenticate.admin(request);
  
  const url = new URL(request.url);
  const folder = url.searchParams.get("folder") || "section-craft";
  
  // Create signed parameters with target folder
  const signedData = generateSignedUploadParams({ folder });
  return Response.json(signedData);
};

export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const publicId = formData.get("publicId");
  const resourceType = formData.get("resourceType") || "image";

  const result = await deleteCloudinaryAsset(publicId, resourceType);
  return Response.json(result);
};

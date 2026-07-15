import crypto from 'crypto';

const cloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
const apiKey = process.env.CLOUDINARY_API_KEY || '';
const apiSecret = process.env.CLOUDINARY_API_SECRET || '';

// Verify that keys exist, or fallback to mock
const IS_CONFIGURED = !!(cloudName && apiKey && apiSecret);

export function getCloudinaryConfig() {
  return {
    cloudName,
    apiKey,
    isConfigured: IS_CONFIGURED
  };
}

/**
 * Generate a signed upload signature for direct client-side upload to Cloudinary.
 * Security: Prevents exposing the API Secret on the frontend.
 */
export function generateSignedUploadParams(params = {}) {
  if (!IS_CONFIGURED) {
    console.warn("[Cloudinary Service] Missing keys. Returning mock sign params.");
    return {
      signature: "mock_signature",
      timestamp: Math.round(Date.now() / 1000),
      apiKey: "mock_api_key",
      cloudName: "mock_cloud"
    };
  }

  const timestamp = Math.round(Date.now() / 1000);
  const signatureParams = {
    ...params,
    timestamp
  };

  // Sort keys alphabetically
  const sortedKeys = Object.keys(signatureParams).sort();
  const paramString = sortedKeys
    .map(key => `${key}=${signatureParams[key]}`)
    .join('&');

  // Generate SHA-1 hash appended with API Secret
  const signature = crypto
    .createHash('sha1')
    .update(paramString + apiSecret)
    .digest('hex');

  return {
    signature,
    timestamp,
    apiKey,
    cloudName
  };
}

/**
 * Delete an asset from Cloudinary using the secure destroy endpoint
 */
export async function deleteCloudinaryAsset(publicId, resourceType = 'image') {
  if (!IS_CONFIGURED) {
    console.log(`[Cloudinary Mock] Deleting asset: ${publicId}`);
    return { result: 'ok' };
  }

  const timestamp = Math.round(Date.now() / 1000);
  const params = {
    public_id: publicId,
    timestamp
  };

  // Generate signature
  const sortedKeys = Object.keys(params).sort();
  const paramString = sortedKeys
    .map(key => `${key}=${params[key]}`)
    .join('&');

  const signature = crypto
    .createHash('sha1')
    .update(paramString + apiSecret)
    .digest('hex');

  // Call Cloudinary API
  try {
    const formData = new URLSearchParams();
    formData.append('public_id', publicId);
    formData.append('timestamp', timestamp.toString());
    formData.append('api_key', apiKey);
    formData.append('signature', signature);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`, {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    const result = await response.json();
    return result;
  } catch (error) {
    console.error("Failed to delete Cloudinary asset:", error);
    return { result: 'error', message: error.message };
  }
}

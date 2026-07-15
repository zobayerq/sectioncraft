/**
 * Inject Cloudinary real-time CDN transformation parameters into a secure URL
 * Features:
 * - q_auto: Intelligent quality compression
 * - f_auto: Modern next-gen formatting (AVIF/WebP) based on client browser support
 * - w_width: Responsive sizing dynamically generated
 */
export function getOptimizedImageUrl(url, width = 800) {
  if (!url) return "";
  
  // Return unmodified if not hosted on Cloudinary CDN
  if (!url.includes("res.cloudinary.com")) {
    return url;
  }

  // Insert CDN transformations
  return url.replace("/upload/", `/upload/q_auto,f_auto,w_${width},c_limit/`);
}

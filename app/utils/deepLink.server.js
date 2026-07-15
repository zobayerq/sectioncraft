export function generateDeepLink(shop, themeId, blockHandle, clientId) {
  const storeHandle = shop.split('.')[0];
  const url = new URL(`https://admin.shopify.com/store/${storeHandle}/themes/${themeId}/editor`);
  
  url.searchParams.set('template', 'index');
  url.searchParams.set('addAppBlockId', `${clientId}/${blockHandle}`);
  url.searchParams.set('target', 'newAppsSection');
  
  return url.toString();
}

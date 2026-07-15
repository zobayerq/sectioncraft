import shopify from "../app/shopify.server.js";

console.log("shopify object keys:", Object.keys(shopify));
if (shopify.api) {
  console.log("shopify.api keys:", Object.keys(shopify.api));
  if (shopify.api.clients) {
    console.log("shopify.api.clients keys:", Object.keys(shopify.api.clients));
    console.log("Rest client constructor exists:", typeof shopify.api.clients.Rest === "function");
  }
}

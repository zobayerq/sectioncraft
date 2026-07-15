import { shopifyApp } from "@shopify/shopify-app-react-router/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import prisma from "./lib/db.server";
import { restResources } from "@shopify/shopify-api/rest/admin/2024-04";

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  scopes: process.env.SCOPES,
  sessionStorage: new PrismaSessionStorage(prisma),
  apiVersion: process.env.SHOPIFY_API_VERSION || "2025-07",
  restResources,
});

export default shopify;
export const authenticate = shopify.authenticate;
export const login = shopify.login;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const unauthenticated = shopify.unauthenticated;


import { redirect } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { generateDeepLink } from "../utils/deepLink.server";
import { getThemes } from "../services/theme.server";

export const loader = async ({ request, params }) => {
  const { admin, session } = await authenticate.admin(request);
  const { slug } = params;
  
  const url = new URL(request.url);
  const themeId = url.searchParams.get("themeId");

  if (!themeId) {
    return redirect(`/app/section/${slug}`);
  }

  const section = await prisma.section.findUnique({
    where: { slug }
  });

  if (!section) {
    throw new Response("Section not found", { status: 404 });
  }

  // Check if premium and not purchased
  if (section.isPremium && section.price > 0) {
    const purchase = await prisma.purchase.findUnique({
      where: {
        sectionId_shop: {
          sectionId: section.id,
          shop: session.shop
        }
      }
    });
    
    if (!purchase) {
      // Should handle payment flow here in the future
      return redirect(`/app/section/${slug}?error=payment_required`);
    }
  }

  // Fetch themes to get the theme name for our install log
  const themes = await getThemes(admin);
  const selectedTheme = themes.find(t => t.id === themeId);

  // Record the installation intent
  await prisma.install.create({
    data: {
      sectionId: section.id,
      shop: session.shop,
      themeId: themeId,
      themeName: selectedTheme?.name || "Unknown Theme",
      status: "redirected",
      version: section.version
    }
  });

  // Generate Deep Link
  // Process env variable SHOPIFY_API_KEY is automatically injected by Remix/Shopify CLI
  const clientId = process.env.SHOPIFY_API_KEY;
  
  if (!clientId) {
    console.error("Missing SHOPIFY_API_KEY for deep link generation");
    return redirect(`/app/section/${slug}?error=missing_client_id`);
  }

  const deepLink = generateDeepLink(session.shop, themeId, section.blockHandle, clientId);

  // Redirect the entire frame to the theme editor
  // Note: Since we are in an iframe (embedded app), doing a standard redirect might just load the editor inside the iframe, which Shopify might block.
  // We should render a small HTML page that breaks out of the iframe or uses App Bridge.
  
  return new Response(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Redirecting to Theme Editor...</title>
        <script src="https://cdn.shopify.com/shopifycloud/app-bridge.js"></script>
        <script>
          // Open in a new tab to avoid iframe nesting issues
          window.open("${deepLink}", "_blank");
          // Redirect the current frame back to the section page
          window.location.href = "/app/section/${slug}?success=true";
        </script>
      </head>
      <body>
        <div style="font-family: sans-serif; text-align: center; padding: 50px;">
          <p>Redirecting to Shopify Theme Editor...</p>
          <p>If a new tab does not open, <a href="${deepLink}" target="_blank">click here</a>.</p>
        </div>
      </body>
    </html>
  `, {
    headers: {
      "Content-Type": "text/html",
    },
  });
};

export default function InstallRedirect() {
  return null;
}

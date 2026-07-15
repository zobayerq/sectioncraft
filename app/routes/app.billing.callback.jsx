import { redirect } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { getShopifyBillingStatus } from "../services/billing.server";
import { trackEvent } from "../services/analytics.server";

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  const url = new URL(request.url);
  
  const sectionId = url.searchParams.get("sectionId");
  const chargeId = url.searchParams.get("charge_id");

  if (!sectionId || !chargeId) {
    console.error("Missing sectionId or charge_id parameters in callback");
    return redirect("/app/library?error=invalid_callback");
  }

  const section = await prisma.section.findUnique({ where: { id: sectionId } });
  if (!section) {
    return redirect("/app/library?error=section_not_found");
  }

  // Construct standard Shopify GID for one-time charge node
  const billingId = `gid://shopify/AppPurchaseOneTime/${chargeId}`;

  try {
    // 1. Verify charge details directly with Shopify server API
    const chargeDetails = await getShopifyBillingStatus({ admin, billingId });

    if (chargeDetails && chargeDetails.status === "ACTIVE") {
      // Find or create Merchant Profile
      let merchant = await prisma.merchantProfile.findUnique({
        where: { shop: session.shop }
      });

      if (!merchant) {
        merchant = await prisma.merchantProfile.create({
          data: { shop: session.shop }
        });
      }

      const amount = parseFloat(chargeDetails.price.amount);
      const currency = chargeDetails.price.currencyCode || "USD";

      // 2. Create the completed Purchase record
      await prisma.purchase.upsert({
        where: {
          sectionId_shop: {
            sectionId: section.id,
            shop: session.shop
          }
        },
        update: {
          status: "completed",
          billingId,
          chargeId,
          amount,
          currency
        },
        create: {
          sectionId: section.id,
          shop: session.shop,
          amount,
          currency,
          billingId,
          chargeId,
          status: "completed"
        }
      });

      // 3. Generate dynamic active License
      await prisma.license.upsert({
        where: {
          sectionId_shop: {
            sectionId: section.id,
            shop: session.shop
          }
        },
        update: { status: "active" },
        create: {
          sectionId: section.id,
          shop: session.shop,
          merchantProfileId: merchant.id,
          status: "active"
        }
      });

      // 4. Track local analytics
      await trackEvent({ type: "purchase", amount });

      return redirect(`/app/library/section/${section.slug}?success=purchase_completed`);
    } else {
      console.warn(`Shopify charge is not active. Status: ${chargeDetails?.status}`);
      return redirect(`/app/library/section/${section.slug}?error=payment_pending_or_failed`);
    }
  } catch (error) {
    console.error("Failed to complete Shopify Billing verification:", error);
    return redirect(`/app/library/section/${section.slug}?error=verification_error`);
  }
};

export default function BillingCallback() {
  return null;
}

import { authenticate } from "../shopify.server";
import prisma from "../lib/db.server";
import { ThemeInjectionService } from "../lib/theme.server";

export const action = async ({ request }) => {
  const { session, admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const sectionId = formData.get("sectionId");
  const themeId = formData.get("themeId");
  const intent = formData.get("intent");

  if (intent !== "install") {
    return Response.json({ error: "Invalid intent" }, { status: 400 });
  }

  // Verify the session has write_themes scope
  const sessionScopes = session.scope ? session.scope.split(",").map(s => s.trim()) : [];
  if (!sessionScopes.includes("write_themes")) {
    console.warn("[Install] Session is missing write_themes scope. Scopes:", session.scope);
    return Response.json(
      { error: "Missing permissions. Please reload the app to re-authorize with theme access." },
      { status: 403 }
    );
  }

  try {
    const section = await prisma.section.findUnique({
      where: { id: sectionId }
    });

    if (!section) {
      return Response.json({ error: "Section not found." }, { status: 404 });
    }

    // Basic Mock License Validation
    if (section.isPremium) {
      const license = await prisma.license.findUnique({
        where: {
          sectionId_shop: {
            sectionId: section.id,
            shop: session.shop
          }
        }
      });
      if (!license || license.status !== "active") {
        return Response.json({ error: "You do not own a valid license for this premium section." }, { status: 403 });
      }
    }

    const themeService = new ThemeInjectionService(session);

    // Duplicate Check
    const isDuplicate = await themeService.checkDuplicate(themeId, section.blockHandle);
    if (isDuplicate) {
      return Response.json({ error: `Section ${section.blockHandle} is already installed on this theme. Please use the update functionality instead.` });
    }

    // Install using Shopify Asset API
    await themeService.installSection(themeId, section);

    // Fetch theme name to save in history
    const themes = await themeService.getThemes();
    const targetTheme = themes.find(t => t.id.toString() === themeId);

    // Record Installation
    await prisma.install.create({
      data: {
        sectionId: section.id,
        shop: session.shop,
        themeId: themeId,
        themeName: targetTheme?.name || "Unknown Theme",
        status: "active",
        version: section.version
      }
    });

    return Response.json({ success: true });

  } catch (err) {
    console.error("Installation Error:", err);
    return Response.json({ error: err.message || "Failed to install section." }, { status: 500 });
  }
};
